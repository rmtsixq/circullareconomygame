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
 * @property {string} unlock Feature key in LevelUnlocks
 * @property {number} energy Energy used per tick (negative = produces)
 * @property {string} short One-line summary
 * @property {string} description What it does and what it needs
 */

/** @type {Object<string, BuildingInfo>} */
export const BUILDINGS = {
  // ── City ────────────────────────────────────────────
  'road': {
    name: 'Road', emoji: '🛣️', category: 'city', cost: 100, unlock: 'road', energy: 0,
    short: 'Connects buildings',
    description: 'Every building needs a road within 3 tiles to work. Drag across the map to draw a whole line.'
  },
  'residential': {
    name: 'House', emoji: '🏠', category: 'city', cost: 2000, unlock: 'residential-level-1', energy: 5,
    short: 'Homes for 3 citizens',
    description: 'Citizens move in once it has road access and power. They work in nearby factories and shops.'
  },
  'park': {
    name: 'Park', emoji: '🌳', category: 'city', cost: 10000, unlock: 'park', energy: 0,
    short: '+Wellbeing',
    description: 'Green space that raises wellbeing and health. Needs no energy.'
  },
  'commercial': {
    name: 'Eco Shop', emoji: '🏪', category: 'city', cost: 10000, unlock: 'commercial-zone', energy: 3,
    short: 'Products sell for more',
    description: 'While you own a shop, products sell for 15–20% more. Also provides jobs.'
  },
  'school': {
    name: 'School', emoji: '🏫', category: 'city', cost: 25000, unlock: 'school', energy: 3,
    short: '+Education',
    description: 'Raises the education score of the city.'
  },
  'hospital': {
    name: 'Hospital', emoji: '🏥', category: 'city', cost: 60000, unlock: 'hospital', energy: 8,
    short: '+Health',
    description: 'Raises the health score of the city.'
  },
  'awareness-center': {
    name: 'Awareness Center', emoji: '📢', category: 'city', cost: 40000, unlock: 'awareness-center', energy: 4,
    short: '+Sustainability',
    description: 'Teaches citizens to reduce and sort their waste.'
  },

  // ── Energy ──────────────────────────────────────────
  'solar-panel': {
    name: 'Solar Panel', emoji: '☀️', category: 'energy', cost: 15000, unlock: 'solar-panel', energy: -8,
    short: '+8 energy',
    description: 'Clean power: 8 energy per tick (13 and 20 after upgrades). Needs road access.'
  },
  'wind-turbine': {
    name: 'Wind Turbine', emoji: '🌬️', category: 'energy', cost: 20000, unlock: 'wind-turbine', energy: -12,
    short: '+12 energy',
    description: 'Clean power: 12 energy per tick (18 and 28 after upgrades). Needs road access.'
  },
  'hydro-plant': {
    name: 'Hydro Dam', emoji: '🌊', category: 'energy', cost: 30000, unlock: 'hydro-plant', energy: -15,
    short: '+15 energy',
    description: 'Clean power: 15 energy per tick (22 and 30 after upgrades). Needs road access.'
  },
  'waste-to-energy': {
    name: 'Waste-to-Energy', emoji: '🔥', category: 'energy', cost: 150000, unlock: 'waste-to-energy', energy: 5,
    short: 'Burns waste for power',
    description: 'Burns stored waste to produce energy. Expensive, but clears waste fast.'
  },

  // ── Industry ────────────────────────────────────────
  'textile-factory': {
    name: 'Textile Factory', emoji: '👕', category: 'industry', cost: 5000, unlock: 'textile-factory', energy: 5,
    short: 'Fabric → clothes',
    description: 'Turns raw fabric into clothing, which sells automatically. Needs workers from nearby houses.'
  },
  'technology-factory': {
    name: 'Tech Factory', emoji: '💻', category: 'industry', cost: 8000, unlock: 'technology-factory', energy: 8,
    short: 'Electronics → phones',
    description: 'Turns electronics and metal into phones and laptops. Needs workers.'
  },
  'steel-factory': {
    name: 'Steel Mill', emoji: '🏗️', category: 'industry', cost: 10000, unlock: 'steel-factory', energy: 10,
    short: 'Metal → steel',
    description: 'Turns metal into steel beams and structures. Needs workers.'
  },
  'automotive-factory': {
    name: 'Car Factory', emoji: '🚗', category: 'industry', cost: 15000, unlock: 'automotive-factory', energy: 12,
    short: 'Builds e-bikes & cars',
    description: 'Builds electric bikes and cars from metal, glass and electronics. Needs workers.'
  },
  'farming': {
    name: 'Farm', emoji: '🌾', category: 'industry', cost: 8000, unlock: 'farming-area', energy: 2,
    short: 'Fertilizer & compost',
    description: 'Produces fertilizer and compost that sell automatically.'
  },

  // ── Recycling & water ──────────────────────────────
  'recycling-center': {
    name: 'Recycling Center', emoji: '♻️', category: 'waste', cost: 12000, unlock: 'recycling-center', energy: 8,
    short: 'Waste → materials',
    description: 'Collects waste from factories and turns it into recycled materials.'
  },
  'mrf': {
    name: 'Sorting Plant', emoji: '🧲', category: 'waste', cost: 35000, unlock: 'mrf', energy: 6,
    short: 'Sorts mixed waste',
    description: 'Material Recovery Facility: sorts stored waste into recyclables and compost.'
  },
  'water-treatment': {
    name: 'Water Treatment', emoji: '🚰', category: 'waste', cost: 45000, unlock: 'water-treatment', energy: 7,
    short: 'Wastewater → water',
    description: 'Cleans wastewater so homes and factories keep getting fresh water.'
  }
};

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

window.buildCatalog = { BUILDINGS, BUILD_CATEGORIES, TOOLS, getBuildingInfo, getBuildingName, getBuildCost, getUnlockLevel, isBuildingUnlocked, formatMoney };
