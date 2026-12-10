/**
 * Scoring System - Circular World
 * City indices (0-100): Wellbeing, Education, Health, Sustainability.
 * Management score is cumulative.
 *
 * Targets are recalculated every simulation tick from the city state and the
 * displayed scores move smoothly towards them. `breakdown` explains every score
 * so the UI can show the player what raises or lowers it.
 */

const INDICES = ['wellbeing', 'education', 'health', 'sustainability'];

/** Base value of every index for an empty city */
const BASE = { wellbeing: 40, education: 20, health: 65, sustainability: 5 };

/**
 * Contribution per building: [base, perLevel].
 * Positive values only count while the building is working
 * (built, powered, connected). Negative values always count.
 */
const CONTRIBUTIONS = {
  'residential': { wellbeing: [3, 1] },
  'commercial': { wellbeing: [3, 1], education: [1, 0] },
  'park': { wellbeing: [4, 0], health: [2, 0], sustainability: [1.5, 0] },
  'school': { education: [12, 4], wellbeing: [2, 0] },
  'hospital': { health: [12, 5], wellbeing: [2, 0] },
  'awareness-center': { education: [6, 3], sustainability: [3, 1.5] },
  'farming': { wellbeing: [1, 0.5], health: [1, 0.5], sustainability: [2, 1] },
  'textile-factory': { wellbeing: [1, 0], health: [-2, 0], sustainability: [-1.5, 0] },
  'technology-factory': { wellbeing: [1, 0], education: [2, 1], health: [-1.5, 0], sustainability: [-1.5, 0] },
  'steel-factory': { wellbeing: [1, 0], health: [-3, 0], sustainability: [-2.5, 0] },
  'automotive-factory': { wellbeing: [1.5, 0], education: [1, 0], health: [-2.5, 0], sustainability: [-2, 0] },
  'recycling-center': { health: [2, 1], education: [2, 0], sustainability: [8, 3] },
  'mrf': { health: [1, 0], sustainability: [5, 2] },
  'water-treatment': { health: [3, 1], sustainability: [4, 1.5] },
  'solar-panel': { sustainability: [4, 1.5] },
  'wind-turbine': { sustainability: [5, 2] },
  'hydro-plant': { wellbeing: [1, 0], sustainability: [5, 2] },
  'waste-to-energy': { health: [-1, 0.3], sustainability: [2, 1] }
};

const FACTORY_TYPES = new Set(['textile-factory', 'technology-factory', 'steel-factory', 'automotive-factory']);
const RENEWABLE_TYPES = new Set(['solar-panel', 'wind-turbine', 'hydro-plant']);

const LABELS = {
  'residential': 'Houses',
  'commercial': 'Eco shops',
  'park': 'Parks',
  'school': 'Schools',
  'hospital': 'Hospitals',
  'awareness-center': 'Awareness centers',
  'farming': 'Farms',
  'textile-factory': 'Textile factories',
  'technology-factory': 'Tech factories',
  'steel-factory': 'Steel mills',
  'automotive-factory': 'Car factories',
  'recycling-center': 'Recycling centers',
  'mrf': 'Sorting plants',
  'water-treatment': 'Water treatment',
  'solar-panel': 'Solar panels',
  'wind-turbine': 'Wind turbines',
  'hydro-plant': 'Hydro dams',
  'waste-to-energy': 'Waste-to-energy'
};

export class ScoringSystem {
  constructor() {
    this.reset();
  }

  /**
   * Adds a temporary bonus (e.g. quiz reward) that fades out slowly
   * @param {'wellbeing'|'education'|'health'|'sustainability'} index
   * @param {number} amount
   */
  addBonus(index, amount) {
    if (!INDICES.includes(index)) return;
    this.bonuses[index] = Math.min(25, (this.bonuses[index] || 0) + amount);
  }

  /**
   * Records recycling / waste processing activity (feeds sustainability)
   * @param {number} amount
   */
  addRecyclingActivity(amount) {
    if (amount > 0) this.recyclingPointsThisTick += amount;
  }

  /**
   * Reports a city problem for the current tick
   * @param {'water'} issue
   */
  reportIssue(issue) {
    if (issue === 'water') this.waterShortageTicks = 3;
  }

  /**
   * Building is built, powered and connected
   */
  #isOperational(building) {
    if (building.development && building.development.state !== 'developed') return false;
    if (building.power && !building.power.isFullyPowered) return false;
    if (building.roadAccess && building.roadAccess.value === false) return false;
    return true;
  }

  /**
   * Recalculate all scores based on current city state.
   * Called every simulation tick.
   */
  calculate() {
    const city = window.game?.city;
    if (!city) return null;

    const parts = { wellbeing: {}, education: {}, health: {}, sustainability: {} };
    const add = (index, label, value) => {
      if (!value) return;
      parts[index][label] = (parts[index][label] || 0) + value;
    };

    for (const index of INDICES) add(index, 'Base', BASE[index]);

    let factoryCount = 0;
    let renewableCount = 0;
    let operationalRecycling = 0;
    let operationalShops = 0;
    let operationalHomes = 0;
    let unpoweredHomes = 0;
    let abandoned = 0;

    city.forEachBuilding((building) => {
      const type = building.type;
      if (building.development?.state === 'abandoned') {
        abandoned++;
        return;
      }

      const operational = this.#isOperational(building);
      const level = building.level ?? building.development?.level ?? 1;

      if (FACTORY_TYPES.has(type)) factoryCount++;
      if (RENEWABLE_TYPES.has(type) && operational) renewableCount++;
      if (type === 'recycling-center' && operational) operationalRecycling++;
      if (type === 'commercial' && operational) operationalShops++;
      if (type === 'residential') {
        if (operational) operationalHomes++;
        else if (building.development?.state === 'developed' && !building.power?.isFullyPowered) unpoweredHomes++;
      }

      const contributions = CONTRIBUTIONS[type];
      if (!contributions) return;
      const label = LABELS[type] || type;
      for (const [index, [base, perLevel]] of Object.entries(contributions)) {
        const value = base + perLevel * (level - 1);
        if (value < 0 || operational) add(index, label, value);
      }
    });

    // ── Wellbeing ──
    if (operationalHomes > 0 && operationalShops > 0) add('wellbeing', 'Homes + shops nearby', 5);
    if (unpoweredHomes > 0) add('wellbeing', 'Homes without power', -Math.min(15, unpoweredHomes * 3));
    if (abandoned > 0) add('wellbeing', 'Abandoned buildings', -Math.min(20, abandoned * 4));

    // ── Health ──
    const pollutionUnlocked = window.levelUnlocks?.isUnlocked('global-pollution', window.gameState?.level ?? 1);
    const pollution = pollutionUnlocked ? (window.globalPollution?.totalPollution || 0) : 0;
    if (pollution > 0) {
      add('health', 'Pollution', -pollution * 0.5);
      add('sustainability', 'Pollution', -pollution * 0.2);
    }
    const wastePercent = window.resourceManager?.getWastePercentage?.() || 0;
    if (wastePercent > 0) {
      add('health', 'Stored waste', -wastePercent * 0.2);
      add('sustainability', 'Stored waste', -wastePercent * 0.15);
    }
    if (this.waterShortageTicks > 0) {
      add('health', 'Water shortage', -8);
      add('wellbeing', 'Water shortage', -4);
      this.waterShortageTicks--;
    }

    // ── Sustainability ──
    if (renewableCount > 0) {
      const share = renewableCount / (renewableCount + factoryCount);
      add('sustainability', 'Clean energy vs. industry', share * 15);
    }
    this.recyclingActivity = this.recyclingActivity * 0.85 + this.recyclingPointsThisTick;
    this.recyclingPointsThisTick = 0;
    if (this.recyclingActivity > 0.5) {
      add('sustainability', 'Recycling activity', Math.min(20, this.recyclingActivity * 0.4));
    }
    if (operationalRecycling > 0 && factoryCount > 0) add('sustainability', 'Closing the loop', 8);

    // Production mode policy (unlocked with the HQ policy panel)
    if (window.cityPolicies && window.levelUnlocks?.isUnlocked('hq-policy-panel', window.gameState?.level ?? 1)) {
      const mode = window.cityPolicies.getProductionModeEffects?.();
      if (mode?.circularScore) add('sustainability', 'Production mode policy', mode.circularScore * 50);
    }

    // ── Bonuses (quiz answers etc.) ──
    for (const index of INDICES) {
      if (this.bonuses[index] > 0.1) {
        add(index, 'Quiz bonus', this.bonuses[index]);
        this.bonuses[index] *= 0.97;
      } else {
        this.bonuses[index] = 0;
      }
    }

    // Targets + breakdown
    const smoothFactor = 0.2;
    for (const index of INDICES) {
      const total = Object.values(parts[index]).reduce((sum, v) => sum + v, 0);
      const target = Math.max(0, Math.min(100, total));
      this.targets[index] = target;
      this.breakdown[index] = Object.entries(parts[index])
        .map(([label, value]) => ({ label, value: Math.round(value * 10) / 10 }))
        .filter((item) => item.value !== 0)
        .sort((a, b) => (a.label === 'Base' ? -1 : b.label === 'Base' ? 1 : Math.abs(b.value) - Math.abs(a.value)));

      const current = this[index];
      let next = current + (target - current) * smoothFactor;
      if (Math.abs(target - next) < 0.15) next = target;
      this[index] = Math.round(next * 10) / 10;
    }

    // Management score: cumulative average satisfaction
    const avg = (this.wellbeing + this.education + this.health + this.sustainability) / 4;
    this.managementScore = Math.round((this.managementScore + avg * 0.01) * 100) / 100;

    if (window.gameState) {
      window.gameState.circularScore = Math.round(this.sustainability);
      window.gameState.wellbeing = Math.round(this.wellbeing);
      window.gameState.education = Math.round(this.education);
      window.gameState.health = Math.round(this.health);
      window.gameState.sustainability = Math.round(this.sustainability);
      window.gameState.managementScore = Math.round(this.managementScore);
    }

    return {
      wellbeing: this.wellbeing,
      education: this.education,
      health: this.health,
      sustainability: this.sustainability,
      managementScore: this.managementScore
    };
  }

  /** Backwards compatible accessors */
  get targetWellbeing() { return this.targets.wellbeing; }
  set targetWellbeing(v) { this.targets.wellbeing = v; }
  get targetEducation() { return this.targets.education; }
  set targetEducation(v) { this.targets.education = v; }
  get targetHealth() { return this.targets.health; }
  set targetHealth(v) { this.targets.health = v; }
  get targetSustainability() { return this.targets.sustainability; }
  set targetSustainability(v) { this.targets.sustainability = v; }

  /**
   * Get score color based on value (0-100)
   * @param {number} score
   * @returns {string} CSS color
   */
  static getScoreColor(score) {
    if (score >= 75) return '#4CAF50';
    if (score >= 50) return '#8BC34A';
    if (score >= 35) return '#FFC107';
    if (score >= 20) return '#FF9800';
    return '#f44336';
  }

  /**
   * @param {number} score
   * @returns {string}
   */
  static getScoreEmoji(score) {
    if (score >= 75) return '🟢';
    if (score >= 50) return '🟡';
    if (score >= 25) return '🟠';
    return '🔴';
  }

  /**
   * Check game over / victory conditions
   * @returns {'success'|'partial-risk'|'collapse'|'total-collapse'|null}
   */
  checkGameCondition() {
    if (this.wellbeing > 75 && this.health > 70 && this.sustainability > 75) return 'success';
    if (this.health < 15 && this.wellbeing < 15) return 'total-collapse';
    if (this.health < 30 || this.wellbeing < 25) return 'collapse';
    if (this.sustainability < 20 && window.gameState && window.gameState.level >= 3) return 'partial-risk';
    return null;
  }

  /**
   * Reset to the values of an empty city
   */
  reset() {
    this.wellbeing = BASE.wellbeing;
    this.education = BASE.education;
    this.health = BASE.health;
    this.sustainability = BASE.sustainability;
    this.managementScore = 0;
    this.targets = { ...BASE };
    this.bonuses = { wellbeing: 0, education: 0, health: 0, sustainability: 0 };
    this.breakdown = { wellbeing: [], education: [], health: [], sustainability: [] };
    this.recyclingActivity = 0;
    this.recyclingPointsThisTick = 0;
    this.waterShortageTicks = 0;
  }
}

// Global instance
window.scoringSystem = new ScoringSystem();
