/**
 * Build catalog - single source of truth for everything the player can build.
 * Used by the build menu, placement checks, costs, refunds and the tutorial.
 */

export const BUILD_CATEGORIES = [
  { id: 'city', name: 'City', icon: 'house' },
  { id: 'energy', name: 'Energy', icon: 'bolt' },
  { id: 'industry', name: 'Industry', icon: 'factory' },
  { id: 'waste', name: 'Recycling', icon: 'recycle' }
];

/**
 * @typedef {Object} BuildingInfo
 * @property {string} name Display name
 * @property {string} emoji Icon
 * @property {string} category Category id
 * @property {number} cost Construction cost
 * @property {number} upkeep Running cost per tick
 * @property {string} unlock Feature key in LevelUnlocks
 * @property {number} energy Energy used per tick (negative = produces)
 * @property {string} short One-line summary
 * @property {string} description What it does and what it needs
 */

/** @type {Object<string, BuildingInfo>} */
export const BUILDINGS = {
  // ── City ────────────────────────────────────────────
  'road': {
    name: 'Road', emoji: '🛣️', category: 'city', cost: 100, upkeep: 0, unlock: 'road', energy: 0,
    short: 'Connects buildings',
    description: 'Every building needs a road within 3 tiles to work. Drag across the map to draw a whole line.'
  },
  'residential': {
    name: 'House', emoji: '🏠', category: 'city', cost: 2000, upkeep: 0, unlock: 'residential-level-1', energy: 5,
    short: 'Homes for 4–8 citizens',
    description: 'Citizens move in once it has road access and power. Every resident pays tax, and residents with a job pay much more – so build workplaces nearby.'
  },
  'park': {
    name: 'Park', emoji: '🌳', category: 'city', cost: 6000, upkeep: 4, unlock: 'park', energy: 0,
    short: '+Wellbeing +Health',
    description: 'Green space that raises wellbeing and health. Each extra park helps a little less.'
  },
  'commercial': {
    name: 'Eco Shop', emoji: '🏪', category: 'city', cost: 9000, upkeep: 6, unlock: 'commercial-zone', energy: 3,
    short: 'Sells products +20%',
    description: 'A staffed shop sells some of your products directly to citizens for 20% more than the market pays. Bigger shops sell more. Also creates jobs.'
  },
  'school': {
    name: 'School', emoji: '🏫', category: 'city', cost: 20000, upkeep: 15, unlock: 'school', energy: 3,
    short: '+Education',
    description: 'Raises education. Needs teachers (workers) from nearby houses to reach full effect.'
  },
  'hospital': {
    name: 'Hospital', emoji: '🏥', category: 'city', cost: 35000, upkeep: 25, unlock: 'hospital', energy: 8,
    short: '+Health',
    description: 'Raises health. Needs staff (workers) from nearby houses to reach full effect.'
  },
  'awareness-center': {
    name: 'Awareness Center', emoji: '📢', category: 'city', cost: 25000, upkeep: 12, unlock: 'awareness-center', energy: 4,
    short: '+Sustainability +Education',
    description: 'Teaches citizens to reduce and sort waste: homes make 25% less trash and recycling becomes 10% more efficient.'
  },

  // ── Energy ──────────────────────────────────────────
  'solar-panel': {
    name: 'Solar Panel', emoji: '☀️', category: 'energy', cost: 12000, upkeep: 3, unlock: 'solar-panel', energy: -8,
    short: '+8 energy',
    description: 'Clean power: 8 energy per tick (13 and 20 after upgrades). Needs road access.'
  },
  'wind-turbine': {
    name: 'Wind Turbine', emoji: '🌬️', category: 'energy', cost: 18000, upkeep: 4, unlock: 'wind-turbine', energy: -14,
    short: '+14 energy',
    description: 'Clean power: 14 energy per tick (21 and 30 after upgrades). Needs road access.'
  },
  'hydro-plant': {
    name: 'Hydro Dam', emoji: '🌊', category: 'energy', cost: 40000, upkeep: 8, unlock: 'hydro-plant', energy: -30,
    short: '+30 energy',
    description: 'Lots of clean power on one tile: 30 energy per tick (42 and 55 after upgrades). Needs road access.'
  },
  'waste-to-energy': {
    name: 'Waste-to-Energy', emoji: '🔥', category: 'energy', cost: 60000, upkeep: 20, unlock: 'waste-to-energy', energy: 5,
    short: 'Burns waste for power',
    description: 'Burns stored waste that you cannot recycle into energy. Clears waste fast, but recycling is better for sustainability.'
  },

  // ── Industry ────────────────────────────────────────
  'textile-factory': {
    name: 'Textile Factory', emoji: '👕', category: 'industry', cost: 5000, upkeep: 5, unlock: 'textile-factory', energy: 5,
    short: 'Fabric → clothes',
    description: 'Turns fabric into clothing (and sports gear after an upgrade). Needs 4 workers. Uses recycled fabric when you have it.'
  },
  'technology-factory': {
    name: 'Tech Factory', emoji: '💻', category: 'industry', cost: 14000, upkeep: 10, unlock: 'technology-factory', energy: 8,
    short: 'Electronics → phones',
    description: 'Turns electronics and metal into phones and laptops. Needs 6 workers. Uses recycled electronics when you have them.'
  },
  'steel-factory': {
    name: 'Steel Mill', emoji: '🏗️', category: 'industry', cost: 18000, upkeep: 12, unlock: 'steel-factory', energy: 10,
    short: 'Metal → steel',
    description: 'Turns metal into steel beams and structures. Needs 8 workers. Uses recycled metal when you have it.'
  },
  'automotive-factory': {
    name: 'Car Factory', emoji: '🚗', category: 'industry', cost: 30000, upkeep: 18, unlock: 'automotive-factory', energy: 12,
    short: 'Steel → e-bikes & cars',
    description: 'Builds electric bikes and cars from steel, plastic, glass and electronics. Needs 10 workers and a Steel Mill.'
  },
  'farming': {
    name: 'Farm', emoji: '🌾', category: 'industry', cost: 7000, upkeep: 3, unlock: 'farming-area', energy: 2,
    short: 'Organic waste → fertilizer',
    description: 'Turns the organic waste your homes throw away into fertilizer and compost. Works slowly without organic waste.'
  },

  // ── Recycling & water ──────────────────────────────
  'recycling-center': {
    name: 'Recycling Center', emoji: '♻️', category: 'waste', cost: 12000, upkeep: 8, unlock: 'recycling-center', energy: 8,
    short: 'Waste → materials',
    description: 'Collects the waste piling up at factories, shops and homes and turns it into recycled materials your factories can use again.'
  },
  'mrf': {
    name: 'Sorting Plant', emoji: '🧲', category: 'waste', cost: 30000, upkeep: 15, unlock: 'mrf', energy: 6,
    short: 'Sorts stored waste',
    description: 'Material Recovery Facility: sorts stored waste into recycled materials and turns organic waste into compost.'
  },
  'water-treatment': {
    name: 'Water Treatment', emoji: '🚰', category: 'waste', cost: 30000, upkeep: 15, unlock: 'water-treatment', energy: 7,
    short: 'Wastewater → water',
    description: 'Your river only supplies a little fresh water. This plant cleans wastewater so a growing city does not run dry.'
  }
};

/**
 * Running cost per tick of a building type
 * @param {string} type
 */
export function getUpkeep(type) {
  return BUILDINGS[type]?.upkeep ?? 0;
}

/** Tools that are not buildings */
export const TOOLS = {
  'select': { name: 'Inspect', icon: 'pointer', description: 'Tap a building to see its details.' },
  'bulldoze': { name: 'Demolish', icon: 'trash', description: 'Tap a building to remove it (50% refund).' }
};

/**
 * @param {string} type
 * @returns {BuildingInfo | null}
 */
export function getBuildingInfo(type) {
  return BUILDINGS[type] ?? null;
}

/**
 * Display name for any building type (falls back to a prettified id)
 * @param {string} type
 */
export function getBuildingName(type) {
  if (BUILDINGS[type]) return BUILDINGS[type].name;
  if (TOOLS[type]) return TOOLS[type].name;
  return String(type ?? '')
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * @param {string} type
 * @returns {number}
 */
export function getBuildCost(type) {
  return BUILDINGS[type]?.cost ?? 0;
}

/**
 * Level at which a building type becomes available
 * @param {string} type
 */
export function getUnlockLevel(type) {
  const info = BUILDINGS[type];
  if (!info || !window.levelUnlocks) return 1;
  return window.levelUnlocks.getUnlockLevel(info.unlock);
}

/**
 * @param {string} type
 * @param {number} level Player level
 */
export function isBuildingUnlocked(type, level = window.gameState?.level ?? 1) {
  const info = BUILDINGS[type];
  if (!info) return false;
  if (!window.levelUnlocks) return true;
  return window.levelUnlocks.isUnlocked(info.unlock, level);
}

/**
 * Formats money like "12.5k" / "1.2M" for compact UI
 * @param {number} value
 */
export function formatMoney(value) {
  const v = Math.round(value || 0);
  const abs = Math.abs(v);
  if (abs >= 1e6) return `${(v / 1e6).toFixed(abs >= 1e7 ? 0 : 1)}M`;
  if (abs >= 1e4) return `${(v / 1e3).toFixed(abs >= 1e5 ? 0 : 1)}k`;
  return v.toLocaleString('en-US');
}

window.buildCatalog = { BUILDINGS, getUpkeep, BUILD_CATEGORIES, TOOLS, getBuildingInfo, getBuildingName, getBuildCost, getUnlockLevel, isBuildingUnlocked, formatMoney };
