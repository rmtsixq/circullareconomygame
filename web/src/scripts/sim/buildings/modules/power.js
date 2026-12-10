import { SimModule } from './simModule.js';

/**
 * Power module.
 * The city hands out energy to consumers at the start of every tick
 * (see City#distributeEnergy) and writes the result into `supplied`.
 */
export class PowerModule extends SimModule {
  /**
   * Amount of power this building needs per tick
   * @type {number}
   */
  required = 0;

  /**
   * Amount of power delivered to this building in the current tick
   * @type {number}
   */
  supplied = 0;

  /**
   * @param {Building} building The building this module belongs to
   */
  constructor(building) {
    super();
    this.building = building;
  }

  /**
   * True if the building received all the power it needs this tick
   * @type {boolean}
   */
  get isFullyPowered() {
    return this.required <= 0 || this.supplied >= this.required;
  }

  /**
   * Energy is distributed by the city, nothing to do here
   */
  simulate(city) {}
}
