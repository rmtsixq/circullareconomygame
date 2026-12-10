import * as THREE from 'three';
import { Building } from '../building.js';
import { BuildingType } from '../buildingType.js';

/**
 * Awareness Center (Circular Awareness Center)
 * Education + sustainability contribution, increases recycling efficiency
 */
export class AwarenessCenter extends Building {
  type = BuildingType.awarenessCenter;
  level = 1;
  maxLevel = 3;
  energyConsumption = 4;

  constructor(x, y) {
    super(x, y);
    this.power.required = this.energyConsumption;
    this.name = 'Circular Awareness Center';

    this.jobs = {
      maxWorkers: 5,
      workers: [],
      get availableJobs() { return this.maxWorkers - this.workers.length; }
    };
    this.requiredWorkers = 2;
    this.maxWorkers = 5;
  }

  getBaseCost() {
    return window.buildCatalog?.getBuildCost(this.type) || 40000;
  }

  simulate(city, currentTick) {
    super.simulate(city, currentTick);
  }

  upgrade() {
    if (this.level >= this.maxLevel) return false;
    
    const cost = this.getUpgradeCost();
    if (window.gameState && !window.gameState.spendMoney(cost)) {
      if (window.ui) {
        window.ui.showNotification('💰 Insufficient Funds', `Upgrade requires ${cost.toLocaleString()} 💰.`, 'error');
      }
      return false;
    }
    
    this.level++;
    this.jobs.maxWorkers = 5 + (this.level - 1) * 2;
    this.maxWorkers = this.jobs.maxWorkers;
    this.refreshView();
    return true;
  }

  getUpgradeCost() {
    return this.level >= this.maxLevel ? 0 : Math.floor(this.getBaseCost() * 0.8 * this.level);
  }

  /**
   * Get recycling efficiency multiplier based on level
   * This increases recycling center output when an awareness center exists
   */
  getRecyclingBoost() {
    return 1 + (this.level * 0.1); // 1.1x, 1.2x, 1.3x
  }

  refreshView() {
    const modelName = `awareness-center-${this.level}`;
    if (!window.assetManager) return;
    const mesh = window.assetManager.getModel(modelName, this);
    this.setMesh(mesh);
  }

  dispose() {
    if (this.jobs && this.jobs.workers) {
      this.jobs.workers.forEach(w => {
        if (w) { w.workplace = null; w.state = 'unemployed'; }
      });
      this.jobs.workers = [];
    }
    super.dispose();
  }

  toHTML() {
    const workerCount = this.jobs?.workers?.length || 0;
    const canUpgrade = this.level < this.maxLevel;

    return `
      <div class="info-panel">
        <div class="info-heading">
          <svg class="info-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
          ${this.name}
        </div>
        <div class="info-section">
          <span class="info-label">Level </span>
          <span class="info-value">${this.level}/${this.maxLevel}</span>
          <br>
          <span class="info-label">Workers </span>
          <span class="info-value">${workerCount}/${this.jobs.maxWorkers}</span>
          <br>
          <span class="info-label">Education Contribution </span>
          <span class="info-value" style="color: #2196F3;">+${4 + (this.level - 1) * 2}</span>
          <br>
          <span class="info-label">Recycling Boost </span>
          <span class="info-value" style="color: #8BC34A;">x${this.getRecyclingBoost().toFixed(1)}</span>
        </div>
        ${canUpgrade ? `
          <div style="padding: 8px; margin-top: 8px;">
            <button class="action-button" onclick="window.game.upgradeFactory(${this.x}, ${this.y})" style="width: 100%;">
              ⬆️ Upgrade (${this.getUpgradeCost().toLocaleString()} 💰)
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }
}
