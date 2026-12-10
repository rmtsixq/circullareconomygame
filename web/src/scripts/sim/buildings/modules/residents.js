import config from '../../../config.js';
import { Citizen } from '../../citizen.js';
import { City } from '../../city.js';
import { Zone as ResidentialZone } from '../../buildings/zones/zone.js';
import { DevelopmentState } from './development.js';
import { SimModule } from './simModule.js';

/**
 * Logic for residents moving into and out of a building
 */
export class ResidentsModule extends SimModule {
  /**
   * @type {ResidentialZone}
   */
  #zone;

  /**
   * @type {Citizen[]}
   */
  #residents = [];

  /**
   * @param {ResidentialZone} zone 
   */
  constructor(zone) {
    super();
    this.#zone = zone;
  }

  /**
   * Returns the number of residents
   * @type {number}
   */
  get count() {
    return this.#residents.length;
  }

  /**
   * Maximum number of residents that can live in this building
   * Grows with the house level (4 / 6 / 8)
   * @returns {number}
   */
  get maximum() {
    const byLevel = config.modules.residents.maxResidentsByLevel;
    return byLevel?.[(this.#zone.development?.level ?? 1) - 1] ?? 4;
  }

  /** Citizens living here (copy) */
  get list() {
    return [...this.#residents];
  }

  /**
   * @param {City} city 
   */
  simulate(city) {
    // If building is abandoned, all residents are evicted and no more residents are allowed to move in.
    if (this.#zone.development.state === DevelopmentState.abandoned && this.#residents.length > 0) {
      this.#evictAll();
    } else if (this.#zone.development.state === DevelopmentState.developed) {
      // Move in new residents if there is room
      // Apply tax policy effects (Level 6+)
      let moveInChance = config.modules.residents.residentMoveInChance;
      if (window.cityPolicies && window.gameState && window.levelUnlocks &&
        window.levelUnlocks.isUnlocked('hq-policy-panel', window.gameState.level)) {
        const taxEffects = window.cityPolicies.getTaxPolicyEffects();
        moveInChance = moveInChance * taxEffects.population;
      }

      if (this.#residents.length < this.maximum && Math.random() < moveInChance) {
        this.#residents.push(new Citizen(this.#zone));
      }
    }

    for (const resident of this.#residents) {
      resident.simulate(city);
    }
  }

  /**
   * Evicts all residents from the building
   */
  #evictAll() {
    for (const resident of this.#residents) {
      resident.dispose();
    }
    this.#residents = [];
  }

  /**
   * Handles any clean up needed before a building is removed
   */
  dispose() {
    this.#evictAll();
  }

  /**
   * Returns an HTML representation of this object
   * @returns {string}
   */
  toHTML() {
    let html = `<div class="info-heading">Residents (${this.#residents.length}/${this.maximum})</div>`;

    html += '<ul class="info-citizen-list">';
    for (const resident of this.#residents) {
      html += resident.toHTML();
    }
    html += '</ul>';

    return html;
  }
}