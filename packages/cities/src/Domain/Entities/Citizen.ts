/**
 * Citizen — A simulated resident of the generated city
 *
 * Each citizen lives in a home building (RES/MIX) and works at a job
 * building (COM/IND/GOV/EDU/MED). Their schedule is driven by
 * CitizenSchedule and their movement by the road graph Pathfinder.
 */

export type Activity = 'sleeping' | 'commuting' | 'working' | 'leisure' | 'home';

/**
 * Job type codes from buildingCode (see AttributeGenerator):
 * RES residential, COM commercial, IND industrial, GOV government,
 * EDU education, MED medical, MIX mixed.
 */
export type JobType = 'COM' | 'IND' | 'GOV' | 'EDU' | 'MED';

export interface Citizen {
  /** Unique identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Building id where the citizen lives */
  homeBuildingId: string;
  /** Building id where the citizen works (null = unemployed) */
  workBuildingId: string | null;
  /** Job title (deterministic) */
  jobTitle: string;
  /** Monthly salary in credits (deterministic) */
  salary: number;
  /** Current balance in credits (starts at 0) */
  balance: number;
  /** Job type of the work building */
  jobType: JobType | null;
}

export function createCitizen(params: {
  id: string;
  name: string;
  homeBuildingId: string;
  workBuildingId?: string | null;
  jobTitle?: string;
  salary?: number;
  jobType?: JobType | null;
}): Citizen {
  return {
    id: params.id,
    name: params.name,
    homeBuildingId: params.homeBuildingId,
    workBuildingId: params.workBuildingId ?? null,
    jobTitle: params.jobTitle ?? 'Desempleado',
    salary: params.salary ?? 0,
    balance: 0,
    jobType: params.jobType ?? null,
  };
}
