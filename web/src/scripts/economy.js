/**
 * City economy: taxes, running costs and the natural water supply.
 *
 * Money flow per tick
 *   + taxes      every resident pays a little, residents with a job pay more
 *   + sales      products sold on the market or in Eco Shops (market.js)
 *   - upkeep     every building has a running cost (buildCatalog.js)
 *   - purchases  raw materials bought on the market
 */
import { getUpkeep } from './buildCatalog.js';

/** Tax paid per tick by every resident */
export const TAX_PER_RESIDENT = 1;
/** Extra tax paid per tick by a resident with a job */
export const TAX_PER_WORKER = 4;
/** Fresh water the river supplies every tick */
export const RIVER_WATER_PER_TICK = 2.5;

/** Tax policy → tax multiplier and how fast new residents move in */
export const TAX_POLICIES = {
  low: { tax: 0.7, population: 1.3, label: 'Low taxes', effect: '-30% tax income, people move in faster' },
  medium: { tax: 1, population: 1, label: 'Normal taxes', effect: 'Balanced' },
  high: { tax: 1.35, population: 0.6, label: 'High taxes', effect: '+35% tax income, people move in slower' }
};

/**
 * Counts residents and workers of the city
 * @param {import('./sim/city.js').City} city
 */
export function getWorkforce(city) {
  let residents = 0;
  let workingAge = 0;
  let employed = 0;
  city.forEachBuilding((building) => {
    const list = building.residents?.list;
    if (!list) return;
    for (const citizen of list) {
      residents++;
      if (citizen.state === 'school' || citizen.state === 'retired') continue;
      workingAge++;
      if (citizen.workplace) employed++;
    }
  });
  return { residents, workingAge, employed, unemployed: workingAge - employed };
}

/** Tax policy currently in force */
export function getTaxPolicy() {
  return TAX_POLICIES[window.cityPolicies?.taxPolicy] ?? TAX_POLICIES.medium;
}

/**
 * Runs the economy for one tick (called after the city simulated)
 * @param {import('./sim/city.js').City} city
 * @param {number} tick
 */
export function runEconomyTick(city, tick) {
  const gameState = window.gameState;
  if (!gameState || !city) return;

  // Taxes
  const workforce = getWorkforce(city);
  const tax = (workforce.residents * TAX_PER_RESIDENT + workforce.employed * TAX_PER_WORKER) * getTaxPolicy().tax;
  gameState.addMoney(tax, 'tax');
  gameState.workforce = workforce;

  // Running costs
  let upkeep = 0;
  city.forEachBuilding((building) => {
    if (building.isPlayerHouse) return;
    if (building.development?.state === 'abandoned') return;
    upkeep += getUpkeep(building.type);
  });
  gameState.payUpkeep(upkeep);

  // The river keeps supplying a little fresh water
  window.resourceManager?.addResource('water', RIVER_WATER_PER_TICK);

  // Debt warning
  if (gameState.money < 0 && tick % 20 === 0) {
    window.ui?.showNotification(
      'The city is in debt',
      'Running costs are higher than your income. Give residents jobs, sell more products or demolish buildings you do not need.',
      'error'
    );
  }

  gameState.closeLedger();
}
