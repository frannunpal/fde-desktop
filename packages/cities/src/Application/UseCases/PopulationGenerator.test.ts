import { describe, it, expect } from 'vitest';
import type { Building } from '../../Domain/Entities/Building';
import { generatePopulation } from './PopulationGenerator';
import { SeededRandom } from './SeededRandom';
import { createMockBuildingWithCode } from '../../test/testFactories';

function makeBuilding(
  id: string,
  code: string,
  residents: number,
  neighborhoodId = 'residential',
  height = 12,
): Building {
  return createMockBuildingWithCode(id, code, { residents, neighborhoodId, height });
}

describe('generatePopulation', () => {
  it('creates one citizen per RES resident', () => {
    const buildings = [makeBuilding('home1', 'RES-001', 3), makeBuilding('home2', 'RES-002', 2)];
    const { citizens } = generatePopulation(buildings, 'seed');
    expect(citizens).toHaveLength(5);
    for (const c of citizens) {
      expect(c.homeBuildingId === 'home1' || c.homeBuildingId === 'home2').toBe(true);
    }
  });

  it('assigns workers to job buildings within capacity', () => {
    // 4 residents, one COM job building
    const buildings = [
      makeBuilding('home1', 'RES-001', 4),
      makeBuilding('shop', 'COM-001', 0, 'residential'),
    ];
    const { citizens, jobOccupancy, jobCapacity } = generatePopulation(buildings, 'seed');
    const employed = citizens.filter(c => c.workBuildingId !== null);
    expect(employed.length).toBeGreaterThan(0);
    expect(jobCapacity.get('shop')!).toBeGreaterThanOrEqual(jobOccupancy.get('shop') ?? 0);
    for (const c of employed) {
      expect(c.workBuildingId).toBe('shop');
      expect(c.salary).toBeGreaterThan(0);
    }
  });

  it('citizens without jobs are unemployed with 0 salary', () => {
    const buildings = [makeBuilding('home1', 'RES-001', 2)];
    const { citizens } = generatePopulation(buildings, 'seed');
    expect(citizens).toHaveLength(2);
    for (const c of citizens) {
      expect(c.workBuildingId).toBeNull();
      expect(c.salary).toBe(0);
      expect(c.jobTitle).toBe('Desempleado');
    }
  });

  it('is deterministic — same seed gives same population', () => {
    const buildings = [
      makeBuilding('home1', 'RES-001', 3, 'residential'),
      makeBuilding('home2', 'RES-002', 2, 'downtown'),
      makeBuilding('shop1', 'COM-001', 0, 'residential'),
      makeBuilding('shop2', 'COM-002', 0, 'downtown'),
    ];
    const a = generatePopulation(buildings, 'ciudad-42');
    const b = generatePopulation(buildings, 'ciudad-42');
    expect(a.citizens.map(c => c.id)).toEqual(b.citizens.map(c => c.id));
    expect(a.citizens.map(c => c.workBuildingId)).toEqual(b.citizens.map(c => c.workBuildingId));
    expect(a.citizens.map(c => c.salary)).toEqual(b.citizens.map(c => c.salary));
    expect(a.citizens.map(c => c.name)).toEqual(b.citizens.map(c => c.name));
  });

  it('different seeds give different populations', () => {
    const buildings = [makeBuilding('home1', 'RES-001', 20), makeBuilding('shop', 'COM-001', 0)];
    const a = generatePopulation(buildings, 'seed-A');
    const b = generatePopulation(buildings, 'seed-B');
    const namesA = a.citizens.map(c => c.name).join(',');
    const namesB = b.citizens.map(c => c.name).join(',');
    expect(namesA).not.toBe(namesB);
  });

  it('honors the injected PRNG for reproducibility', () => {
    const buildings = [makeBuilding('home1', 'RES-001', 4)];
    const r1 = new SeededRandom('custom');
    const r2 = new SeededRandom('custom');
    const a = generatePopulation(buildings, 'seed', r1);
    const b = generatePopulation(buildings, 'seed', r2);
    expect(a.citizens.map(c => c.id)).toEqual(b.citizens.map(c => c.id));
  });

  it('handles buildings with no residents (COM-only cities produce empty population)', () => {
    const buildings = [makeBuilding('shop', 'COM-001', 0)];
    const { citizens } = generatePopulation(buildings, 'seed');
    expect(citizens).toHaveLength(0);
  });

  it('MIX buildings host residents', () => {
    const buildings = [makeBuilding('mix1', 'MIX-001', 2)];
    const { citizens } = generatePopulation(buildings, 'seed');
    expect(citizens).toHaveLength(2);
  });

  it('assigns distinct names', () => {
    const buildings = [makeBuilding('home1', 'RES-001', 30)];
    const { citizens } = generatePopulation(buildings, 'seed');
    const names = new Set(citizens.map(c => c.name));
    expect(names.size).toBe(30);
  });

  it('never exceeds job capacity', () => {
    const buildings = [
      makeBuilding('home1', 'RES-001', 50),
      makeBuilding('shop1', 'COM-001', 0),
      makeBuilding('shop2', 'COM-002', 0),
    ];
    const { citizens, jobOccupancy, jobCapacity } = generatePopulation(buildings, 'seed');
    for (const [bId, cap] of jobCapacity) {
      expect(jobOccupancy.get(bId) ?? 0).toBeLessThanOrEqual(cap);
    }
    const employed = citizens.filter(c => c.workBuildingId !== null).length;
    const totalSlots = [...jobCapacity.values()].reduce((a, b) => a + b, 0);
    expect(employed).toBeLessThanOrEqual(totalSlots);
  });

  it('caps population to MAX_POPULATION (regression: 51k residents froze browser)', () => {
    // 100 RES buildings × 500 residents each = 50k potential citizens
    const buildings = Array.from({ length: 100 }, (_, i) =>
      makeBuilding(`home${i}`, 'RES-001', 500),
    );
    const t0 = Date.now();
    const { citizens } = generatePopulation(buildings, 'big-city');
    const elapsed = Date.now() - t0;
    expect(citizens.length).toBeLessThanOrEqual(4000);
    // Must complete fast — the old code spun forever in the name-uniqueness loop
    expect(elapsed).toBeLessThan(2000);
  });

  it('allows name duplicates beyond the finite name pool (1056 combos)', () => {
    // 3000 citizens >> 1056 possible names — must not hang, duplicates allowed
    const buildings = Array.from({ length: 6 }, (_, i) => makeBuilding(`home${i}`, 'RES-001', 500));
    const { citizens } = generatePopulation(buildings, 'big-city-2');
    expect(citizens.length).toBeGreaterThan(1056);
    const uniqueNames = new Set(citizens.map(c => c.name));
    expect(uniqueNames.size).toBeLessThan(citizens.length);
  });
});
