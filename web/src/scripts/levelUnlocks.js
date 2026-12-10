export class LevelUnlocks {
  /**
   * Check if a feature is unlocked at current level
   * @param {string} feature - Feature name
   * @param {number} currentLevel - Current player level
   * @returns {boolean}
   */
  static isUnlocked(feature, currentLevel) {
    const unlockLevel = this.unlockLevels[feature];
    if (!unlockLevel) {
      return true;
    }
    return currentLevel >= unlockLevel;
  }

  /**
   * Get unlock level for a feature
   * @param {string} feature 
   * @returns {number}
   */
  static getUnlockLevel(feature) {
    return this.unlockLevels[feature] || 1;
  }

  /**
   * Unlock levels for all features (6-level model)
   * @type {Object}
   */
  static unlockLevels = {
    // Level 1 - Basic Setup (Start)
    'player-house': 1,
    'energy-pool': 1,
    'solar-panel': 1,
    'textile-factory': 1,
    'residential-level-1': 1,
    'park': 1,
    'money': 1,
    'tick-system': 1,
    'auto-sell': 1,
    'road': 1,
    'inventory-panel': 1,
    'material-shop': 1,
    'residential-level-2': 2,
    'production-queue': 2,
    'auto-buy': 2,
    'commercial-zone': 2,
    'school': 2,
    'hospital': 2,

    // Level 3 - Recycling (Sustainability > 40)
    'recycling-center': 3,
    'local-waste': 3,
    'waste-color-system': 3,
    'waste-bar': 3,
    'circular-score': 3,
    'recycled-material': 3,
    'hq-policy-panel': 3,
    'hq-statistics': 3,
    'awareness-center': 3,
    'mrf': 3,
    'water-treatment': 3,

    // Level 4 - Clean Energy & Crisis (Emission / Environment Focused)
    'wind-turbine': 4,
    'waste-to-energy': 4,
    'global-pollution': 4,
    'energy-priority': 4,

    // Level 5 - Technology & Symbiosis (Sustainability > 70)
    'technology-factory': 5,
    'farming-area': 5,
    'hydro-plant': 5,
    'industrial-symbiosis': 5,
    'residential-level-3': 5,

    // Level 6 - Net Zero City (Wellbeing > 75 & Health > 70)
    'steel-factory': 6,
    'automotive-factory': 6,
    'net-zero-bonus': 6,
    'achievements': 6,
    // Not part of the game (exploitable trade, placeholder research tree)
    'hq-trade': 99,
    'hq-research': 99
  };

  /**
   * Conditions required to reach each level
   */
  static levelConditions = {
    2: (gs) => gs.wellbeing >= 55,
    3: (gs) => gs.sustainability >= 40,
    4: (gs) => (window.globalPollution?.totalPollution || 0) > 30 || gs.sustainability >= 50,
    5: (gs) => gs.sustainability >= 70,
    6: (gs) => gs.wellbeing >= 75 && gs.health >= 70
  };

  /**
   * Check if a level's requirement is met
   * @param {number} level 
   * @param {object} gameState 
   * @returns {boolean}
   */
  static isRequirementMet(level, gameState) {
    if (level <= 1) return true;
    const condition = this.levelConditions[level];
    if (condition) {
      return condition(gameState);
    }
    return true;
  }

  /**
   * Get all features unlocked at a specific level
   * @param {number} level 
   * @returns {Array<string>}
   */
  static getFeaturesAtLevel(level) {
    return Object.entries(this.unlockLevels)
      .filter(([feature, unlockLevel]) => unlockLevel === level)
      .map(([feature]) => feature);
  }

  /**
   * Get all unlocked features up to a level
   * @param {number} level 
   * @returns {Array<string>}
   */
  static getAllUnlockedFeatures(level) {
    return Object.entries(this.unlockLevels)
      .filter(([feature, unlockLevel]) => unlockLevel <= level)
      .map(([feature]) => feature);
  }

  /**
   * What the player needs for the next level
   * @param {object} gameState
   * @returns {{ level: number, items: Array<{ emoji: string, label: string, current: number, target: number }>, hints: string[] } | null}
   */
  static getNextGoal(gameState) {
    const level = gameState?.level ?? 1;
    const next = level + 1;
    const goal = this.levelGoals[next];
    if (!goal) return null;
    return {
      level: next,
      items: goal.items.map(([key, emoji, label, target]) => ({
        emoji,
        label,
        target,
        current: Math.round(gameState[key] ?? 0)
      })),
      hints: goal.hints
    };
  }

  /**
   * Targets shown to the player (must match levelConditions)
   */
  static levelGoals = {
    2: {
      items: [['wellbeing', '😊', 'Wellbeing', 55]],
      hints: [
        'Build houses next to a road and keep them powered.',
        'Add a park near your homes.',
        'Avoid power shortages – homes without power make people unhappy.'
      ]
    },
    3: {
      items: [['sustainability', '♻️', 'Sustainability', 40]],
      hints: [
        'Build more solar panels and upgrade them.',
        'Keep all your power clean – the clean energy share counts.',
        'Parks help a little. Factories lower sustainability.'
      ]
    },
    4: {
      items: [['sustainability', '♻️', 'Sustainability', 50]],
      hints: [
        'Build a Recycling Center and recycle the waste your factories make.',
        'Sorting plants and water treatment raise sustainability too.'
      ]
    },
    5: {
      items: [['sustainability', '♻️', 'Sustainability', 70]],
      hints: [
        'Add wind turbines and upgrade your recycling buildings.',
        'Keep recycling active – it gives a big bonus.',
        'Turn leftover waste into energy instead of storing it.'
      ]
    },
    6: {
      items: [
        ['wellbeing', '😊', 'Wellbeing', 75],
        ['health', '❤️', 'Health', 70]
      ],
      hints: [
        'Hospitals and parks raise health; pollution and full waste storage lower it.',
        'Eco shops, parks and upgraded houses raise wellbeing.'
      ]
    }
  };

  /**
   * Get level information (title, description, features, tips)
   * @param {number} level
   * @returns {Object}
   */
  static getLevelInfo(level) {
    const levelInfo = {
      1: {
        title: 'Getting Started',
        description: 'Build homes, power them with the sun and start your first factory.',
        features: ['🏠 House', '☀️ Solar Panel', '👕 Textile Factory', '🌳 Park', '🛣️ Road', '🧱 Buy raw materials'],
        tips: [
          'Every building needs a road within 3 tiles',
          'Solar panels power the whole city',
          'Factories need workers from nearby houses'
        ]
      },
      2: {
        title: 'Growing City',
        description: 'Wellbeing reached 55! Your citizens want shops, schools and hospitals.',
        features: ['🏪 Eco Shop', '🏫 School', '🏥 Hospital', '🏠 House upgrades', '🛒 Auto-buy materials'],
        tips: [
          'Schools raise education, hospitals raise health',
          'Eco shops make citizens happier',
          'Build more solar panels to raise sustainability'
        ]
      },
      3: {
        title: 'Recycling',
        description: 'Sustainability reached 40! Factories now produce waste – recycle it.',
        features: ['♻️ Recycling Center', '🧲 Sorting Plant', '🚰 Water Treatment', '📢 Awareness Center', '🏛️ City policies', '📈 Statistics'],
        tips: [
          'Full waste storage slows and then stops factories',
          'Recycled materials are cheaper than new ones',
          'Recycling raises sustainability'
        ]
      },
      4: {
        title: 'Clean Energy',
        description: 'Sustainability reached 50! Pollution is now tracked – keep it low.',
        features: ['🌬️ Wind Turbine', '🔥 Waste-to-Energy', '🏭 Pollution tracking', '⚡ Energy priority'],
        tips: [
          'Wind turbines make more power than solar panels',
          'Waste-to-Energy burns waste you cannot recycle',
          'Pollution lowers health'
        ]
      },
      5: {
        title: 'High Tech',
        description: 'Sustainability reached 70! Unlock advanced industry and farming.',
        features: ['💻 Tech Factory', '🌾 Farm', '🌊 Hydro Dam', '🏠 House level 3'],
        tips: [
          'Tech products sell for a high price',
          'Farms are good for health and sustainability',
          'Hydro dams make lots of clean power'
        ]
      },
      6: {
        title: 'Net Zero City',
        description: 'Wellbeing 75 and health 70 – you built a truly livable circular city!',
        features: ['🏗️ Steel Mill', '🚗 Car Factory'],
        tips: [
          'Keep every score high',
          'Recycle everything your heavy industry produces',
          'Try a scenario from the main menu'
        ]
      }
    };

    return levelInfo[level] || {
      title: `Level ${level}`,
      description: 'You have reached a new level!',
      features: [],
      tips: []
    };
  }
}

// Global instance
window.levelUnlocks = LevelUnlocks;
