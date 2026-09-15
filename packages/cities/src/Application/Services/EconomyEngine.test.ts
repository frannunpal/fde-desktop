import { describe, it, expect, beforeEach } from 'vitest';
import { createCitizen } from '../../Domain/Entities/Citizen';
import { EconomyEngine } from './EconomyEngine';
import { createMockBuildingWithCode } from '../../test/testFactories';

function makeBuilding(id: string, code: string) {
  return createMockBuildingWithCode(id, code);
}

describe('EconomyEngine', () => {
  let employer: ReturnType<typeof makeBuilding>;
  let shop: ReturnType<typeof makeBuilding>;
  let home: ReturnType<typeof makeBuilding>;
  let citizen: ReturnType<typeof createCitizen>;

  beforeEach(() => {
    employer = makeBuilding('emp', 'COM-0001');
    shop = makeBuilding('shop', 'COM-0002');
    home = makeBuilding('home', 'RES-0001');
    citizen = createCitizen({
      id: 'c1',
      name: 'Ana',
      homeBuildingId: 'home',
      workBuildingId: 'emp',
      jobTitle: 'Camarera',
      salary: 3000,
      jobType: 'COM',
    });
  });

  it('pays salary to employed citizens at payday hour (18:00)', () => {
    const engine = new EconomyEngine([employer, shop, home]);
    engine.tick([citizen], 18, 1);
    expect(citizen.balance).toBeGreaterThan(0);
  });

  it('does not pay salary outside payday hour', () => {
    const engine = new EconomyEngine([employer, shop, home]);
    // balance starts at 0 and no salary at hour 10 → no consumption/rent either
    engine.tick([citizen], 10, 1);
    expect(citizen.balance).toBe(0);
  });

  it('records salary events with economy.salaryPaid key', () => {
    const engine = new EconomyEngine([employer, shop, home]);
    const { events } = engine.tick([citizen], 18, 1);
    const salaryEvents = events.filter(e => e.type === 'economy.salary');
    expect(salaryEvents.length).toBe(1);
    expect(salaryEvents[0].citizenId).toBe('c1');
    expect(salaryEvents[0].messageKey).toBe('economy.salaryPaid');
  });

  it('records consumption at shops when balance allows', () => {
    const engine = new EconomyEngine([employer, shop, home]);
    // Pay salary first so balance > 0
    engine.tick([citizen], 18, 1);
    const { events } = engine.tick([citizen], 18, 1);
    const saleEvents = events.filter(e => e.type === 'economy.sale');
    expect(saleEvents.length).toBeGreaterThan(0);
    expect(saleEvents[0].messageKey).toBe('economy.saleMade');
  });

  it('computes GDP = salaries + consumption', () => {
    const engine = new EconomyEngine([employer, shop, home]);
    const { metrics, events } = engine.tick([citizen], 18, 1);
    const salarySum = events
      .filter(e => e.type === 'economy.salary')
      .reduce((sum, e) => sum + (e.data.amount as number), 0);
    const saleSum = events
      .filter(e => e.type === 'economy.sale')
      .reduce((sum, e) => sum + (e.data.amount as number), 0);
    expect(metrics.gdp).toBeCloseTo(salarySum + saleSum, 1);
  });

  it('computes employment rate from job slots', () => {
    const unemployed = createCitizen({ id: 'c2', name: 'Luis', homeBuildingId: 'home' });
    const engine = new EconomyEngine([employer, shop, home]);
    const { metrics } = engine.tick([citizen, unemployed], 18, 1);
    // 1 employed out of COM job slots (both employer + shop offer slots)
    expect(metrics.employmentRate).toBeGreaterThan(0);
    expect(metrics.employmentRate).toBeLessThanOrEqual(1);
    expect(metrics.population).toBe(2);
  });

  it('emits a metric event per tick', () => {
    const engine = new EconomyEngine([employer, shop, home]);
    const { events } = engine.tick([citizen], 18, 1);
    const metricEvents = events.filter(e => e.type === 'economy.metric');
    expect(metricEvents.length).toBe(1);
    expect(metricEvents[0].messageKey).toBe('economy.metrics');
  });

  it('handles empty population', () => {
    const engine = new EconomyEngine([employer, shop, home]);
    const { metrics, events } = engine.tick([], 18, 1);
    expect(metrics.gdp).toBe(0);
    expect(metrics.population).toBe(0);
    expect(events.some(e => e.type === 'economy.metric')).toBe(true);
  });

  it('is deterministic — same citizens/day → same result', () => {
    const engineA = new EconomyEngine([employer, shop, home]);
    const engineB = new EconomyEngine([employer, shop, home]);
    // Clone the citizen so both engines start from the same (fresh) state —
    // the engine mutates balance, so reusing the same object would make
    // engineB start from engineA's post-tick state.
    const a = engineA.tick([{ ...citizen, balance: 0 }], 18, 3);
    const b = engineB.tick([{ ...citizen, balance: 0 }], 18, 3);
    expect(a.metrics.gdp).toBe(b.metrics.gdp);
    expect(a.events.map(e => e.data.amount)).toEqual(b.events.map(e => e.data.amount));
  });
});
