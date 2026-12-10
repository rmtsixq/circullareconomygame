/**
 * Game State Management
 * Manages money, energy, level, XP, and Circular Score
 */
/** Money a new city starts with */
export const STARTING_MONEY = 75000;

/** Empty income/expense record for one tick */
export function emptyLedger() {
  return { sales: 0, tax: 0, upkeep: 0, purchases: 0, other: 0 };
}

export class GameState {
  constructor() {
    // Starting values
    this.money = STARTING_MONEY;
    this.energy = 0; // ⚡ Battery (energy left over from the last tick)
    this.energyProducedThisTick = 0;
    this.level = 1;
    // XP is now a secondary progress mechanic (optional visualization)
    this.xp = 0;
    this.circularScore = 0;

    // City Indices (0-100) - from ScoringSystem
    this.wellbeing = 40;       // 🟢 Wellbeing
    this.education = 20;       // 🎓 Education
    this.health = 65;          // 🏥 Health
    this.sustainability = 5;   // ♻️ Sustainability
    this.managementScore = 0;  // ⭐ Management Score

    /**
     * Total city population
     * @type {number}
     */
    this.population = 0;

    /**
     * Active scenario ID (null if no scenario)
     * @type {string|null}
     */
    this.scenarioId = null;

    /**
     * Whether a scenario is currently active
     * @type {boolean}
     */
    this.scenarioActive = false;

    /** Income and expenses collected during the current tick */
    this.ledger = emptyLedger();
    /** Income and expenses of the last finished tick (shown in the UI) */
    this.lastLedger = emptyLedger();
  }

  /** Net money change of the last tick */
  get netIncome() {
    const l = this.lastLedger;
    return l.sales + l.tax + l.other - l.upkeep - l.purchases;
  }

  /**
   * Add money
   * @param {number} amount
   * @param {'sales'|'tax'|'other'} [kind] Ledger category
   */
  addMoney(amount, kind = 'other') {
    if (!(amount > 0)) return;
    this.money += amount;
    this.ledger[kind] = (this.ledger[kind] || 0) + amount;
    this.updateUI();
  }

  /**
   * Spend money
   * @param {number} amount
   * @param {'purchases'|'upkeep'|null} [kind] Ledger category (construction is not counted)
   * @returns {boolean} True if successful, false if not enough money
   */
  spendMoney(amount, kind = null) {
    if (this.money >= amount) {
      this.money -= amount;
      if (kind) this.ledger[kind] = (this.ledger[kind] || 0) + amount;
      this.updateUI();
      return true;
    }
    return false;
  }

  /**
   * Pays a running cost even if it pushes the treasury into debt
   * @param {number} amount
   */
  payUpkeep(amount) {
    if (!(amount > 0)) return;
    this.money -= amount;
    this.ledger.upkeep += amount;
    this.updateUI();
  }

  /** Closes the books of the current tick */
  closeLedger() {
    this.lastLedger = this.ledger;
    this.ledger = emptyLedger();
  }

  /**
   * Add energy
   * @param {number} amount 
   */
  addEnergy(amount) {
    if (!(amount > 0)) return;
    this.energy += amount;
    this.energyProducedThisTick += amount;
    this.updateUI();
  }

  /**
   * Consume energy
   * @param {number} amount 
   * @returns {boolean} True if successful, false if not enough energy
   */
  consumeEnergy(amount) {
    if (this.energy >= amount) {
      this.energy -= amount;
      this.updateUI();
      return true;
    }
    return false;
  }

  /**
   * Add XP and check for level up
   * @param {number} amount 
   */
  addXP(amount) {
    // All levels use normal XP now (no special Level 1 handling)
    this.xp += amount;
    this.checkLevelUp();
    this.updateUI();
  }


  /**
   * Check if player should level up
   * Now based on score conditions from LevelUnlocks
   */
  checkLevelUp() {
    if (!window.levelUnlocks) return;

    // Disable leveling during tutorial to prevent flow breakage
    if (window.tutorialState && window.tutorialState.isActive) {
      return;
    }

    const nextLevel = this.level + 1;
    if (nextLevel <= 6) {
      if (window.levelUnlocks.isRequirementMet(nextLevel, this)) {
        const previousLevel = this.level;
        this.level = nextLevel;

        // Initialize market based on new level
        if (window.market) {
          window.market.initialize(this.level);
        }

        // Notify UI to update unlocked features
        if (window.ui && window.ui.onLevelUp) {
          window.ui.onLevelUp(this.level, previousLevel);
        }

        // Check for subsequent level ups (in case multiple levels reached at once)
        this.checkLevelUp();
      }
    }
  }

  /**
   * Update Circular Score
   * @param {number} amount 
   */
  updateCircularScore(amount) {
    // Recycling / waste processing feeds the sustainability index
    if (window.scoringSystem && amount > 0) {
      window.scoringSystem.addRecyclingActivity(amount);
    }
  }

  /**
   * Calculate Circular Score based on comprehensive circular economy metrics
   * Now delegates to the ScoringSystem for full 5-index calculation
   */
  calculateCircularScore() {
    if (window.scoringSystem) {
      const scores = window.scoringSystem.calculate();
      if (scores) {
        this.circularScore = Math.round(scores.sustainability);
      }
    }
    if (window.game && window.game.city) {
      this.population = window.game.city.population;
    }

    this.updateUI();
    return this.circularScore;
  }

  /**
   * Update UI elements
   */
  updateUI() {
    // Coalesce many changes per tick into a single DOM update
    if (this._uiUpdatePending) return;
    this._uiUpdatePending = true;
    requestAnimationFrame(() => {
      this._uiUpdatePending = false;
      if (window.ui && window.ui.updateGameState) {
        window.ui.updateGameState(this);
      }
    });
  }

  /**
   * Get XP progress percentage for current level
   * (Simplified since leveling is score-based)
   * @returns {number} 0-100
   */
  getXPProgress() {
    // Return a dummy value or use managementScore/total indices as progress
    const totalScore = (this.wellbeing + this.sustainability + this.health + this.education) / 4;
    return totalScore;
  }

  /**
   * Get display XP
   * @returns {number}
   */
  getDisplayXP() {
    return Math.round(this.managementScore);
  }

  /**
   * Reset to initial state (for new game)
   */
  reset() {
    this.money = STARTING_MONEY;
    this.ledger = emptyLedger();
    this.lastLedger = emptyLedger();
    this.energy = 0;
    this.energyProducedThisTick = 0;
    this.level = 1;
    this.xp = 0;
    this.circularScore = 0;
    this.wellbeing = 40;
    this.education = 20;
    this.health = 65;
    this.sustainability = 5;
    this.population = 0;
    this.managementScore = 0;
    this.scenarioId = null;
    this.scenarioActive = false;
    if (window.scoringSystem) {
      window.scoringSystem.reset();
    }
    this.updateUI();
  }
}

// Global game state instance
window.gameState = new GameState();

