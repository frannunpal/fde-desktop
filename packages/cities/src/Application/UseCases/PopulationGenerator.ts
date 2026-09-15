/**
 * PopulationGenerator — Creates citizens from generated buildings
 *
 * Deterministic mapping:
 * - Homes   = buildings with buildingCode RES or MIX → `residents` citizens each
 * - Jobs    = buildings with buildingCode COM/IND/GOV/EDU/MED → jobSlots derived
 *             from footprint area × density of the neighborhood's RegionalProfile
 * - Assignment: nearest-neighborhood priority, then any free slot (deterministic
 *             via SeededRandom seeded with the city seed)
 *
 * Same seed → same population. No Math.random anywhere.
 */

import type { Building } from '../../Domain/Entities/Building';
import { createCitizen, type Citizen, type JobType } from '../../Domain/Entities/Citizen';
import { REGIONAL_PROFILES } from '../../Domain/Entities/RegionalProfile';
import { SeededRandom } from '../UseCases/SeededRandom';

/** Building codes that host residents (homes) */
const HOME_CODES = new Set(['RES', 'MIX']);

/** Building codes that offer jobs */
const JOB_CODES: JobType[] = ['COM', 'IND', 'GOV', 'EDU', 'MED'];

/**
 * Name pool is finite (33 first × 32 last = 1056 combos). When generating a
 * huge population, the uniqueness loop must give up after a bounded number of
 * attempts instead of spinning forever (which froze the browser at 51k citizens).
 */
const MAX_NAME_ATTEMPTS = 64;

/**
 * Soft cap on generated citizens. Cities with `residents` 1-500 per building
 * can easily produce 50k+ citizens, which hangs the A* simulation (per-citizen
 * pathfinding every tick). Truncating keeps the app responsive; a full
 * population can be revisited once simulation is batched/chunked.
 */
const MAX_POPULATION = 4000;

/** Base salary range by job type (credits/month) — deterministic scale */
const SALARY_RANGES: Record<JobType, [number, number]> = {
  COM: [1200, 2600],
  IND: [1000, 2200],
  GOV: [1500, 3000],
  EDU: [1400, 2800],
  MED: [1600, 3500],
};

const JOB_TITLES: Record<JobType, string[]> = {
  COM: ['Camarero/a', 'Dependiente/a', 'Gerente', 'Panadero/a', 'Cajero/a'],
  IND: ['Operario/a', 'Soldador/a', 'Mecánico/a', 'Montador/a', 'Logista'],
  GOV: ['Funcionario/a', 'Administrativo/a', 'Inspector/a', 'Archivero/a', 'Notario/a'],
  EDU: ['Profesor/a', 'Investigador/a', 'Bibliotecario/a', 'Tutor/a', 'Consejero/a'],
  MED: ['Médico/a', 'Enfermero/a', 'Farmacéutico/a', 'Fisioterapeuta/a', 'Odontólogo/a'],
};

/** Extract the buildingCode prefix (e.g. 'RES-001' → 'RES') */
export function buildingCodePrefix(code: string): string {
  return code.split('-')[0] ?? 'UNK';
}

/**
 * Job slot count for a building, derived from its footprint area and the
 * neighborhood profile density. Deterministic per building.
 */
function jobSlotsFor(building: Building, profileId: string): number {
  const profile = REGIONAL_PROFILES[profileId as keyof typeof REGIONAL_PROFILES];
  const density = profile?.lot.densityPerFloor ?? [2, 6];
  const [minD, maxD] = density;
  const area = Math.abs(
    building.footprint.reduce((acc, v, i, arr) => {
      const j = (i + 1) % arr.length;
      return acc + v.x * arr[j].y - arr[j].x * v.y;
    }, 0) / 2,
  );
  const floors = Math.max(1, Math.round(building.height / 3.5));
  const slots = Math.round((area / 100) * ((minD + maxD) / 2) * floors);
  return Math.max(1, Math.min(slots, 400));
}

export interface PopulationResult {
  citizens: Citizen[];
  /** buildingId → number of occupied job slots */
  jobOccupancy: Map<string, number>;
  /** buildingId → total job slots */
  jobCapacity: Map<string, number>;
}

/**
 * Generate the full population for a generated city.
 */
export function generatePopulation(
  buildings: Building[],
  citySeed: string,
  rng?: SeededRandom,
): PopulationResult {
  const random = rng ?? new SeededRandom(`population-${citySeed}`);

  // ── Partition buildings ────────────────────────────────────────────────
  const homes = buildings.filter(b =>
    HOME_CODES.has(buildingCodePrefix(b.attributes.buildingCode)),
  );
  const jobBuildings = buildings.filter(b =>
    JOB_CODES.includes(buildingCodePrefix(b.attributes.buildingCode) as JobType),
  );

  // Shuffle homes deterministically so same-seed populations vary in order
  // (still fully reproducible — no Math.random).
  for (let i = homes.length - 1; i > 0; i--) {
    const j = random.nextInt(0, i + 1);
    [homes[i], homes[j]] = [homes[j], homes[i]];
  }

  // ── Build job pools ─────────────────────────────────────────────────────
  const jobCapacity = new Map<string, number>();
  const jobSlotsByBuilding = new Map<string, { type: JobType; slots: number }>();
  for (const b of jobBuildings) {
    const type = buildingCodePrefix(b.attributes.buildingCode) as JobType;
    const slots = jobSlotsFor(b, b.attributes.neighborhoodId);
    jobCapacity.set(b.id, slots);
    jobSlotsByBuilding.set(b.id, { type, slots });
  }

  const jobOccupancy = new Map<string, number>();

  const citizens: Citizen[] = [];
  let nameIndex = 0;
  const usedNames = new Set<string>();

  const pickName = (seedFor: string): string => {
    // Reuse SeededRandom.randomName() — the existing name generator —
    // instead of duplicating name pools here (protocol: check existing code first).
    const r = new SeededRandom(`${citySeed}-name-${nameIndex++}-${seedFor}`);
    let name: string;
    let attempts = 0;
    do {
      name = r.randomName();
      attempts += 1;
    } while (usedNames.has(name) && attempts < MAX_NAME_ATTEMPTS);
    usedNames.add(name);
    return name;
  };

  // ── Assign citizens to homes → jobs (neighborhood-first, then any) ──────
  const homesByNeighborhood = new Map<string, Building[]>();
  for (const home of homes) {
    const nb = home.attributes.neighborhoodId;
    const list = homesByNeighborhood.get(nb) ?? [];
    list.push(home);
    homesByNeighborhood.set(nb, list);
  }

  // Job buildings by neighborhood
  const jobsByNeighborhood = new Map<string, Building[]>();
  for (const job of jobBuildings) {
    const nb = job.attributes.neighborhoodId;
    const list = jobsByNeighborhood.get(nb) ?? [];
    list.push(job);
    jobsByNeighborhood.set(nb, list);
  }

  // Free-slot cursor per job building (deterministic rotation)
  const cursorByBuilding = new Map<string, number>();

  const findJob = (
    homeNb: string,
    homeId: string,
  ): { buildingId: string; type: JobType } | null => {
    // 1) Try same-neighborhood jobs first
    const local = jobsByNeighborhood.get(homeNb) ?? [];
    for (const job of local) {
      const occupancy = jobOccupancy.get(job.id) ?? 0;
      const capacity = jobCapacity.get(job.id) ?? 0;
      if (occupancy < capacity) {
        const slot = jobSlotsByBuilding.get(job.id)!;
        jobOccupancy.set(job.id, occupancy + 1);
        return { buildingId: job.id, type: slot.type };
      }
    }
    // 2) Fallback: any job building with free slot (deterministic cursor)
    const any = jobBuildings;
    for (let i = 0; i < any.length; i++) {
      const cursor = (cursorByBuilding.get(homeId) ?? 0) + i;
      const job = any[cursor % any.length];
      const occupancy = jobOccupancy.get(job.id) ?? 0;
      const capacity = jobCapacity.get(job.id) ?? 0;
      if (occupancy < capacity) {
        const slot = jobSlotsByBuilding.get(job.id)!;
        jobOccupancy.set(job.id, occupancy + 1);
        return { buildingId: job.id, type: slot.type };
      }
    }
    return null; // No jobs at all → unemployed
  };

  for (const home of homes) {
    const count = home.attributes.residents;
    for (let i = 0; i < count; i++) {
      if (citizens.length >= MAX_POPULATION) {
        return { citizens, jobOccupancy, jobCapacity };
      }
      const job = findJob(home.attributes.neighborhoodId, home.id);
      const id = `${citySeed}-cit-${citizens.length}`;
      const name = pickName(id);
      let salary = 0;
      let jobTitle = 'Desempleado';
      let jobType: JobType | null = null;
      if (job) {
        const [min, max] = SALARY_RANGES[job.type];
        const r = new SeededRandom(`${id}-salary`);
        salary = r.nextInt(min, max);
        jobTitle = r.pick(JOB_TITLES[job.type]);
        jobType = job.type;
      }
      citizens.push(
        createCitizen({
          id,
          name,
          homeBuildingId: home.id,
          workBuildingId: job?.buildingId ?? null,
          jobTitle,
          salary,
          jobType,
        }),
      );
    }
  }

  return { citizens, jobOccupancy, jobCapacity };
}
