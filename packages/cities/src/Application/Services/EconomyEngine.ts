/**
 * EconomyEngine — Circular-flow economy for the city simulation
 *
 * Simple closed-economy model (per Fran's decision 2026-08-03):
 * - employers pay salaries to employed citizens each day at 18:00 sim
 * - citizens spend a share of their balance at commercial buildings (COM)
 * - citizens pay rent to their home building's manager when balance allows
 * - metrics: local GDP = Σ salaries + Σ sales; employment rate;
 *   total consumption; population
 *
 * No dynamic pricing in phase 1 — fixed deterministic amounts.
 * Deterministic: shop selection uses a stable hash of the citizen id.
 */

import type { Building } from '../../Domain/Entities/Building';
import type { Citizen } from '../../Domain/Entities/Citizen';
import type { SimulationEvent } from '../../Domain/Events/SimulationEvent';
import { createEvent } from '../../Domain/Events/SimulationEvent';
import { buildingCodePrefix } from '../UseCases/PopulationGenerator';
import { murmurHash3 } from '../UseCases/SeededRandom';

export interface EconomyMetrics {
  /** Local GDP: Σ salaries paid + Σ sales (credits, this sim day) */
  gdp: number;
  /** Employment rate 0-1 (employed / population) */
  employmentRate: number;
  /** Total consumer spending (credits, this sim day) */
  consumption: number;
  /** Population count */
  population: number;
}

export interface EconomyDayResult {
  metrics: EconomyMetrics;
  events: SimulationEvent[];
}

/** Share of daily salary spent at shops (0-1) */
const CONSUMPTION_RATE = 0.35;
/** Fixed daily rent (credits) */
const DAILY_RENT = 120;
/** Hour of day when salaries are paid */
const PAYDAY_HOUR = 18;

export class EconomyEngine {
  private buildings: Building[];

  constructor(buildings: Building[]) {
    this.buildings = buildings;
  }

  /**
   * Advance the economy over a time slice.
   * Salaries are paid when the slice crosses 18:00; spending/rent happen
   * when the citizen has balance.
   */
  tick(citizens: Citizen[], timeOfDay: number, hours: number): EconomyDayResult {
    const events: SimulationEvent[] = [];
    const shops = this.buildings.filter(
      b => buildingCodePrefix(b.attributes.buildingCode) === 'COM',
    );

    // Does this tick cross into the payday hour?
    // Pays when the simulation arrives at (or passes) 18:00 — but only once,
    // i.e. when the slice started before payday.
    const start = (((timeOfDay - hours) % 24) + 24) % 24;
    const payday = timeOfDay >= PAYDAY_HOUR && start < PAYDAY_HOUR;

    let salaries = 0;
    let sales = 0;
    let consumption = 0;
    let employed = 0;

    for (const citizen of citizens) {
      // Salary — only at payday hour
      if (payday && citizen.workBuildingId && citizen.salary > 0) {
        const dailySalary = citizen.salary / 30; // monthly salary → daily
        citizen.balance += dailySalary;
        salaries += dailySalary;
        employed += 1;
        events.push(
          createEvent(
            'economy.salary',
            timeOfDay,
            'economy.salaryPaid',
            { citizenName: citizen.name, amount: Math.round(dailySalary) },
            { citizenId: citizen.id, buildingId: citizen.workBuildingId },
          ),
        );
      }

      // Rent — when balance allows
      if (citizen.balance >= DAILY_RENT) {
        citizen.balance -= DAILY_RENT;
        events.push(
          createEvent(
            'economy.rent',
            timeOfDay,
            'economy.rentPaid',
            { citizenName: citizen.name, amount: DAILY_RENT },
            { citizenId: citizen.id, buildingId: citizen.homeBuildingId },
          ),
        );
      }

      // Consumption — spend a share of the daily salary when balance allows
      const spend = Math.min(citizen.balance, (citizen.salary / 30) * CONSUMPTION_RATE);
      if (spend > 0 && shops.length > 0) {
        citizen.balance -= spend;
        consumption += spend;
        const shop = shops[Math.abs(murmurHash3(citizen.id)) % shops.length];
        sales += spend;
        events.push(
          createEvent(
            'economy.sale',
            timeOfDay,
            'economy.saleMade',
            { citizenName: citizen.name, shopId: shop.id, amount: Math.round(spend) },
            { citizenId: citizen.id, buildingId: shop.id },
          ),
        );
      }
    }

    const population = citizens.length;
    const employmentRate = population > 0 ? employed / population : 0;
    const gdp = salaries + sales;

    events.push(
      createEvent('economy.metric', timeOfDay, 'economy.metrics', {
        gdp: Math.round(gdp),
        employmentRate: Math.round(employmentRate * 100),
        consumption: Math.round(consumption),
        population,
      }),
    );

    return {
      metrics: { gdp, employmentRate, consumption, population },
      events,
    };
  }
}
