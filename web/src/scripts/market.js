/**
 * Market System - sells finished products and buys raw materials.
 *
 * Price logic: a product is worth its raw materials plus the value the
 * factory adds (roughly 3–8x the material cost). Products sold through a
 * staffed Eco Shop earn 20% more, up to the shops' combined sales capacity.
 */

/** Eco Shop premium over the market price */
export const ECO_SHOP_PREMIUM = 1.2;

/** Products kept in stock (not auto-sold) while a factory needs them as input */
const INTERMEDIATE_RESERVE = 8;

/** Raw-material stock auto-buy tries to keep for every factory that uses it */
const AUTO_BUY_TARGET = 20;
/** Max units of one material auto-buy purchases per tick */
const AUTO_BUY_PER_TICK = 4;

export class Market {
  constructor() {
    /** Base market prices of products */
    this.baseProductPrices = {
      'clothing': 160,
      'sports-gear': 260,
      'smartphone': 320,
      'laptop': 600,
      'steel-beam': 200,
      'steel-structure': 330,
      'electric-bike': 900,
      'electric-car': 1800,
      'fertilizer': 60,
      'compost': 40
    };

    /** Base prices of raw materials */
    this.baseRawMaterialPrices = {
      'raw-fabric': 10,
      'raw-plastic': 8,
      'raw-metal': 12,
      'raw-electronics': 15,
      'raw-glass': 6
    };

    /** Current (fluctuating) prices */
    this.productPrices = { ...this.baseProductPrices };
    this.rawMaterialPrices = { ...this.baseRawMaterialPrices };

    /** Auto-sell is always on */
    this.autoSellEnabled = true;
    /** Auto-buy unlocks at Level 2 */
    this.autoBuyEnabled = false;
    /** Products auto-sold per product type per tick */
    this.autoSellRate = 2;
    /** Auto-buy stops below this balance */
    this.autoBuyMinMoney = 2000;
    /** ±10% price movement */
    this.priceVolatility = 0.1;
    this.lastPriceUpdate = 0;
    this.priceUpdateInterval = 20;
  }

  /** Eco Shop price of a product */
  get ecoShopPrices() {
    const prices = {};
    for (const [product, price] of Object.entries(this.productPrices)) {
      prices[product] = Math.round(price * ECO_SHOP_PREMIUM);
    }
    return prices;
  }

  /**
   * Initialize market based on player level
   * @param {number} level
   */
  initialize(level) {
    this.autoSellEnabled = true;
    this.autoBuyEnabled = level >= 2;
  }

  /**
   * Let prices move around their base value
   * @param {number} currentTick
   */
  updatePrices(currentTick) {
    if (currentTick - this.lastPriceUpdate < this.priceUpdateInterval) return;
    this.lastPriceUpdate = currentTick;

    const swing = () => 1 + (Math.random() - 0.5) * 2 * this.priceVolatility;
    for (const [product, base] of Object.entries(this.baseProductPrices)) {
      this.productPrices[product] = Math.round(base * swing());
    }
    for (const [material, base] of Object.entries(this.baseRawMaterialPrices)) {
      this.rawMaterialPrices[material] = Math.max(1, Math.round(base * swing()));
    }
  }

  /**
   * Inputs that the city's factories need, with how many factories use each
   * @returns {Map<string, number>}
   */
  #factoryInputs() {
    const inputs = new Map();
    window.game?.city?.forEachBuilding((building) => {
      if (!Array.isArray(building.recipes)) return;
      const seen = new Set();
      for (const recipe of building.recipes) {
        if (building.canProduce && !building.canProduce(recipe)) continue;
        for (const resource of Object.keys(recipe.inputs)) seen.add(resource);
      }
      for (const resource of seen) inputs.set(resource, (inputs.get(resource) || 0) + 1);
    });
    return inputs;
  }

  /** Products all staffed Eco Shops can sell at the premium price this tick */
  #shopCapacity() {
    let capacity = 0;
    window.game?.city?.forEachBuilding((building) => {
      if (building.type === 'commercial' && typeof building.premiumSalesPerTick === 'number') {
        capacity += building.premiumSalesPerTick;
      }
    });
    return capacity;
  }

  /**
   * Auto-sell products from inventory
   * @param {ResourceManager} resourceManager
   * @param {GameState} gameState
   * @returns {number} Total money earned
   */
  autoSellProducts(resourceManager, gameState) {
    if (!this.autoSellEnabled || !resourceManager || !gameState) return 0;

    const salesPolicy = window.cityPolicies?.salesPolicy || 'auto';
    if (salesPolicy === 'store') return 0;

    const inputs = this.#factoryInputs();
    let shopCapacity = this.#shopCapacity();
    let totalEarned = 0;

    // Most valuable products first, so the shop premium goes where it matters
    const products = Object.keys(this.productPrices)
      .sort((a, b) => this.productPrices[b] - this.productPrices[a]);

    for (const product of products) {
      const stock = resourceManager.getResource(product);
      // Keep intermediate goods (e.g. steel for the car factory) for production
      const reserve = inputs.has(product) ? INTERMEDIATE_RESERVE : 0;
      // "Smart" sells only the part of the stock above 10 units
      const keep = salesPolicy === 'smart' ? Math.max(reserve, 10) : reserve;
      const toSell = Math.min(this.autoSellRate, stock - keep);
      if (!(toSell > 0)) continue;

      const premiumUnits = Math.min(toSell, shopCapacity);
      shopCapacity -= premiumUnits;
      const earnings = premiumUnits * this.productPrices[product] * ECO_SHOP_PREMIUM +
        (toSell - premiumUnits) * this.productPrices[product];

      resourceManager.removeResource(product, toSell);
      gameState.addMoney(earnings, 'sales');
      totalEarned += earnings;
    }
    return totalEarned;
  }

  /**
   * Price of a product
   * @param {string} product
   * @param {boolean} useEcoShop
   */
  getProductPrice(product, useEcoShop = false) {
    const price = this.productPrices[product] || 0;
    return useEcoShop ? Math.round(price * ECO_SHOP_PREMIUM) : price;
  }

  /**
   * Buys the raw materials the city's factories need
   * @param {ResourceManager} resourceManager
   * @param {GameState} gameState
   * @returns {number} Total money spent
   */
  autoBuyMaterials(resourceManager, gameState) {
    if (!this.autoBuyEnabled || !resourceManager || !gameState) return 0;
    if (gameState.money < this.autoBuyMinMoney) return 0;

    let totalSpent = 0;
    for (const [material, users] of this.#factoryInputs()) {
      const price = this.rawMaterialPrices[material];
      if (!price) continue; // not a raw material
      const target = AUTO_BUY_TARGET * users;
      const missing = target - resourceManager.getResource(material);
      const amount = Math.min(AUTO_BUY_PER_TICK * users, Math.ceil(missing));
      if (amount <= 0) continue;
      const cost = amount * price;
      if (gameState.money - cost < this.autoBuyMinMoney) continue;
      if (gameState.spendMoney(cost, 'purchases')) {
        resourceManager.addResource(material, amount);
        totalSpent += cost;
      }
    }
    return totalSpent;
  }

  /**
   * Manual sell (market price)
   * @returns {number} Money earned
   */
  sellProduct(product, amount, resourceManager, gameState) {
    if (!resourceManager || !gameState) return 0;
    const toSell = Math.min(amount, resourceManager.getResource(product));
    if (toSell <= 0) return 0;
    const earnings = toSell * (this.productPrices[product] || 0);
    resourceManager.removeResource(product, toSell);
    gameState.addMoney(earnings, 'sales');
    return earnings;
  }

  /**
   * Manual buy of a raw material
   * @returns {boolean} Success
   */
  buyMaterial(material, amount, resourceManager, gameState) {
    if (!resourceManager || !gameState) return false;
    const cost = amount * (this.rawMaterialPrices[material] || 0);
    if (!gameState.spendMoney(cost, 'purchases')) return false;
    resourceManager.addResource(material, amount);
    return true;
  }

  /**
   * Current price of a raw material
   * @param {string} material
   */
  getMaterialPrice(material) {
    return this.rawMaterialPrices[material] || 0;
  }
}

// Global instance
window.market = new Market();
