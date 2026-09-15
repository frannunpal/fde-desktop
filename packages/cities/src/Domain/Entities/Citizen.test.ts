import { describe, it, expect } from 'vitest';
import { createCitizen } from './Citizen';
import { getActivity, getActivityTarget, SCHEDULE_BANDS } from './CitizenSchedule';

const citizen = createCitizen({
  id: 'c1',
  name: 'Ana',
  homeBuildingId: 'b-home',
  workBuildingId: 'b-work',
  jobTitle: 'Camarera',
  salary: 1800,
  jobType: 'COM',
});

describe('Citizen', () => {
  it('creates a citizen with defaults', () => {
    const c = createCitizen({ id: 'c2', name: 'Luis', homeBuildingId: 'b2' });
    expect(c.workBuildingId).toBeNull();
    expect(c.jobTitle).toBe('Desempleado');
    expect(c.salary).toBe(0);
    expect(c.balance).toBe(0);
  });

  it('keeps provided fields', () => {
    expect(citizen.homeBuildingId).toBe('b-home');
    expect(citizen.workBuildingId).toBe('b-work');
    expect(citizen.jobType).toBe('COM');
  });
});

describe('CitizenSchedule', () => {
  it('has 8 bands covering 0-24', () => {
    expect(SCHEDULE_BANDS).toHaveLength(8);
    let prev = 0;
    for (const band of SCHEDULE_BANDS) {
      expect(band.from).toBe(prev);
      prev = band.to;
    }
    expect(prev).toBe(24);
  });

  it('sleeps at night', () => {
    expect(getActivity(0)).toBe('sleeping');
    expect(getActivity(3.5)).toBe('sleeping');
    expect(getActivity(23.5)).toBe('sleeping');
  });

  it('commutes at 07:00 and 19:00', () => {
    expect(getActivity(7)).toBe('commuting');
    expect(getActivity(7.5)).toBe('commuting');
    expect(getActivity(19)).toBe('commuting');
  });

  it('works at 08:00-14:00 and 16:00-19:00', () => {
    expect(getActivity(8)).toBe('working');
    expect(getActivity(12)).toBe('working');
    expect(getActivity(16)).toBe('working');
    expect(getActivity(18.5)).toBe('working');
  });

  it('has leisure at 14:00-16:00 and 20:00-23:00', () => {
    expect(getActivity(14)).toBe('leisure');
    expect(getActivity(15.5)).toBe('leisure');
    expect(getActivity(21)).toBe('leisure');
  });

  it('wraps negative and overflow hours', () => {
    expect(getActivity(-1)).toBe('sleeping');
    expect(getActivity(25)).toBe('sleeping');
  });

  it('targets work building when working', () => {
    expect(getActivityTarget(12, citizen)).toEqual({
      buildingId: 'b-work',
      activity: 'working',
    });
  });

  it('targets home when sleeping', () => {
    expect(getActivityTarget(2, citizen)).toEqual({
      buildingId: 'b-home',
      activity: 'sleeping',
    });
  });

  it('has no fixed target while commuting/leisure', () => {
    expect(getActivityTarget(7, citizen).buildingId).toBeNull();
    expect(getActivityTarget(21, citizen).buildingId).toBeNull();
  });

  it('handles unemployed citizens (no work target)', () => {
    const unemployed = createCitizen({ id: 'c3', name: 'Pepe', homeBuildingId: 'b3' });
    expect(getActivityTarget(12, unemployed)).toEqual({
      buildingId: null,
      activity: 'working',
    });
  });
});
