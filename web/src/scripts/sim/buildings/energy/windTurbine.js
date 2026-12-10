import * as THREE from 'three';
import { Building } from '../building.js';
import { BuildingType } from '../buildingType.js';

/**
 * Wind Turbine - Produces energy from wind
 */
export class WindTurbine extends Building {
  type = BuildingType.windTurbine;

  /**
   * Current level of the wind turbine (1-3)
   * @type {number}
   */
  level = 1;

  /**
   * Maximum level
   * @type {number}
   */
  maxLevel = 3;

  /**
   * Energy production per tick by level
   * @type {Object}
   */
  energyProductionByLevel = {
    1: 12,  // 12 energy per tick (more than solar: 8)
    2: 18,  // 18 energy per tick (more than solar: 13)
    3: 28   // 28 energy per tick (more than solar: 20)
  };

  constructor(x = 0, y = 0) {
    super(x, y);
    this.name = 'Wind Turbine';
    // Wind turbines don't consume energy, they produce it
    this.power.required = 0;
  }

  /**
   * Get current energy production
   * @returns {number}
   */
  get energyProduction() {
    return this.energyProductionByLevel[this.level] || 8;
  }

  /**
   * Upgrade wind turbine to next level
   * @returns {boolean} True if upgrade successful
   */
  upgrade() {
    if (this.level >= this.maxLevel) {
      return false;
    }

    const upgradeCost = this.getUpgradeCost();
    if (window.gameState && window.gameState.spendMoney(upgradeCost)) {
      this.level++;
      return true;
    } else if (window.gameState) {
      // Not enough money - show notification
      if (window.ui) {
        window.ui.showNotification(
          'Insufficient Funds',
          `Upgrade requires ${upgradeCost.toLocaleString()} units. Your current funds: ${window.gameState.money.toLocaleString()}`,
          'error'
        );
      }
    }

    return false;
  }

  /**
   * Get upgrade cost for current level
   * @returns {number}
   */
  getUpgradeCost() {
    // Base cost * 1.25^(current level) - reduced from 1.8
    return Math.floor(this.getBaseCost() * Math.pow(1.25, this.level));
  }

  /**
   * Get base cost of wind turbine
   * @returns {number}
   */
  getBaseCost() {
    return 20000;
  }

  /**
   * Refresh view with appropriate model
   */
  refreshView() {
    if (!window.assetManager) {
      console.error('AssetManager not available');
      return;
    }

    let modelName = `${this.type}-${this.level}`;

    // Check if model exists
    if (!window.assetManager.models || !window.assetManager.models[modelName]) {
      // Fallback to level 1
      modelName = `${this.type}-1`;
    }

    if (!window.assetManager.models || !window.assetManager.models[modelName]) {
      console.error(`Model not found: ${modelName} for wind turbine`);
      return;
    }

    try {
      let mesh = window.assetManager.getModel(modelName, this);

      if (!mesh) {
        console.error(`Failed to load model: ${modelName}`);
        return;
      }

      this.setMesh(mesh);
    } catch (error) {
      console.error(`Error loading model ${modelName}:`, error);
    }
  }

  /**
   * Simulate wind turbine for one tick
   * @param {City} city 
   */
  simulate(city) {
    super.simulate(city);

    // Produce energy only if road access is available
    if (window.gameState && this.roadAccess.value) {
      const energyProduced = this.energyProduction;
      window.gameState.addEnergy(energyProduced);

      // Show energy effect occasionally (every 5 ticks to avoid spam)
      if (window.visualEffects && window.game && (window.game.currentTick % 5 === 0)) {
        window.visualEffects.showEnergyEffect(this, energyProduced);
      }
    }
  }

  /**
   * Returns HTML representation
   * @returns {string}
   */
  toHTML() {
    let html = super.toHTML();

    html += `
      <div class="info-heading">
        <svg class="info-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12c2.2 0 4-1.8 4-4s-1.8-4-4-4-4 1.8-4 4 1.8 4 4 4Z"/><path d="M12 12c0 2.2 1.8 4 4 4s4-1.8 4-4-1.8-4-4-4-4 1.8-4 4Z"/><path d="M12 12c-2.2 0-4 1.8-4 4s1.8 4 4 4 4-1.8 4-4-1.8-4-4-4Z"/><path d="M12 2v10"/><path d="M12 12v10"/><path d="M12 12H2"/><path d="M22 12H12"/></svg>
        Wind Turbine
      </div>
      <span class="info-label">Level </span>
      <span class="info-value">${this.level}/${this.maxLevel}</span>
      <br>
      <span class="info-label">Energy Production </span>
      <span class="info-value">${this.energyProduction} <svg class="info-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>/tick</span>
      <br>
    `;

    // Upgrade button
    if (this.level < this.maxLevel) {
      const upgradeCost = this.getUpgradeCost();
      html += `
        <div style="padding: 8px; margin-top: 8px;">
          <button class="action-button" onclick="window.game?.upgradeFactory(${this.x}, ${this.y})" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;">
            <svg class="info-svg" style="margin: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
            Upgrade · 💰${upgradeCost.toLocaleString('en-US')}
          </button>
        </div>
      `;
    }

    return html;
  }
}

