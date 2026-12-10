import {
  BUILDINGS,
  BUILD_CATEGORIES,
  TOOLS,
  getBuildingInfo,
  getBuildingName,
  getBuildCost,
  getUnlockLevel,
  isBuildingUnlocked,
  formatMoney
} from './buildCatalog.js';
import { icon, stripEmoji } from './icons.js';
import { ScoringSystem } from './scoringSystem.js';

export class GameUI {
  /**
   * Currently selected tool
   * @type {string}
   */
  activeToolId = 'select';
  /**
   * True if the game is currently paused
   * @type {boolean}
   */
  isPaused = false;

  get gameWindow() {
    return document.getElementById('render-target');
  }

  /**
   * Updates resource display
   * @param {ResourceManager} resourceManager 
   */
  updateResources(resourceManager) {
    if (!resourceManager) return;

    // Resource name mappings
    const resourceNames = {
      // Raw Materials
      'raw-fabric': 'Raw Fabric',
      'raw-plastic': 'Raw Plastic',
      'raw-metal': 'Raw Metal',
      'raw-electronics': 'Electronics',
      'raw-glass': 'Raw Glass',
      'water': 'Clean Water',

      // Products
      'clothing': 'Clothing',
      'sports-gear': 'Sports Gear',
      'smartphone': 'Smartphone',
      'laptop': 'Laptop',
      'steel-beam': 'Steel Beam',
      'steel-structure': 'Steel Structure',
      'electric-car': 'Electric Car',
      'electric-bike': 'Electric Bike',
      'fertilizer': 'Fertilizer',
      'compost': 'Compost',

      // Waste
      'textile-waste': 'Textile Waste',
      'e-waste': 'E-Waste',
      'scrap-metal': 'Scrap Metal',
      'plastic-waste': 'Plastic Waste',
      'organic-waste': 'Organic Waste',
      'wastewater': 'Wastewater',

      // Recycled
      'recycled-fabric': 'Recycled Fabric',
      'recycled-metal': 'Recycled Metal',
      'recycled-plastic': 'Recycled Plastic',
      'recycled-electronics': 'Recycled Electronics'
    };

    // Update raw materials
    const rawMaterialsList = document.getElementById('raw-materials-list');
    if (rawMaterialsList) {
      rawMaterialsList.innerHTML = '';
      const rawMaterials = ['raw-fabric', 'raw-plastic', 'raw-metal', 'raw-electronics', 'raw-glass', 'water'];
      rawMaterials.forEach(type => {
        const amount = resourceManager.getResource(type);
        if (amount > 0 || type.startsWith('raw-')) {
          const item = document.createElement('div');
          item.className = 'resource-item';
          item.innerHTML = `
            <span class="resource-item-name">${resourceNames[type] || type}</span>
            <span class="resource-item-amount">${amount}</span>
          `;
          rawMaterialsList.appendChild(item);
        }
      });
    }

    // Update products
    const productsList = document.getElementById('products-list');
    if (productsList) {
      productsList.innerHTML = '';
      const products = ['clothing', 'sports-gear', 'smartphone', 'laptop', 'steel-beam', 'steel-structure', 'electric-car', 'electric-bike', 'fertilizer', 'compost'];
      products.forEach(type => {
        const amount = resourceManager.getResource(type);
        if (amount > 0) {
          const item = document.createElement('div');
          item.className = 'resource-item';
          item.innerHTML = `
            <span class="resource-item-name">${resourceNames[type] || type}</span>
            <span class="resource-item-amount">${amount}</span>
          `;
          productsList.appendChild(item);
        }
      });
      if (productsList.children.length === 0) {
        productsList.innerHTML = '<div style="padding: 8px; color: #888; font-size: 0.9em;">No products yet</div>';
      }
    }

    // Update waste
    const wasteList = document.getElementById('waste-list');
    if (wasteList) {
      wasteList.innerHTML = '';
      const wastes = ['textile-waste', 'e-waste', 'scrap-metal', 'plastic-waste', 'organic-waste', 'wastewater'];
      wastes.forEach(type => {
        const amount = resourceManager.getResource(type);
        const limit = resourceManager.limits[type] || 0;
        const percentage = limit > 0 ? (amount / limit) * 100 : 0;
        const color = percentage > 80 ? '#ff6666' : percentage > 50 ? '#ffaa66' : '#ffffff';

        const item = document.createElement('div');
        item.className = 'resource-item';
        item.innerHTML = `
          <span class="resource-item-name">${resourceNames[type] || type}</span>
          <span class="resource-item-amount" style="color: ${color}">${amount}${limit > 0 ? `/${limit}` : ''}</span>
        `;
        wasteList.appendChild(item);
      });
    }

    // Update recycled
    const recycledList = document.getElementById('recycled-list');
    if (recycledList) {
      recycledList.innerHTML = '';
      const recycled = ['recycled-fabric', 'recycled-metal', 'recycled-plastic', 'recycled-electronics'];
      recycled.forEach(type => {
        const amount = resourceManager.getResource(type);
        if (amount > 0) {
          const item = document.createElement('div');
          item.className = 'resource-item';
          item.innerHTML = `
            <span class="resource-item-name">${resourceNames[type] || type}</span>
            <span class="resource-item-amount">${amount}</span>
          `;
          recycledList.appendChild(item);
        }
      });
      if (recycledList.children.length === 0) {
        recycledList.innerHTML = '<div style="padding: 8px; color: #888; font-size: 0.9em;">No recycling yet</div>';
      }
    }
  }

  /**
   * Open trade panel (harita üzerinde floating)
   */
  openTradePanel() {
    this.closeAllPanels();
    const panel = this.getOrCreatePanel('trade-panel', 'Trade & Market');
    panel.style.width = '420px';
    const content = panel.querySelector('.panel-content') || document.createElement('div');
    content.className = 'panel-content';
    content.innerHTML = `
      <div style="padding: 8px; max-height: 600px; overflow-y: auto;">
        <div class="resource-section-title" style="display: flex; align-items: center; gap: 8px;">
          <svg class="info-svg" style="margin: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3"/></svg>
          Resource Trade
        </div>
        <div style="padding: 6px 8px; color: #888; font-size: 0.85em; margin-bottom: 10px; background: rgba(255,255,255,0.04); border-radius: 4px; border-left: 2px solid #FF9800;">
          Exchange rate includes a 20% conversion fee.
        </div>
        <div style="padding: 8px;">
          <div class="resource-section-title">Give</div>
          <select id="trade-resource-from" class="trade-select" style="width: 100%; padding: 8px; margin-bottom: 6px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px; font-size: 0.95em;" onchange="window.ui.updateTradePreview()">
            <option value="">Select resource...</option>
          </select>
          <input type="number" id="trade-amount-from" placeholder="Amount" min="1"
            style="width: 100%; padding: 8px; margin-bottom: 6px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px; font-size: 0.95em;"
            oninput="window.ui.updateTradePreview()">
          <div style="text-align: center; margin: 8px 0; font-size: 1.2em; color: #888;">&#8644;</div>
          <div class="resource-section-title">Receive</div>
          <select id="trade-resource-to" class="trade-select" style="width: 100%; padding: 8px; margin-bottom: 6px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px; font-size: 0.95em;" onchange="window.ui.updateTradePreview()">
            <option value="">Select resource...</option>
          </select>
          <div id="trade-preview" style="padding: 10px; margin: 8px 0; background: rgba(76,175,80,0.1); border: 1px solid rgba(76,175,80,0.3); border-radius: 6px; display: none;">
            <div style="font-size: 0.85em; color: #aaa;">You will receive:</div>
            <div id="trade-preview-amount" style="font-size: 1.3em; font-weight: bold; color: #4CAF50; margin-top: 4px;">0</div>
            <div id="trade-preview-rate" style="font-size: 0.8em; color: #888; margin-top: 2px;"></div>
          </div>
          <button class="action-button" onclick="window.ui.executeTrade()" style="width: 100%; margin-top: 8px; font-size: 1em;">
            Execute Trade
          </button>
        </div>
        
        <div class="resource-section-title" style="margin-top: 16px; display: flex; align-items: center; gap: 8px;">
          <svg class="info-svg" style="margin: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
          External Market
        </div>
        <div style="padding: 8px; color: #888; font-size: 0.9em; margin-bottom: 12px;">
          Trade with the outside world
        </div>
        <div style="padding: 8px;">
          <div class="resource-section-title">Sell</div>
          <div id="market-sell-list" class="resource-list" style="max-height: 150px; overflow-y: auto;"></div>
          <div class="resource-section-title" style="margin-top: 12px;">Buy</div>
          <div id="market-buy-list" class="resource-list" style="max-height: 150px; overflow-y: auto;"></div>
        </div>
      </div>
    `;
    if (!panel.querySelector('.panel-content')) {
      panel.appendChild(content);
    } else {
      panel.replaceChild(content, panel.querySelector('.panel-content'));
    }
    this.populateTradeSelects();
    this.updateMarketLists();
    panel.style.display = 'block';
  }

  /**
   * Sell resource to market using Market system prices
   */
  sellResource(resourceType, amount) {
    if (!window.resourceManager || !window.gameState || !window.market) return;

    const price = window.market.getProductPrice(resourceType);
    if (!price) return;

    const available = window.resourceManager.getResource(resourceType);
    const sellAmount = Math.min(amount, available);

    if (sellAmount > 0 && window.resourceManager.removeResource(resourceType, sellAmount)) {
      const totalPrice = sellAmount * price;
      window.gameState.addMoney(totalPrice);
      this.updateMarketLists();
      this.updateResources(window.resourceManager);
      this.updateGameState(window.gameState);
    }
  }

  /**
   * Buy resource from market - using Market system prices
   */
  buyResource(resourceType, amount) {
    if (!window.resourceManager || !window.gameState || !window.market) return;

    const price = window.market.getMaterialPrice(resourceType);
    if (!price) return;

    const totalCost = amount * price;

    if (window.gameState.spendMoney(totalCost)) {
      window.resourceManager.addResource(resourceType, amount);
      this.updateMarketLists();
      this.updateResources(window.resourceManager);
      this.updateGameState(window.gameState);
    } else {
      this.showNotification('Insufficient Funds', 'Not enough money to complete purchase.', 'warning');
    }
  }

  /**
   * Open market panel
   */
  openMarketPanel() {
    this.closeAllPanels();
    const panel = this.getOrCreatePanel('market-panel', `<div style="display:flex;align-items:center;gap:8px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="info-svg" style="margin:0;"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg> Market</div>`);
    panel.style.width = '450px';
    const content = panel.querySelector('.panel-content') || document.createElement('div');
    content.className = 'panel-content';

    const level = window.gameState?.level || 1;
    const autoBuyUnlocked = window.levelUnlocks && window.levelUnlocks.isUnlocked('auto-buy', level);

    content.innerHTML = `
      <div style="padding: 8px; max-height: 600px; overflow-y: auto;">
        <div style="padding: 8px; margin-bottom: 12px; background: #1e3a2e; border-radius: 4px; border: 1px solid #4CAF50;">
          <div style="color: #4CAF50; font-weight: bold; margin-bottom: 4px;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px; display: inline-block; margin-right: 4px; vertical-align: middle;"><path d="M20 6 9 17l-5-5"/></svg>
            Auto-Sell Active
          </div>
          <div style="color: #aaa; font-size: 0.9em;">Produced products are sold automatically. No manual sales are needed.</div>
        </div>
        
        ${autoBuyUnlocked ? `
          <div style="padding: 8px; margin-bottom: 12px; background: #1e3a2e; border-radius: 4px; border: 1px solid #4CAF50;">
            <div style="color: #4CAF50; font-weight: bold; margin-bottom: 4px;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px; display: inline-block; margin-right: 4px; vertical-align: middle;"><path d="M20 6 9 17l-5-5"/></svg>
              Auto-Buy Active
            </div>
            <div style="color: #aaa; font-size: 0.9em;">Missing raw materials are bought automatically.</div>
          </div>
        ` : `
          <div style="padding: 8px; margin-bottom: 12px; background: #2a2a2a; border-radius: 4px; border: 1px solid #555;">
            <div style="color: #888; font-weight: bold; margin-bottom: 4px;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px; display: inline-block; margin-right: 4px; vertical-align: middle;"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Auto-Buy (Level ${window.levelUnlocks?.getUnlockLevel('auto-buy') ?? 2})
            </div>
            <div style="color: #666; font-size: 0.9em;">Missing raw materials are bought automatically from Level ${window.levelUnlocks?.getUnlockLevel('auto-buy') ?? 2}.</div>
          </div>
        `}
        
        <div class="resource-section-title">Products (Auto-Sold)</div>
        <div id="market-sell-list" class="resource-list" style="max-height: 200px; overflow-y: auto;"></div>
        <div style="padding: 8px; color: #888; font-size: 0.85em; margin-top: 8px;">
          Products are sold automatically. Manual sales are disabled.
        </div>
        
        <div class="resource-section-title" style="margin-top: 12px; display: flex; align-items: center; gap: 8px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="info-svg" style="margin: 0;"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          Buy Raw Materials
        </div>
        <div id="market-buy-list" class="resource-list" style="max-height: 200px; overflow-y: auto;"></div>
      </div>
    `;
    if (!panel.querySelector('.panel-content')) {
      panel.appendChild(content);
    } else {
      panel.replaceChild(content, panel.querySelector('.panel-content'));
    }
    panel.style.display = 'block';

    // Update market lists
    this.updateMarketLists();
  }

  /**
   * Update market buy/sell lists
   */
  updateMarketLists() {
    if (!window.market || !window.resourceManager) return;

    // Update sell list (products)
    const sellList = document.getElementById('market-sell-list');
    if (sellList) {
      sellList.innerHTML = '';
      const products = ['clothing', 'sports-gear', 'smartphone', 'laptop', 'steel-beam', 'steel-structure', 'electric-bike', 'electric-car', 'fertilizer', 'compost'];
      const productNames = {
        'clothing': 'Clothing',
        'sports-gear': 'Sports Gear',
        'smartphone': 'Smartphone',
        'laptop': 'Laptop',
        'steel-beam': 'Steel Beam',
        'steel-structure': 'Steel Structure',
        'electric-bike': 'Electric Bike',
        'electric-car': 'Electric Car',
        'fertilizer': 'Fertilizer',
        'compost': 'Compost'
      };

      products.forEach(product => {
        const amount = window.resourceManager.getResource(product);
        if (amount > 0) {
          const price = window.market.getProductPrice(product);
          const item = document.createElement('div');
          item.className = 'resource-item';
          item.style.padding = '8px';
          item.style.marginBottom = '4px';
          item.style.backgroundColor = '#22294160';
          item.style.borderRadius = '4px';
          item.style.display = 'flex';
          item.style.justifyContent = 'space-between';
          item.style.alignItems = 'center';
          item.innerHTML = `
            <div>
              <div style="font-weight: bold;">${productNames[product] || product}</div>
              <div style="font-size: 0.85em; color: #888;">Amount: ${amount.toFixed(1)}</div>
            </div>
            <div style="text-align: right;">
              <div style="color: #4CAF50; font-weight: bold;">${price.toFixed(0)} credits/unit</div>
              <div style="color: #4CAF50; font-size: 0.85em; margin-top: 4px;">Auto-sold</div>
            </div>
          `;
          sellList.appendChild(item);
        }
      });

      if (sellList.children.length === 0) {
        sellList.innerHTML = '<div style="padding: 8px; color: #888; font-size: 0.9em;">No products to sell</div>';
      }
    }

    // Update buy list (raw materials)
    const buyList = document.getElementById('market-buy-list');
    if (buyList) {
      buyList.innerHTML = '';
      const materials = ['raw-fabric', 'raw-plastic', 'raw-metal', 'raw-electronics', 'raw-glass'];
      const materialNames = {
        'raw-fabric': 'Raw Fabric',
        'raw-plastic': 'Raw Plastic',
        'raw-metal': 'Raw Metal',
        'raw-electronics': 'Raw Electronics',
        'raw-glass': 'Raw Glass'
      };

      materials.forEach(material => {
        const price = window.market.getMaterialPrice(material);
        const item = document.createElement('div');
        item.className = 'resource-item';
        item.style.padding = '8px';
        item.style.marginBottom = '4px';
        item.style.backgroundColor = '#22294160';
        item.style.borderRadius = '4px';
        item.style.display = 'flex';
        item.style.justifyContent = 'space-between';
        item.style.alignItems = 'center';
        item.innerHTML = `
          <div>
            <div style="font-weight: bold;">${materialNames[material] || material}</div>
            <div style="font-size: 0.85em; color: #888;">Available: ${window.resourceManager.getResource(material).toFixed(1)}</div>
          </div>
          <div style="text-align: right;">
            <div style="color: #FF9800; font-weight: bold;">${price.toFixed(0)} credits/unit</div>
            <button class="action-button" onclick="ui.buyMaterial('${material}', 1)" style="padding: 4px 12px; font-size: 0.85em; margin-top: 4px;">
              Buy (1)
            </button>
          </div>
        `;
        buyList.appendChild(item);
      });
    }
  }

  /**
   * Sell product manually
   */
  sellProduct(product, amount) {
    if (!window.market || !window.resourceManager || !window.gameState) return;

    const earned = window.market.sellProduct(product, amount, window.resourceManager, window.gameState);
    if (earned > 0) {
      this.updateMarketLists();
      this.updateResources(window.resourceManager);
      this.updateGameState(window.gameState);
      this.showNotification('Sale', `${amount} ${product} sold: ${earned.toFixed(0)} credits`, 'success');
    }
  }

  /**
   * Buy material manually
   */
  buyMaterial(material, amount) {
    if (!window.market || !window.resourceManager || !window.gameState) return;

    const success = window.market.buyMaterial(material, amount, window.resourceManager, window.gameState);
    if (success) {
      this.updateMarketLists();
      this.updateResources(window.resourceManager);
      this.updateGameState(window.gameState);
      const price = window.market.getMaterialPrice(material);
      this.showNotification('Purchased', `${amount} ${material} purchased: ${(amount * price).toFixed(0)} credits`, 'success');
      // Refresh material shop if open
      if (document.getElementById('material-shop-panel')?.style.display === 'block') {
        this.openMaterialShop();
      }
    } else {
      this.showNotification('Error', 'Insufficient funds or invalid transaction', 'error');
    }
  }

  /**
   * Open settings panel (Global Policies)
   */
  openSettingsPanel() {
    this.closeAllPanels();
    const panel = this.getOrCreatePanel('settings-panel', 'City Policies');
    const content = panel.querySelector('.panel-content') || document.createElement('div');
    content.className = 'panel-content';

    const policies = window.cityPolicies || { recyclingPriority: 50, energyPolicy: 'balanced', productionEnvironmentBalance: 50, autoSave: true, autoSaveInterval: 30 };

    content.innerHTML = `
        <div style="padding: 8px; max-height: 600px; overflow-y: auto;">
          <div class="resource-section-title">Recycling Priority</div>
          <div style="padding: 8px;">
            <input type="range" id="recycling-priority" min="0" max="100" value="${policies.recyclingPriority || 50}" 
              style="width: 100%;" oninput="ui.updateRecyclingPriority(this.value)">
            <div style="display: flex; justify-content: space-between; margin-top: 4px; font-size: 0.85em; color: #aaa;">
              <span>Low</span>
              <span id="recycling-priority-value">${policies.recyclingPriority || 50}%</span>
              <span>High</span>
            </div>
          </div>
          
          <div class="resource-section-title" style="margin-top: 12px;">Energy Policy</div>
          <div style="padding: 8px;">
            <select id="energy-policy" style="width: 100%; padding: 4px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px;"
              onchange="ui.updateEnergyPolicy(this.value)">
              <option value="balanced" ${policies.energyPolicy === 'balanced' ? 'selected' : ''}>Balanced</option>
              <option value="efficiency" ${policies.energyPolicy === 'efficiency' ? 'selected' : ''}>Efficiency Focused (-10% consumption)</option>
              <option value="green" ${policies.energyPolicy === 'green' ? 'selected' : ''}>Green Priority (+10% consumption, +environment)</option>
            </select>
          </div>
          
          ${window.gameState && window.levelUnlocks && window.levelUnlocks.isUnlocked('hq-policy-panel', window.gameState.level) ? `
          <div class="resource-section-title" style="margin-top: 12px;">Production Priority Policy</div>
          <div style="padding: 8px;">
            <select id="production-mode" style="width: 100%; padding: 4px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px;"
              onchange="ui.updateProductionMode(this.value)">
              <option value="balanced" ${policies.productionMode === 'balanced' ? 'selected' : ''}>Balanced (Normal production, normal waste)</option>
              <option value="economy" ${policies.productionMode === 'economy' ? 'selected' : ''}>Economy Focused (+20% production, +25% waste, -10% Circular Score)</option>
              <option value="environment" ${policies.productionMode === 'environment' ? 'selected' : ''}>Environment Focused (-15% production, -30% waste, +10% Circular Score)</option>
            </select>
          </div>
          
          <div class="resource-section-title" style="margin-top: 12px;">Auto-Sell Policy</div>
          <div style="padding: 8px;">
            <select id="sales-policy" style="width: 100%; padding: 4px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px;"
              onchange="ui.updateSalesPolicy(this.value)">
              <option value="auto" ${policies.salesPolicy === 'auto' ? 'selected' : ''}>Auto-Sell (Premium if Eco Shop exists, otherwise market)</option>
              <option value="store" ${policies.salesPolicy === 'store' ? 'selected' : ''}>Store (Do not sell, manual control)</option>
              <option value="smart" ${policies.salesPolicy === 'smart' ? 'selected' : ''}>Smart Sell (Sell if stock 70%+, produce&sell if energy surplus)</option>
            </select>
          </div>
          
          <div class="resource-section-title" style="margin-top: 12px;">Tax & Trade Policy</div>
          <div style="padding: 8px;">
            <select id="tax-policy" style="width: 100%; padding: 4px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px;"
              onchange="ui.updateTaxPolicy(this.value)">
              <option value="low" ${policies.taxPolicy === 'low' ? 'selected' : ''}>Low (Normal money, +population growth)</option>
              <option value="medium" ${policies.taxPolicy === 'medium' ? 'selected' : ''}>Medium (Normal money, stable population)</option>
              <option value="high" ${policies.taxPolicy === 'high' ? 'selected' : ''}>High (Extra money, -population growth)</option>
            </select>
          </div>
          
          <div class="resource-section-title" style="margin-top: 12px;">Workforce Distribution</div>
          <div style="padding: 8px;">
            <div style="margin-bottom: 8px;">
              <label style="color: white; font-size: 0.9em;">Factories</label>
              <input type="range" id="workforce-factories" min="0" max="100" value="${policies.workforceDistribution?.factories || 60}" 
                style="width: 100%;" oninput="ui.updateWorkforceDistribution()">
              <span id="workforce-factories-value" style="color: #aaa; font-size: 0.85em;">${policies.workforceDistribution?.factories || 60}%</span>
            </div>
            <div style="margin-bottom: 8px;">
              <label style="color: white; font-size: 0.9em;">Recycling</label>
              <input type="range" id="workforce-recycling" min="0" max="100" value="${policies.workforceDistribution?.recycling || 20}" 
                style="width: 100%;" oninput="ui.updateWorkforceDistribution()">
              <span id="workforce-recycling-value" style="color: #aaa; font-size: 0.85em;">${policies.workforceDistribution?.recycling || 20}%</span>
            </div>
            <div style="margin-bottom: 8px;">
              <label style="color: white; font-size: 0.9em;">Commerce</label>
              <input type="range" id="workforce-commercial" min="0" max="100" value="${policies.workforceDistribution?.commercial || 20}" 
                style="width: 100%;" oninput="ui.updateWorkforceDistribution()">
              <span id="workforce-commercial-value" style="color: #aaa; font-size: 0.85em;">${policies.workforceDistribution?.commercial || 20}%</span>
            </div>
            <div style="margin-top: 8px; padding: 8px; background: rgba(255, 255, 255, 0.05); border-radius: 4px; font-size: 0.85em; color: #aaa;">
              <strong style="color: white;">Total:</strong> <span id="workforce-total">${(policies.workforceDistribution?.factories || 60) + (policies.workforceDistribution?.recycling || 20) + (policies.workforceDistribution?.commercial || 20)}%</span>
              <div style="margin-top: 4px; font-size: 0.8em; color: #ff9800;">Total must be 100%. Adjusting one slider automatically adjusts the others.</div>
            </div>
          </div>
          
          <div class="resource-section-title" style="margin-top: 12px;">Energy Trade Mode</div>
          <div style="padding: 8px;">
            <select id="energy-trade-mode" style="width: 100%; padding: 4px; background: #1e2331; color: white; border: 1px solid #333; border-radius: 4px;"
              onchange="ui.updateEnergyTradeMode(this.value)">
              <option value="none" ${policies.energyTradeMode === 'none' ? 'selected' : ''}>Do not sell (Energy surplus is unused)</option>
              <option value="sell" ${policies.energyTradeMode === 'sell' ? 'selected' : ''}>Sell (Sell excess energy at a low price)</option>
              <option value="store" ${policies.energyTradeMode === 'store' ? 'selected' : ''}>Store (Future feature)</option>
            </select>
          </div>
          ` : ''}
          
          <div class="resource-section-title" style="margin-top: 12px;">Production vs Environment Balance</div>
          <div style="padding: 8px;">
            <input type="range" id="production-balance" min="0" max="100" value="${policies.productionEnvironmentBalance || 50}" 
              style="width: 100%;" oninput="ui.updateProductionBalance(this.value)">
            <div style="display: flex; justify-content: space-between; margin-top: 4px; font-size: 0.85em; color: #aaa;">
              <span>Production</span>
              <span id="production-balance-value">${policies.productionEnvironmentBalance || 50}%</span>
              <span>Environment</span>
            </div>
          </div>
          
          <div class="resource-section-title" style="margin-top: 12px;">Energy Crisis Mode</div>
          <div style="padding: 8px; font-size: 0.9em; color: #aaa;">
            Priority order when energy is low:
            <ol style="margin: 8px 0; padding-left: 20px; color: white;">
              <li>Recycling</li>
              <li>Factories</li>
              <li>Residences</li>
              <li>Commercial</li>
            </ol>
          </div>
          
          <div class="resource-section-title" style="margin-top: 12px;">Game Settings</div>
          <div style="margin: 8px 0;">
            <label style="color: white; display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="auto-save" ${policies.autoSave ? 'checked' : ''} onchange="ui.updateAutoSave(this.checked)">
              Auto Save (${policies.autoSaveInterval || 30} seconds)
            </label>
          </div>
          <div style="margin: 8px 0;">
            <label style="color: white; display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="show-effects" checked>
              Visual Effects
            </label>
          </div>
          <div style="margin-top: 12px;">
            <button class="action-button" onclick="ui.saveGame()" style="width: 100%; margin-bottom: 4px;">
              Save Game
            </button>
            <button class="action-button" onclick="ui.loadGame()" style="width: 100%; margin-bottom: 4px;">
              Load Game
            </button>
            <button class="action-button" onclick="ui.restartTutorial()" style="width: 100%; background: linear-gradient(135deg, #FF9800 0%, #F57C00 100%);">
              Restart Tutorial
            </button>
          </div>
        </div>
    `;
    if (!panel.querySelector('.panel-content')) {
      panel.appendChild(content);
    } else {
      panel.replaceChild(content, panel.querySelector('.panel-content'));
    }
    panel.style.display = 'block';
  }

  /**
   * Update recycling priority
   */
  updateRecyclingPriority(value) {
    if (window.cityPolicies) {
      window.cityPolicies.recyclingPriority = parseInt(value);
      const valueEl = document.getElementById('recycling-priority-value');
      if (valueEl) valueEl.textContent = value + '%';
    }
  }

  /**
   * Update energy policy
   */
  updateEnergyPolicy(value) {
    if (window.cityPolicies) {
      window.cityPolicies.energyPolicy = value;
    }
  }

  /**
   * Update production balance
   */
  updateProductionBalance(value) {
    if (window.cityPolicies) {
      window.cityPolicies.productionEnvironmentBalance = parseInt(value);
      const valueEl = document.getElementById('production-balance-value');
      if (valueEl) valueEl.textContent = value + '%';
    }
  }

  /**
   * Update auto-save setting
   */
  updateAutoSave(enabled) {
    if (window.cityPolicies) {
      window.cityPolicies.autoSave = enabled;
    }
  }

  /**
   * Update production mode
   */
  updateProductionMode(value) {
    if (window.cityPolicies) {
      window.cityPolicies.productionMode = value;
    }
  }

  /**
   * Update sales policy
   */
  updateSalesPolicy(value) {
    if (window.cityPolicies) {
      window.cityPolicies.salesPolicy = value;
    }
  }

  /**
   * Update tax policy
   */
  updateTaxPolicy(value) {
    if (window.cityPolicies) {
      window.cityPolicies.taxPolicy = value;
    }
  }

  /**
   * Update energy trade mode
   */
  updateEnergyTradeMode(value) {
    if (window.cityPolicies) {
      window.cityPolicies.energyTradeMode = value;
    }
  }

  /**
   * Update workforce distribution (ensures total = 100)
   */
  updateWorkforceDistribution() {
    if (!window.cityPolicies) return;

    const factoriesEl = document.getElementById('workforce-factories');
    const recyclingEl = document.getElementById('workforce-recycling');
    const commercialEl = document.getElementById('workforce-commercial');

    if (!factoriesEl || !recyclingEl || !commercialEl) return;

    // Ensure they don't block scroll on mobile
    factoriesEl.addEventListener('touchstart', (e) => e.stopPropagation(), {passive: true});
    recyclingEl.addEventListener('touchstart', (e) => e.stopPropagation(), {passive: true});
    commercialEl.addEventListener('touchstart', (e) => e.stopPropagation(), {passive: true});

    let factories = parseInt(factoriesEl.value) || 0;
    let recycling = parseInt(recyclingEl.value) || 0;
    let commercial = parseInt(commercialEl.value) || 0;

    const total = factories + recycling + commercial;

    // If total exceeds 100, normalize to 100
    if (total > 100) {
      const ratio = 100 / total;
      factories = Math.round(factories * ratio);
      recycling = Math.round(recycling * ratio);
      commercial = Math.round(commercial * ratio);

      // Ensure total is exactly 100 (adjust for rounding)
      const newTotal = factories + recycling + commercial;
      const diff = 100 - newTotal;
      if (diff !== 0) {
        // Add difference to largest value
        if (factories >= recycling && factories >= commercial) {
          factories += diff;
        } else if (recycling >= commercial) {
          recycling += diff;
        } else {
          commercial += diff;
        }
      }

      factoriesEl.value = factories;
      recyclingEl.value = recycling;
      commercialEl.value = commercial;
    }

    // Update city policies
    window.cityPolicies.workforceDistribution = {
      factories: factories,
      recycling: recycling,
      commercial: commercial
    };

    // Update display values
    const factoriesValueEl = document.getElementById('workforce-factories-value');
    const recyclingValueEl = document.getElementById('workforce-recycling-value');
    const commercialValueEl = document.getElementById('workforce-commercial-value');
    const totalValueEl = document.getElementById('workforce-total');

    if (factoriesValueEl) factoriesValueEl.textContent = factories + '%';
    if (recyclingValueEl) recyclingValueEl.textContent = recycling + '%';
    if (commercialValueEl) commercialValueEl.textContent = commercial + '%';
    if (totalValueEl) totalValueEl.textContent = (factories + recycling + commercial) + '%';
  }

  /**
   * Open inventory panel (kaynak panelini göster)
   */
  openInventoryPanel() {
    this.toggleResourcePanel();
  }

  /**
   * Open material shop panel (buy raw materials)
   */
  openMaterialShop() {
    this.closeAllPanels();
    const panel = this.getOrCreatePanel('material-shop-panel', 'Buy Raw Materials');
    panel.style.width = '400px';
    const content = panel.querySelector('.panel-content') || document.createElement('div');
    content.className = 'panel-content';

    if (!window.market || !window.resourceManager || !window.gameState) {
      const missing = [];
      if (!window.market) missing.push('Market');
      if (!window.resourceManager) missing.push('ResourceManager');
      if (!window.gameState) missing.push('GameState');
      content.innerHTML = `<div style="padding: 8px; color: #ff9800;">⚠️ System loading... (Missing: ${missing.join(', ')})</div>`;
      if (!panel.querySelector('.panel-content')) {
        panel.appendChild(content);
      }
      panel.style.display = 'block';
      return;
    }

    // Check if getMaterialPrice method exists
    if (typeof window.market.getMaterialPrice !== 'function') {
      content.innerHTML = '<div style="padding: 8px; color: #f44336;">❌ Market system error: getMaterialPrice method not found</div>';
      if (!panel.querySelector('.panel-content')) {
        panel.appendChild(content);
      }
      panel.style.display = 'block';
      return;
    }

    const rawMaterials = {
      'raw-fabric': 'Raw Fabric',
      'raw-plastic': 'Raw Plastic',
      'raw-metal': 'Raw Metal',
      'raw-electronics': 'Electronics',
      'raw-glass': 'Raw Glass'
    };

    let materialsHTML = '';
    Object.entries(rawMaterials).forEach(([type, name]) => {
      let price = 0;
      try {
        price = window.market.getMaterialPrice(type);
      } catch (error) {
        console.error(`Error getting price for ${type}:`, error);
        price = window.market.rawMaterialPrices?.[type] || 0;
      }
      const current = window.resourceManager.getResource(type) || 0;
      const canAfford1 = window.gameState.money >= price;
      const canAfford10 = window.gameState.money >= (price * 10);
      const canAfford50 = window.gameState.money >= (price * 50);

      materialsHTML += `
        <div style="padding: 8px; margin-bottom: 8px; background: #1e2331; border-radius: 4px; border: 1px solid #333;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="font-weight: bold;">${name}</span>
            <span style="color: #aaa; font-size: 0.9em;">Available: ${current.toFixed(0)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="color: #4CAF50; display: flex; align-items: center; gap: 4px;">
              Price: ${price.toFixed(0)} 
              <svg style="width: 14px; height: 14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
                <path d="M12 18V6" />
              </svg>
            </span>
          </div>
          <div style="display: flex; gap: 4px;">
            <button class="action-button" onclick="ui.buyMaterial('${type}', 1)" 
              style="flex: 1; padding: 4px; font-size: 0.85em; ${!canAfford1 ? 'opacity: 0.5; cursor: not-allowed;' : ''}" 
              ${!canAfford1 ? 'disabled' : ''}>
              Buy 1<br><small>${price.toFixed(0)}</small>
            </button>
            <button class="action-button" onclick="ui.buyMaterial('${type}', 10)" 
              style="flex: 1; padding: 4px; font-size: 0.85em; ${!canAfford10 ? 'opacity: 0.5; cursor: not-allowed;' : ''}" 
              ${!canAfford10 ? 'disabled' : ''}>
              Buy 10<br><small>${(price * 10).toFixed(0)}</small>
            </button>
            <button class="action-button" onclick="ui.buyMaterial('${type}', 50)" 
              style="flex: 1; padding: 4px; font-size: 0.85em; ${!canAfford50 ? 'opacity: 0.5; cursor: not-allowed;' : ''}" 
              ${!canAfford50 ? 'disabled' : ''}>
              Buy 50<br><small>${(price * 50).toFixed(0)}</small>
            </button>
          </div>
        </div>
      `;
    });

    content.innerHTML = `
      <div style="padding: 8px; max-height: 600px; overflow-y: auto;">
        <div style="padding: 8px; margin-bottom: 12px; background: #2d3561; border-radius: 4px; border-left: 3px solid #4a90e2;">
          <div style="color: #4a90e2; font-weight: bold; margin-bottom: 4px;">Information</div>
          <div style="color: #ccc; font-size: 0.9em;">
            You can buy raw materials manually here. Auto-buy is also active.
          </div>
        </div>
        ${materialsHTML}
      </div>
    `;

    if (!panel.querySelector('.panel-content')) {
      panel.appendChild(content);
    } else {
      panel.replaceChild(content, panel.querySelector('.panel-content'));
    }
    panel.style.display = 'block';
  }

  /**
   * Open energy management panel
   */
  openEnergyManagementPanel() {
    this.closeAllPanels();
    const panel = this.getOrCreatePanel('energy-panel', '<span style="display: flex; align-items: center; gap: 8px;"><svg style="width: 18px; height: 18px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg> Energy Management</span>');
    panel.style.width = '400px';
    const content = panel.querySelector('.panel-content') || document.createElement('div');
    content.className = 'panel-content';

    const energy = window.gameState?.energy || 0;
    const energyProduction = this.calculateEnergyProduction();
    const energyConsumption = this.calculateEnergyConsumption();
    const energyBalance = energyProduction - energyConsumption;

    content.innerHTML = `
      <div style="padding: 8px; max-height: 600px; overflow-y: auto;">
        <div class="resource-section-title">📊 Energy Status</div>
        <div style="padding: 8px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Current Energy:</span>
            <span style="color: ${energy > 50 ? '#4CAF50' : energy > 20 ? '#FF9800' : '#f44336'}; font-weight: bold; display: flex; align-items: center; gap: 4px;">
              ${energy.toFixed(1)} 
              <svg style="width: 14px; height: 14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Production:</span>
            <span style="color: #4CAF50;">+${energyProduction.toFixed(1)} ⚡/sec</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Consumption:</span>
            <span style="color: #f44336;">-${energyConsumption.toFixed(1)} ⚡/sec</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; padding-top: 8px; border-top: 1px solid #333;">
            <span>Balance:</span>
            <span style="color: ${energyBalance >= 0 ? '#4CAF50' : '#f44336'}; font-weight: bold;">
              ${energyBalance >= 0 ? '+' : ''}${energyBalance.toFixed(1)} ⚡/sec
            </span>
          </div>
        </div>
        
        <div class="resource-section-title" style="margin-top: 12px;">⚡ Energy Production</div>
        <div id="energy-production-list" style="padding: 8px; max-height: 150px; overflow-y: auto;"></div>
        
        <div class="resource-section-title" style="margin-top: 12px;">🔌 Energy Consumption</div>
        <div id="energy-consumption-list" style="padding: 8px; max-height: 200px; overflow-y: auto;"></div>
        
        <div class="resource-section-title" style="margin-top: 12px;">⚠️ Crisis Mode</div>
        <div style="padding: 8px; font-size: 0.9em; color: #aaa;">
          Priority order when energy is low:
          <ol style="margin: 8px 0; padding-left: 20px; color: white;">
            <li>🌐 Recycling</li>
            <li>🏭 Factories</li>
            <li>🏠 Residences</li>
            <li>🏪 Commercial</li>
          </ol>
        </div>
      </div>
    `;
    if (!panel.querySelector('.panel-content')) {
      panel.appendChild(content);
    } else {
      panel.replaceChild(content, panel.querySelector('.panel-content'));
    }
    this.updateEnergyLists();
    panel.style.display = 'block';
  }

  /**
   * Update energy production/consumption lists
   */
  updateEnergyLists() {
    if (!window.game || !window.game.city) return;

    const productionList = document.getElementById('energy-production-list');
    const consumptionList = document.getElementById('energy-consumption-list');

    if (!productionList || !consumptionList) return;

    // Production list
    productionList.innerHTML = '';
    const productionCounts = {};
    window.game.city.traverse((obj) => {
      if (obj.building && (obj.building.type === 'solar-panel' || obj.building.type === 'wind-turbine' || obj.building.type === 'hydro-plant')) {
        const type = obj.building.type;
        const level = obj.building.level || 1;
        if (!productionCounts[type]) {
          productionCounts[type] = { count: 0, total: 0, name: '' };
        }
        productionCounts[type].count++;
        if (type === 'solar-panel') {
          productionCounts[type].total += 5 * level;
          productionCounts[type].name = '☀️ Solar Panel';
        } else if (type === 'wind-turbine') {
          productionCounts[type].total += 10 * level;
          productionCounts[type].name = '💨 Wind Turbine';
        } else if (type === 'hydro-plant') {
          productionCounts[type].total += 20 * level;
          productionCounts[type].name = '💧 Hydro Plant';
        }
      }
    });

    Object.entries(productionCounts).forEach(([type, data]) => {
      const item = document.createElement('div');
      item.style.display = 'flex';
      item.style.justifyContent = 'space-between';
      item.style.padding = '4px 8px';
      item.style.margin = '2px 0';
      item.style.backgroundColor = '#22294160';
      item.style.borderRadius = '4px';
      item.innerHTML = `
        <span>${data.name} (${data.count}x)</span>
        <span style="color: #4CAF50;">+${data.total.toFixed(1)} ⚡/s</span>
      `;
      productionList.appendChild(item);
    });

    if (productionList.children.length === 0) {
      productionList.innerHTML = '<div style="padding: 8px; color: #888; font-size: 0.9em;">No energy producing buildings</div>';
    }

    // Consumption list
    consumptionList.innerHTML = '';
    const consumptionCounts = {};
    window.game.city.traverse((obj) => {
      if (obj.building && obj.building.energyConsumption && obj.building.energyConsumption > 0) {
        const type = obj.building.type;
        if (!consumptionCounts[type]) {
          consumptionCounts[type] = { count: 0, total: 0, name: this.getBuildingDisplayName(type) };
        }
        consumptionCounts[type].count++;
        consumptionCounts[type].total += obj.building.energyConsumption;
      }
    });

    Object.entries(consumptionCounts).sort((a, b) => b[1].total - a[1].total).forEach(([type, data]) => {
      const item = document.createElement('div');
      item.style.display = 'flex';
      item.style.justifyContent = 'space-between';
      item.style.padding = '4px 8px';
      item.style.margin = '2px 0';
      item.style.backgroundColor = '#22294160';
      item.style.borderRadius = '4px';
      item.innerHTML = `
        <span>${data.name} (${data.count}x)</span>
        <span style="color: #f44336;">-${data.total.toFixed(1)} ⚡/s</span>
      `;
      consumptionList.appendChild(item);
    });

    if (consumptionList.children.length === 0) {
      consumptionList.innerHTML = '<div style="padding: 8px; color: #888; font-size: 0.9em;">No energy consuming buildings</div>';
    }
  }

  /**
   * Open statistics panel
   */
  openStatisticsPanel() {
    this.closeAllPanels();
    const panel = this.getOrCreatePanel('statistics-panel', '📊 City Statistics');
    panel.style.width = '400px';
    const content = panel.querySelector('.panel-content') || document.createElement('div');
    content.className = 'panel-content';

    const stats = this.calculateCityStatistics();

    content.innerHTML = `
      <div style="padding: 8px; max-height: 600px; overflow-y: auto;">
        <div class="resource-section-title">♻️ Circular Economy</div>
        <div style="padding: 8px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Circular Score:</span>
            <span style="color: #4CAF50; font-weight: bold; font-size: 1.1em;">
              ${(window.gameState?.circularScore || 0).toFixed(1)}
            </span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Recycling Rate:</span>
            <span>${stats.recyclingRate.toFixed(1)}%</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Renewable Energy:</span>
            <span>${stats.renewableEnergyPercent.toFixed(1)}%</span>
          </div>
        </div>
        
        <div class="resource-section-title" style="margin-top: 12px;">🗑️ Waste Management</div>
        <div style="padding: 8px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Total Waste:</span>
            <span style="color: ${stats.totalWaste > 80 ? '#f44336' : stats.totalWaste > 50 ? '#FF9800' : '#4CAF50'};">
              ${stats.totalWaste.toFixed(1)} / 100
            </span>
          </div>
          <div style="margin-bottom: 8px;">
            <div style="background: #333; height: 8px; border-radius: 4px; overflow: hidden;">
              <div style="background: ${stats.totalWaste > 80 ? '#f44336' : stats.totalWaste > 50 ? '#FF9800' : '#4CAF50'}; 
                height: 100%; width: ${Math.min(stats.totalWaste, 100)}%; transition: width 0.3s;"></div>
            </div>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span>Textile Waste:</span>
            <span>${stats.textileWaste.toFixed(1)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span>E-Waste:</span>
            <span>${stats.eWaste.toFixed(1)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span>Scrap Metal:</span>
            <span>${stats.scrapMetal.toFixed(1)}</span>
          </div>
        </div>
        
        <div class="resource-section-title" style="margin-top: 12px;">⚡ Energy</div>
        <div style="padding: 8px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Production:</span>
            <span style="color: #4CAF50;">${stats.energyProduction.toFixed(1)} ⚡/s</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Consumption:</span>
            <span style="color: #f44336;">${stats.energyConsumption.toFixed(1)} ⚡/s</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Balance:</span>
            <span style="color: ${stats.energyBalance >= 0 ? '#4CAF50' : '#f44336'};">
              ${stats.energyBalance >= 0 ? '+' : ''}${stats.energyBalance.toFixed(1)} ⚡/s
            </span>
          </div>
        </div>
        
        <div class="resource-section-title" style="margin-top: 12px;">🏗️ Buildings</div>
        <div style="padding: 8px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span>Total Buildings:</span>
            <span>${stats.totalBuildings}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span>Factories:</span>
            <span>${stats.factories}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span>Energy Production:</span>
            <span>${stats.energyBuildings}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span>Recycling:</span>
            <span>${stats.recyclingCenters}</span>
          </div>
        </div>
      </div>
    `;
    if (!panel.querySelector('.panel-content')) {
      panel.appendChild(content);
    } else {
      panel.replaceChild(content, panel.querySelector('.panel-content'));
    }
    panel.style.display = 'block';
  }

  /**
   * Calculate city statistics
   */
  calculateCityStatistics() {
    if (!window.game || !window.game.city || !window.resourceManager) {
      return {
        recyclingRate: 0,
        renewableEnergyPercent: 0,
        totalWaste: 0,
        textileWaste: 0,
        eWaste: 0,
        scrapMetal: 0,
        energyProduction: 0,
        energyConsumption: 0,
        energyBalance: 0,
        totalBuildings: 0,
        factories: 0,
        energyBuildings: 0,
        recyclingCenters: 0
      };
    }

    const stats = {
      recyclingRate: 0,
      renewableEnergyPercent: 0,
      totalWaste: window.resourceManager.getResource('textile-waste') +
        window.resourceManager.getResource('e-waste') +
        window.resourceManager.getResource('scrap-metal'),
      textileWaste: window.resourceManager.getResource('textile-waste'),
      eWaste: window.resourceManager.getResource('e-waste'),
      scrapMetal: window.resourceManager.getResource('scrap-metal'),
      energyProduction: this.calculateEnergyProduction(),
      energyConsumption: this.calculateEnergyConsumption(),
      energyBalance: 0,
      totalBuildings: 0,
      factories: 0,
      energyBuildings: 0,
      recyclingCenters: 0
    };

    stats.energyBalance = stats.energyProduction - stats.energyConsumption;
    stats.renewableEnergyPercent = stats.energyProduction > 0 ? 100 : 0; // All energy is renewable in this game

    window.game.city.traverse((obj) => {
      if (obj.building) {
        stats.totalBuildings++;
        if (obj.building.type.includes('factory')) {
          stats.factories++;
        }
        if (obj.building.type === 'solar-panel' || obj.building.type === 'wind-turbine' || obj.building.type === 'hydro-plant') {
          stats.energyBuildings++;
        }
        if (obj.building.type === 'recycling-center') {
          stats.recyclingCenters++;
        }
      }
    });

    // Calculate recycling rate (simplified)
    const totalWasteProduced = stats.totalWaste;
    const recycled = window.resourceManager.getResource('recycled-fabric') +
      window.resourceManager.getResource('recycled-metal') +
      window.resourceManager.getResource('recycled-plastic');
    stats.recyclingRate = totalWasteProduced > 0 ? (recycled / (totalWasteProduced + recycled) * 100) : 0;

    return stats;
  }

  /**
   * Open research panel
   */
  openResearchPanel() {
    this.closeAllPanels();
    const panel = this.getOrCreatePanel('research-panel', '🧠 Research & Tech');
    panel.style.width = '400px';
    const content = panel.querySelector('.panel-content') || document.createElement('div');
    content.className = 'panel-content';

    const level = window.gameState?.level || 1;

    content.innerHTML = `
      <div style="padding: 8px; max-height: 600px; overflow-y: auto;">
        <div class="resource-section-title">📚 Technology Tree</div>
        <div style="padding: 8px; color: #888; font-size: 0.9em; margin-bottom: 12px;">
          Level: ${level} / 10
        </div>
        
        <div id="research-tree" style="padding: 8px;">
          ${this.generateResearchTree(level)}
        </div>
      </div>
    `;
    if (!panel.querySelector('.panel-content')) {
      panel.appendChild(content);
    } else {
      panel.replaceChild(content, panel.querySelector('.panel-content'));
    }
    panel.style.display = 'block';
  }

  /**
   * Generate research tree HTML
   */
  generateResearchTree(level) {
    const researches = [
      { id: 'recycling-efficiency-1', name: 'Advanced Recycling', level: 2, desc: '+10% recycling efficiency', unlocked: level >= 2 },
      { id: 'energy-optimization-1', name: 'Energy Optimization', level: 3, desc: '-15% energy consumption', unlocked: level >= 3 },
      { id: 'waste-reduction-1', name: 'Waste Reduction', level: 4, desc: '-20% waste production', unlocked: level >= 4 },
      { id: 'renewable-energy-1', name: 'Renewable Energy+', level: 5, desc: '+25% energy production', unlocked: level >= 5 },
      { id: 'circular-design-1', name: 'Circular Design', level: 6, desc: '+15% Circular Score', unlocked: level >= 6 },
      { id: 'advanced-recycling', name: 'Advanced Recycling II', level: 7, desc: '+20% recycling efficiency', unlocked: level >= 7 },
      { id: 'zero-waste', name: 'Zero Waste Goal', level: 8, desc: '-30% waste production', unlocked: level >= 8 },
      { id: 'green-tech', name: 'Green Tech', level: 9, desc: '+30% energy production, +20% Circular Score', unlocked: level >= 9 },
      { id: 'circular-master', name: 'Circular Master', level: 10, desc: '+50% Circular Score bonus', unlocked: level >= 10 }
    ];

    let html = '';
    researches.forEach(research => {
      const isUnlocked = research.unlocked;
      html += `
        <div style="padding: 8px; margin-bottom: 8px; background: ${isUnlocked ? '#1e3a2e' : '#2a2a2a'}; 
          border: 1px solid ${isUnlocked ? '#4CAF50' : '#555'}; border-radius: 4px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="color: ${isUnlocked ? '#4CAF50' : '#888'}; font-weight: bold;">
              ${isUnlocked ? '✓' : '🔒'} ${research.name}
            </span>
            <span style="color: #888; font-size: 0.85em;">Level ${research.level}</span>
          </div>
          <div style="color: #aaa; font-size: 0.9em;">${research.desc}</div>
        </div>
      `;
    });

    return html;
  }

  /**
   * Trade resource values for exchange rate calculation
   */
  getTradeResourceValues() {
    return {
      'raw-fabric': 10,
      'raw-plastic': 8,
      'raw-metal': 15,
      'raw-electronics': 20,
      'raw-glass': 6,
      'water': 2,
      'clothing': 80,
      'sports-gear': 120,
      'smartphone': 200,
      'laptop': 400,
      'steel-beam': 150,
      'steel-structure': 250,
      'electric-bike': 350,
      'electric-car': 500,
      'fertilizer': 40,
      'compost': 25
    };
  }

  populateTradeSelects() {
    if (!window.resourceManager) return;

    const resources = window.resourceManager.getAllResources();
    const selectFrom = document.getElementById('trade-resource-from');
    const selectTo = document.getElementById('trade-resource-to');

    if (!selectFrom || !selectTo) return;

    const resourceNames = {
      'raw-fabric': 'Raw Fabric',
      'raw-plastic': 'Raw Plastic',
      'raw-metal': 'Raw Metal',
      'raw-electronics': 'Electronics',
      'raw-glass': 'Raw Glass',
      'clothing': 'Clothing',
      'sports-gear': 'Sports Gear',
      'smartphone': 'Smartphone',
      'laptop': 'Laptop',
      'steel-beam': 'Steel Beam',
      'steel-structure': 'Steel Structure',
      'electric-car': 'Electric Car',
      'electric-bike': 'Electric Bike',
      'fertilizer': 'Fertilizer',
      'compost': 'Compost'
    };

    const tradeValues = this.getTradeResourceValues();

    [selectFrom, selectTo].forEach(select => {
      select.innerHTML = '<option value="">Select resource...</option>';
      Object.entries(resources).forEach(([type, amount]) => {
        if (type.includes('waste') || type.includes('recycled') || type === 'wastewater') {
          return;
        }
        if (!tradeValues[type]) return;

        const val = tradeValues[type];
        const option = document.createElement('option');
        option.value = type;
        option.textContent = `${resourceNames[type] || type} (${Math.floor(amount)}) [val: ${val}]`;
        select.appendChild(option);
      });
    });
  }

  /**
   * Update trade preview showing how much the player will receive
   */
  updateTradePreview() {
    const fromType = document.getElementById('trade-resource-from')?.value;
    const fromAmount = parseFloat(document.getElementById('trade-amount-from')?.value || 0);
    const toType = document.getElementById('trade-resource-to')?.value;
    const previewDiv = document.getElementById('trade-preview');
    const previewAmount = document.getElementById('trade-preview-amount');
    const previewRate = document.getElementById('trade-preview-rate');

    if (!previewDiv || !previewAmount || !previewRate) return;

    if (!fromType || !toType || fromAmount <= 0) {
      previewDiv.style.display = 'none';
      return;
    }

    const tradeValues = this.getTradeResourceValues();
    const fromValue = tradeValues[fromType] || 0;
    const toValue = tradeValues[toType] || 0;

    if (fromValue === 0 || toValue === 0) {
      previewDiv.style.display = 'none';
      return;
    }

    const TRADE_FEE = 0.80;
    const receivedAmount = Math.floor(fromAmount * fromValue / toValue * TRADE_FEE * 100) / 100;
    const rate = (fromValue / toValue * TRADE_FEE);

    previewDiv.style.display = 'block';

    if (receivedAmount <= 0) {
      previewAmount.style.color = '#f44336';
      previewAmount.textContent = 'Not enough to trade';
    } else {
      previewAmount.style.color = '#4CAF50';
      previewAmount.textContent = `${receivedAmount} units`;
    }

    const resourceNames = {
      'raw-fabric': 'Raw Fabric', 'raw-plastic': 'Raw Plastic', 'raw-metal': 'Raw Metal',
      'raw-electronics': 'Electronics', 'raw-glass': 'Raw Glass', 'clothing': 'Clothing',
      'sports-gear': 'Sports Gear', 'smartphone': 'Smartphone', 'laptop': 'Laptop',
      'steel-beam': 'Steel Beam', 'steel-structure': 'Steel Structure',
      'electric-car': 'Electric Car', 'electric-bike': 'Electric Bike',
      'fertilizer': 'Fertilizer', 'compost': 'Compost'
    };
    previewRate.textContent = `Rate: 1 ${resourceNames[fromType] || fromType} = ${rate.toFixed(2)} ${resourceNames[toType] || toType} (20% fee)`;
  }

  /**
   * Execute trade with balanced exchange rates
   */
  executeTrade() {
    const fromType = document.getElementById('trade-resource-from')?.value;
    const fromAmount = parseFloat(document.getElementById('trade-amount-from')?.value || 0);
    const toType = document.getElementById('trade-resource-to')?.value;

    if (!fromType || !toType || fromAmount <= 0) {
      this.showNotification('Trade Error', 'Please fill in all fields.', 'warning');
      return;
    }

    if (fromType === toType) {
      this.showNotification('Trade Error', 'Cannot trade a resource with itself.', 'warning');
      return;
    }

    if (!window.resourceManager) {
      this.showNotification('Trade Error', 'Resource manager not found.', 'error');
      return;
    }

    if (window.resourceManager.getResource(fromType) < fromAmount) {
      this.showNotification('Trade Error', 'Not enough resources.', 'warning');
      return;
    }

    if (fromType.includes('waste') || fromType.includes('recycled') ||
      toType.includes('waste') || toType.includes('recycled')) {
      this.showNotification('Trade Error', 'Waste and recycled materials cannot be traded.', 'warning');
      return;
    }

    const tradeValues = this.getTradeResourceValues();
    const fromValue = tradeValues[fromType] || 0;
    const toValue = tradeValues[toType] || 0;

    if (fromValue === 0 || toValue === 0) {
      this.showNotification('Trade Error', 'This resource cannot be traded.', 'warning');
      return;
    }

    const TRADE_FEE = 0.80;
    const receivedAmount = Math.floor(fromAmount * fromValue / toValue * TRADE_FEE * 100) / 100;

    if (receivedAmount <= 0) {
      this.showNotification('Trade Error', 'Trade amount is too small.', 'warning');
      return;
    }

    window.resourceManager.removeResource(fromType, fromAmount);
    window.resourceManager.addResource(toType, receivedAmount);

    this.updateResources(window.resourceManager);
    this.showNotification('Trade Completed', `${fromAmount} ${fromType} traded for ${receivedAmount} ${toType}`, 'success');
    this.populateTradeSelects();
    this.updateTradePreview();
  }

  /**
   * Save game
   */
  saveGame() {
    if (!window.saveSystem) {
      this.showNotification('Error', 'Save system could not be loaded', 'error');
      return;
    }

    const success = window.saveSystem.saveGame();
    if (success) {
      this.showNotification('Game saved', 'You can continue this city from the main menu.', 'success');
    } else {
      this.showNotification('Couldn’t save', 'The browser refused to store the game. Free up storage and try again.', 'error');
    }
  }

  /**
   * Show level up modal
   * @param {number} level 
   */
  showLevelUpModal(level) {
    if (!window.levelUnlocks) return;

    const levelInfo = window.levelUnlocks.getLevelInfo(level);

    // Create or get modal container
    let modal = document.getElementById('level-up-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'level-up-modal';
      modal.className = 'level-up-modal-overlay';
      document.body.appendChild(modal);
    }

    const isMobile = window.innerWidth <= 768;

    // Build features HTML
    const featuresHTML = levelInfo.features.map(feature =>
      `<li>${feature}</li>`
    ).join('');

    // Build tips HTML
    const tipsHTML = levelInfo.tips.map(tip =>
      `<li>${tip}</li>`
    ).join('');

    // Set modal content
    modal.innerHTML = `
      <div class="level-up-modal">
        <div class="level-up-modal-header">
          <h2>Level ${level}!</h2>
          <button class="level-up-modal-close" onclick="window.ui.closeLevelUpModal()">×</button>
        </div>
        <div class="level-up-modal-content">
          <div class="level-up-title">${levelInfo.title}</div>
          <div class="level-up-description">${levelInfo.description}</div>
          
          <div class="level-up-section">
            <h3>New Features</h3>
            <ul class="level-up-features">
              ${featuresHTML}
            </ul>
          </div>
          
          <div class="level-up-section">
            <h3>Things To Do</h3>
            <ul class="level-up-tips">
              ${tipsHTML}
            </ul>
          </div>
        </div>
        <div class="level-up-modal-footer">
          <button class="level-up-modal-button" onclick="window.ui.closeLevelUpModal()">Continue</button>
        </div>
      </div>
    `;

    // Show modal
    modal.style.display = 'flex';

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Close on overlay click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.closeLevelUpModal();
      }
    });
  }

  /**
   * Close level up modal
   */
  closeLevelUpModal() {
    const modal = document.getElementById('level-up-modal');
    if (modal) {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
  }

  /**
   * Check for waste alarms
   */
  checkWasteAlarms() {
    if (!window.game || !window.game.city) return;

    let criticalWasteCount = 0;
    let warningWasteCount = 0;

    // Check all buildings for waste levels
    window.game.city.traverse((obj) => {
      if (obj.building && obj.building.waste) {
        const wasteAmount = obj.building.waste.amount;
        if (wasteAmount >= 95) {
          criticalWasteCount++;
        } else if (wasteAmount >= 80) {
          warningWasteCount++;
        }
      }
    });

    // Show alarm if critical waste detected (only if count > 0)
    if (criticalWasteCount > 0 && (!this._lastCriticalAlarm || Date.now() - this._lastCriticalAlarm > 10000)) {
      this.showNotification(
        'Critical Waste Warning!',
        `Critical waste levels in ${criticalWasteCount} buildings! Please recycle.`,
        'error'
      );
      this._lastCriticalAlarm = Date.now();
    } else if (criticalWasteCount === 0 && this._lastCriticalAlarm) {
      // Reset alarm timer if no critical waste
      this._lastCriticalAlarm = null;
    }

    // Check global pollution
    if (window.globalPollution) {
      const pollutionLevel = window.globalPollution.getLevel();
      if (pollutionLevel === 'maximum' && (!this._lastPollutionAlarm || Date.now() - this._lastPollutionAlarm > 30000)) {
        this.showNotification(
          '🌍 City Pollution Maximum!',
          'City pollution is at critical levels! Take immediate action.',
          'error'
        );
        this._lastPollutionAlarm = Date.now();
      }
    }
  }

  /**
   * Show Quiz Modal
   * @param {Object} question 
   */
  showQuizModal(question) {
    if (!question) return;

    const modal = document.getElementById('quiz-modal');
    const textEl = document.getElementById('quiz-question-text');
    const optionsContainer = document.getElementById('quiz-options-container');

    if (!modal || !textEl || !optionsContainer) return;

    // Set question text
    textEl.textContent = question.text;

    // Build options
    let html = '';
    question.options.forEach((opt, idx) => {
      html += `
        <button class="action-button" style="text-align: left; padding: 12px; font-size: 1.1em; background-color: #1e2331; border: 1px solid #4CAF50;" 
          onclick="window.ui.submitQuizAnswer(${idx})">
          ${idx + 1}) ${opt}
        </button>
      `;
    });
    optionsContainer.innerHTML = html;

    // Show modal
    modal.style.display = 'flex';
  }

  /**
   * Handle Quiz Answer
   * @param {number} index 
   */
  submitQuizAnswer(index) {
    if (window.quizSystem) {
      window.quizSystem.answerQuestion(index);
    }
    this.closeQuizModal();
  }

  /**
   * Close Quiz Modal
   */
  closeQuizModal() {
    const modal = document.getElementById('quiz-modal');
    if (modal) {
      modal.style.display = 'none';
      if (window.quizSystem) {
        window.quizSystem.isActive = false; // Free up the quiz system if closed manually
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  //  HUD, dock, build menu, sheets, toasts (mobile-first UI)
  // ═══════════════════════════════════════════════════════════════════

  #bound = false;
  #buildCategory = 'city';
  #recentToasts = new Map();
  #inspected = null;
  #demolishArmedUntil = 0;
  #scoreIndex = 'wellbeing';
  #highlightSelectors = [];
  #lastMoney = null;
  #pausedBeforeHelp = false;

  /**
   * Wires up all static UI elements (called once the DOM is ready)
   */
  init() {
    if (this.#bound) return;
    this.#bound = true;
    const $ = (id) => document.getElementById(id);

    document.querySelectorAll('#dock [data-tool]').forEach((button) => {
      button.addEventListener('click', () => this.selectTool(button.dataset.tool));
    });
    $('button-build')?.addEventListener('click', () => this.toggleBuildMenu());
    $('tool-chip-close')?.addEventListener('click', () => this.selectTool('select'));
    $('btn-pause')?.addEventListener('click', () => this.togglePause());
    $('btn-speed')?.addEventListener('click', () => window.game?.cycleSpeed());
    $('btn-menu')?.addEventListener('click', () => this.toggleSheet('menu-sheet', () => this.renderMenu()));
    $('stat-money')?.addEventListener('click', () => this.openMarketPanel());
    $('stat-energy')?.addEventListener('click', () => this.openEnergyManagementPanel());
    $('stat-population')?.addEventListener('click', () => this.openStatisticsPanel());
    $('stat-level')?.addEventListener('click', () => this.toggleObjectivesPanel());
    $('goal-chip')?.addEventListener('click', () => this.toggleObjectivesPanel());
    document.querySelectorAll('#scores-bar [data-score]').forEach((chip) => {
      chip.addEventListener('click', () => this.openScoreSheet(chip.dataset.score));
    });
    document.querySelectorAll('[data-close]').forEach((button) => {
      button.addEventListener('click', () => this.closeSheet(button.dataset.close));
    });
    $('info-close')?.addEventListener('click', () => window.game?.selectObject(null));
    document.querySelectorAll('#camera-controls [data-cam]').forEach((button) => {
      button.addEventListener('click', () => this.#cameraAction(button.dataset.cam));
    });

    $('build-tabs')?.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-cat]');
      if (!tab) return;
      this.#buildCategory = tab.dataset.cat;
      this.renderBuildMenu();
    });
    $('build-grid')?.addEventListener('click', (event) => {
      const card = event.target.closest('[data-build]');
      if (!card) return;
      const type = card.dataset.build;
      if (!isBuildingUnlocked(type)) {
        this.showHint(`${getBuildingName(type)} unlocks at Level ${getUnlockLevel(type)}`);
        return;
      }
      if (this.selectTool(type)) this.toggleBuildMenu(false);
    });
    $('menu-list')?.addEventListener('click', (event) => {
      const item = event.target.closest('[data-menu]');
      if (item) this.#menuAction(item.dataset.menu, item.classList.contains('locked'));
    });
    $('score-sheet-body')?.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-score-tab]');
      if (!tab) return;
      this.#scoreIndex = tab.dataset.scoreTab;
      this.#renderScoreSheet();
    });
    $('info-content')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="demolish"]');
      if (button) this.#inspectorDemolish(button);
    });

    $('tutorial-next-btn')?.addEventListener('click', () => window.tutorialState?.next());
    $('tutorial-skip-btn')?.addEventListener('click', () => {
      if (confirm('Skip the tutorial? You can restart it any time from the Menu.')) {
        window.tutorialState?.skip();
      }
    });
    $('tutorial-collapse-btn')?.addEventListener('click', () => this.toggleTutorialMinimize());

    this.#renderToolState();
    this.setPaused(false);
  }

  showLoadingText() {
    document.getElementById('loading')?.classList.remove('hidden');
  }

  hideLoadingText() {
    document.getElementById('loading')?.classList.add('hidden');
  }

  /**
   * @param {number} loaded
   * @param {number} total
   */
  setLoadingProgress(loaded, total) {
    const bar = document.getElementById('loading-progress-bar');
    if (bar) bar.style.width = `${total ? Math.round((loaded / total) * 100) : 100}%`;
  }

  /**
   * Called by the game once the city is ready
   * @param {Game} game
   */
  onGameReady(game) {
    this.init();
    this.selectTool('select');
    this.updateTitleBar(game);
    this.updateGameState(window.gameState);
    this.updateResources(window.resourceManager);
    this.updateSpeedButton(game.speed);
  }

  /**
   * Called after every simulation tick
   * @param {Game} game
   */
  onTick(game) {
    this.updateTitleBar(game);
    this.updateGameState(window.gameState);
    if (game.selectedObject) this.updateInfoPanel(game.selectedObject);
    if (!document.getElementById('resource-panel')?.hidden) this.updateResources(window.resourceManager);
    if (!document.getElementById('score-sheet')?.hidden) this.#renderScoreSheet();
    if (!document.getElementById('objectives-panel')?.hidden) this.renderObjectives();
    const energyPanel = document.getElementById('energy-panel');
    if (energyPanel && energyPanel.style.display !== 'none') this.updateEnergyLists();
    if (game.currentTick % 5 === 0) this.checkWasteAlarms();
  }

  // ───────────────────────────── Tools ─────────────────────────────

  /**
   * Activates a tool ('select', 'bulldoze' or a building type)
   * @param {string} toolId
   */
  selectTool(toolId = 'select') {
    if (BUILDINGS[toolId] && !isBuildingUnlocked(toolId)) {
      this.showNotification('Locked', `${getBuildingName(toolId)} unlocks at Level ${getUnlockLevel(toolId)}.`, 'warning');
      return false;
    }
    if (window.tutorialState?.isActive && !window.tutorialState.isActionAllowed(toolId)) {
      this.showHint('This comes later in the tutorial');
      return false;
    }
    this.activeToolId = toolId;
    if (toolId !== 'select') window.game?.selectObject(null);
    this.#renderToolState();
    window.game?.refreshHover();
    window.tutorialState?.onPlayerAction?.('tool', toolId);
    return true;
  }

  /** Backwards compatibility with old toolbar handlers */
  onToolSelected(event) {
    const type = event?.currentTarget?.dataset?.type || event?.target?.closest?.('[data-type]')?.dataset?.type;
    this.selectTool(type || 'select');
  }

  #renderToolState() {
    const tool = this.activeToolId;
    const isBuilding = !!BUILDINGS[tool];
    document.querySelectorAll('#dock .dock-btn').forEach((button) => {
      let active = button.dataset.tool === tool;
      if (button.id === 'button-build') {
        active = (isBuilding && tool !== 'road') || !document.getElementById('build-menu')?.hidden;
      }
      button.classList.toggle('active', active);
    });

    const chip = document.getElementById('tool-chip');
    if (!chip) return;
    if (tool === 'select') {
      chip.hidden = true;
    } else {
      const info = BUILDINGS[tool] || TOOLS[tool] || { name: tool };
      const cost = getBuildCost(tool);
      let hint;
      if (tool === 'bulldoze') hint = 'Tap a building · 50% refund';
      else if (tool === 'road') hint = `${formatMoney(cost)} per tile · tap or drag`;
      else hint = `${formatMoney(cost)} · tap an empty tile`;
      document.getElementById('tool-chip-icon').innerHTML = BUILDINGS[tool]
        ? `<img src="/images/buildings/${tool}.webp" alt="">`
        : icon(info.icon ?? 'pointer');
      document.getElementById('tool-chip-name').textContent = info.name;
      document.getElementById('tool-chip-hint').textContent = hint;
      chip.classList.toggle('danger', tool === 'bulldoze');
      chip.hidden = false;
    }
    document.querySelectorAll('.build-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.build === tool);
    });
  }

  #cameraAction(action) {
    const camera = window.game?.cameraManager;
    if (!camera) return;
    switch (action) {
      case 'rotate-left': camera.rotateStep(-1); break;
      case 'rotate-right': camera.rotateStep(1); break;
      case 'zoom-in': camera.zoomAt(1.25); break;
      case 'zoom-out': camera.zoomAt(0.8); break;
      case 'home': {
        let hall = null;
        window.game.city?.forEachBuilding((building) => { if (building.isPlayerHouse) hall = building; });
        const center = (window.game.city?.size ?? 20) / 2;
        camera.focusOn(hall ? hall.x : center, hall ? hall.y : center);
        break;
      }
    }
  }

  // ───────────────────────────── Build menu ─────────────────────────────

  /**
   * @param {boolean} [force] true = open, false = close, undefined = toggle
   */
  toggleBuildMenu(force) {
    const menu = document.getElementById('build-menu');
    if (!menu) return;
    const open = force ?? menu.hidden;
    if (open) {
      // The tutorial opens the menu on the tab it talks about
      const tutorialCategory = window.tutorialState?.getCurrentStepInfo?.()?.category;
      if (tutorialCategory && menu.hidden) this.#buildCategory = tutorialCategory;
      this.closeAllSheets('build-menu');
      this.renderBuildMenu();
      menu.hidden = false;
      window.tutorialState?.onPlayerAction?.('open-build-menu');
    } else {
      menu.hidden = true;
    }
    this.#renderToolState();
  }

  /**
   * Opens the build menu on a category (used by the tutorial)
   * @param {string} category
   */
  openBuildMenu(category) {
    if (category) this.#buildCategory = category;
    this.toggleBuildMenu(true);
  }

  renderBuildMenu() {
    const tabs = document.getElementById('build-tabs');
    const grid = document.getElementById('build-grid');
    if (!tabs || !grid) return;
    const money = window.gameState?.money ?? 0;

    tabs.innerHTML = BUILD_CATEGORIES.map((category) => `
      <button class="build-tab ${category.id === this.#buildCategory ? 'active' : ''}" data-cat="${category.id}">
        ${icon(category.icon)}<span>${category.name}</span>
      </button>`).join('');

    const items = Object.entries(BUILDINGS)
      .filter(([, info]) => info.category === this.#buildCategory)
      .sort(([a, infoA], [b, infoB]) => getUnlockLevel(a) - getUnlockLevel(b) || infoA.cost - infoB.cost);

    grid.innerHTML = items.map(([type, info]) => {
      const unlocked = isBuildingUnlocked(type);
      const later = unlocked && window.tutorialState?.isActive && !window.tutorialState.isActionAllowed(type);
      let meta;
      if (!unlocked) {
        meta = `<span class="bc-lock">${icon('lock')}Level ${getUnlockLevel(type)}</span>`;
      } else if (later) {
        meta = `<span class="bc-lock">${icon('lock')}Later</span>`;
      } else {
        const energy = info.energy < 0
          ? `<span class="bc-energy makes">${icon('bolt')}+${-info.energy}</span>`
          : info.energy > 0 ? `<span class="bc-energy uses">${icon('bolt')}−${info.energy}</span>` : '';
        meta = `<span class="bc-cost ${money < info.cost ? 'too-expensive' : ''}">${icon('coin')}${formatMoney(info.cost)}</span>${energy}`;
      }
      return `
        <button class="build-card ${unlocked && !later ? '' : 'locked'} ${this.activeToolId === type ? 'active' : ''}" data-build="${type}" title="${info.description}">
          <span class="bc-thumb"><img src="/images/buildings/${type}.webp" alt="" loading="lazy" decoding="async"></span>
          <span class="bc-name">${info.name}</span>
          <span class="bc-short">${info.short}</span>
          <span class="bc-meta">${meta}</span>
        </button>`;
    }).join('');

    this.#applyHighlights();
  }

  /**
   * Feedback after placing something
   */
  onBuildingPlaced(type, result) {
    const info = BUILDINGS[type];
    const name = info?.name ?? getBuildingName(type);
    const cost = result?.cost ? ` · −${formatMoney(result.cost)}` : '';
    if (result?.count > 1) this.showHint(`${result.count} × ${name}${cost}`);
    else this.showHint(`${name} built${cost}`);
    this.updateGameState(window.gameState);
    if (!document.getElementById('build-menu')?.hidden) this.renderBuildMenu();
  }

  // ───────────────────────────── HUD ─────────────────────────────

  togglePause() {
    this.setPaused(!this.isPaused);
  }

  /**
   * @param {boolean} isPaused
   */
  setPaused(isPaused) {
    this.isPaused = !!isPaused;
    const button = document.getElementById('btn-pause');
    if (button) {
      button.innerHTML = icon(this.isPaused ? 'play' : 'pause');
      button.classList.toggle('active', this.isPaused);
      button.title = this.isPaused ? 'Resume (Space)' : 'Pause (Space)';
    }
    const pill = document.getElementById('paused-text');
    if (pill) pill.hidden = !this.isPaused;
  }

  /**
   * @param {number} speed
   */
  updateSpeedButton(speed) {
    const button = document.getElementById('btn-speed');
    if (button) button.textContent = `${speed}×`;
  }

  /**
   * City name, day counter and pollution
   * @param {Game} game
   */
  updateTitleBar(game) {
    const nameElement = document.getElementById('city-name');
    if (nameElement) nameElement.textContent = game?.city?.name || game?.cityName || 'My City';
    const timeElement = document.getElementById('sim-time');
    if (timeElement) timeElement.textContent = `Day ${(game?.city?.simTime ?? 0) + 1}`;

    const pollutionChip = document.getElementById('pollution-display');
    if (pollutionChip) {
      const unlocked = window.levelUnlocks?.isUnlocked('global-pollution', window.gameState?.level ?? 1);
      pollutionChip.hidden = !unlocked;
      if (unlocked) {
        const value = Math.round(window.globalPollution?.totalPollution || 0);
        document.getElementById('pollution-value').textContent = value;
        pollutionChip.style.color = value > 60 ? '#ff8a8a' : value > 30 ? '#ffd27a' : '';
      }
    }
  }

  /**
   * Money, energy, level, population, scores and the next goal
   * @param {GameState} gameState
   */
  updateGameState(gameState) {
    if (!gameState) return;
    const $ = (id) => document.getElementById(id);

    const moneyElement = $('money-display');
    if (moneyElement) {
      moneyElement.textContent = formatMoney(gameState.money);
      const stat = $('stat-money');
      if (this.#lastMoney !== null && stat && Math.abs(gameState.money - this.#lastMoney) >= 1) {
        stat.classList.remove('flash-up', 'flash-down');
        void stat.offsetWidth;
        stat.classList.add(gameState.money > this.#lastMoney ? 'flash-up' : 'flash-down');
      }
      this.#lastMoney = gameState.money;
    }

    const levelElement = $('level-display');
    if (levelElement) levelElement.textContent = `Lv ${gameState.level}`;

    const populationElement = $('population-display');
    if (populationElement) populationElement.textContent = (gameState.population ?? 0).toLocaleString('en-US');

    const stats = window.game?.city?.energyStats;
    const energyElement = $('energy-display');
    if (energyElement && stats) {
      energyElement.textContent = `${Math.round(stats.produced)}/${Math.round(stats.demand)}`;
      const statEnergy = $('stat-energy');
      statEnergy?.classList.toggle('deficit', stats.unpowered > 0);
      if (statEnergy) {
        statEnergy.title = `Produced ${Math.round(stats.produced)} · Needed ${Math.round(stats.demand)} per tick · Battery ${Math.round(stats.stored)}/${stats.capacity}` +
          (stats.unpowered > 0 ? ` · ${stats.unpowered} building(s) without power!` : '');
      }
    }

    for (const index of ['wellbeing', 'education', 'health', 'sustainability']) {
      const value = Math.round(gameState[index] ?? 0);
      const valueElement = $(`score-val-${index}`);
      if (valueElement) valueElement.textContent = value;
      const bar = $(`score-bar-${index}`);
      if (bar) {
        bar.style.width = `${Math.max(0, Math.min(100, value))}%`;
        bar.style.background = ScoringSystem.getScoreColor(value);
      }
      const trend = $(`score-trend-${index}`);
      const target = window.scoringSystem?.targets?.[index];
      if (trend && target !== undefined) {
        const delta = target - (window.scoringSystem[index] ?? value);
        trend.textContent = delta > 0.5 ? '▲' : delta < -0.5 ? '▼' : '';
        trend.className = `trend ${delta > 0.5 ? 'up' : delta < -0.5 ? 'down' : ''}`;
      }
    }

    const goalChip = $('goal-chip');
    if (goalChip) {
      const goal = window.levelUnlocks?.getNextGoal?.(gameState);
      if (!goal || window.tutorialState?.isActive) {
        goalChip.hidden = true;
      } else {
        const parts = goal.items.map((item) => `${item.emoji} ${Math.round(item.current)}/${item.target}`);
        goalChip.textContent = `🎯 Level ${goal.level}: ${parts.join(' · ')}`;
        goalChip.hidden = false;
      }
    }
  }

  /** Compatibility wrapper */
  updateScoreBar() {
    this.updateGameState(window.gameState);
  }

  /** Compatibility wrapper */
  updatePollutionDisplay() {
    this.updateTitleBar(window.game);
  }

  // ───────────────────────────── Sheets ─────────────────────────────

  static SHEETS = ['build-menu', 'menu-sheet', 'score-sheet', 'objectives-panel', 'resource-panel'];

  /**
   * Opens a sheet (closing others) or closes it if it is open
   * @param {string} id
   * @param {() => void} [render]
   */
  toggleSheet(id, render) {
    const sheet = document.getElementById(id);
    if (!sheet) return;
    if (sheet.hidden) {
      this.closeAllSheets(id);
      render?.();
      sheet.hidden = false;
      window.tutorialState?.onPlayerAction?.('open-sheet', id);
    } else {
      sheet.hidden = true;
    }
    this.#renderToolState();
  }

  closeSheet(id) {
    const sheet = document.getElementById(id);
    if (sheet) sheet.hidden = true;
    this.#renderToolState();
  }

  /**
   * Closes every sheet and floating panel
   * @param {string} [except] id of a sheet to keep
   */
  closeAllSheets(except) {
    for (const id of GameUI.SHEETS) {
      if (id === except) continue;
      const sheet = document.getElementById(id);
      if (sheet) sheet.hidden = true;
    }
    this.closeAllPanels();
    // On phones the inspector shares the bottom of the screen with the sheets
    if (except !== 'info-panel' && window.innerWidth <= 768 && window.game?.selectedObject) {
      window.game.selectObject(null);
    }
  }

  /**
   * Closes the top-most UI element (Escape key)
   */
  handleEscape() {
    const help = document.getElementById('help-modal');
    if (help && help.style.display !== 'none') {
      this.toggleHelpModal();
      return;
    }
    const openSheet = GameUI.SHEETS.some((id) => !document.getElementById(id)?.hidden);
    const openPanel = [...document.querySelectorAll('.floating-panel')].some((panel) => panel.style.display !== 'none');
    if (openSheet || openPanel) {
      this.closeAllSheets('info-panel');
    } else if (window.game?.selectedObject) {
      window.game.selectObject(null);
    } else if (this.activeToolId !== 'select') {
      this.selectTool('select');
    }
    this.#renderToolState();
  }

  renderMenu() {
    const list = document.getElementById('menu-list');
    if (!list) return;
    const level = window.gameState?.level ?? 1;
    const unlocked = (feature) => window.levelUnlocks?.isUnlocked(feature, level) ?? true;
    const lockLabel = (feature) => `<small class="menu-lock">${icon('lock')}Level ${window.levelUnlocks?.getUnlockLevel(feature)}</small>`;
    const tint = {
      box: '#ff9f0a', cart: '#0a84ff', bricks: '#ac8e68', bolt: '#ffd60a', target: '#ff453a', chart: '#bf5af2',
      trend: '#30d158', columns: '#64d2ff', save: '#0a84ff', folder: '#5e5ce6', map: '#30d158', help: '#8e8e93',
      education: '#ff9f0a', home: '#8e8e93'
    };
    const item = (id, iconName, label, feature) => {
      const ok = !feature || unlocked(feature);
      return `<button class="menu-item ${ok ? '' : 'locked'}" data-menu="${id}"><span class="menu-tile" style="--tile:${tint[iconName] ?? '#8e8e93'}">${icon(iconName)}</span><span class="menu-label">${label}</span>${ok ? icon('chevron', 'menu-chevron') : lockLabel(feature)}</button>`;
    };
    list.innerHTML = [
      '<div class="menu-section-title">City</div>',
      item('resources', 'box', 'Storage'),
      item('market', 'cart', 'Market'),
      item('materials', 'bricks', 'Buy Materials', 'material-shop'),
      item('energy', 'bolt', 'Energy'),
      item('goals', 'target', 'Goals'),
      item('scores', 'chart', 'Scores'),
      item('statistics', 'trend', 'Statistics', 'hq-statistics'),
      item('policies', 'columns', 'Policies', 'hq-policy-panel'),
      '<div class="menu-section-title">Game</div>',
      item('save', 'save', 'Save'),
      item('load', 'folder', 'Load'),
      item('scenarios', 'map', 'Scenarios'),
      item('help', 'help', 'How to Play'),
      item('tutorial', 'education', 'Restart Tutorial'),
      item('main-menu', 'home', 'Main Menu')
    ].join('');
  }

  #menuAction(action, locked) {
    if (locked) {
      this.showHint('Unlocks at a higher level');
      return;
    }
    this.closeSheet('menu-sheet');
    switch (action) {
      case 'resources': this.toggleResourcePanel(); break;
      case 'market': this.openMarketPanel(); break;
      case 'materials': this.openMaterialShop(); break;
      case 'energy': this.openEnergyManagementPanel(); break;
      case 'goals': this.toggleObjectivesPanel(); break;
      case 'scores': this.openScoreSheet('wellbeing'); break;
      case 'statistics': this.openStatisticsPanel(); break;
      case 'policies': this.openSettingsPanel(); break;
      case 'save': this.saveGame(); break;
      case 'load': this.loadGame(); break;
      case 'help': this.toggleHelpModal(); break;
      case 'scenarios': window.scenarioSystem?.showScenarioSelection(); break;
      case 'tutorial': this.restartTutorial(); break;
      case 'main-menu':
        if (confirm('Go back to the main menu? Your city will be saved.')) {
          if (!window.tutorialState?.isActive) window.saveSystem?.saveGame();
          location.reload();
        }
        break;
    }
  }

  toggleResourcePanel() {
    this.toggleSheet('resource-panel', () => this.updateResources(window.resourceManager));
  }

  toggleObjectivesPanel() {
    this.toggleSheet('objectives-panel', () => this.renderObjectives());
  }

  /** Compatibility alias */
  minimizeObjectivesPanel() {
    this.closeSheet('objectives-panel');
  }

  renderObjectives() {
    const content = document.getElementById('objectives-content');
    const gameState = window.gameState;
    const levelUnlocks = window.levelUnlocks;
    if (!content || !gameState || !levelUnlocks) return;

    const info = levelUnlocks.getLevelInfo(gameState.level) || {};
    const goal = levelUnlocks.getNextGoal?.(gameState);
    let html = '';
    const scenario = window.scenarioSystem?.activeScenario;
    if (scenario) {
      const wins = (scenario.winConditions?.label ?? '').split(/s*•s*/).filter(Boolean);
      html += `<div class="goal-card"><h3>${icon('map')}Scenario: ${scenario.title}</h3>`;
      if (wins.length) html += `<div style="font-size:12px;color:var(--muted)">To win:</div><ul>${wins.map((w) => `<li>${w}</li>`).join('')}</ul>`;
      if (scenario.loseConditions?.label) html += `<div style="font-size:12px;color:var(--danger)">You lose if: ${scenario.loseConditions.label}</div>`;
      html += '</div>';
    }
    html += `<div class="goal-card"><h3>${icon('star')}Level ${gameState.level} – ${info.title ?? ''}</h3><div style="color:var(--muted);font-size:13px">${info.description ?? ''}</div></div>`;

    if (goal) {
      const nextInfo = levelUnlocks.getLevelInfo(goal.level) || {};
      const unlocks = Object.entries(BUILDINGS)
        .filter(([type]) => getUnlockLevel(type) === goal.level)
        .map(([, b]) => `${b.emoji} ${b.name}`);
      html += `<div class="goal-card"><h3>${icon('target')}Next: Level ${goal.level} – ${nextInfo.title ?? ''}</h3>`;
      for (const item of goal.items) {
        const pct = Math.max(0, Math.min(100, (item.current / item.target) * 100));
        html += `<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700"><span>${item.emoji} ${item.label}</span><span>${Math.round(item.current)} / ${item.target}</span></div>
          <div class="goal-progress"><div style="width:${pct}%"></div></div>`;
      }
      if (goal.hints?.length) html += `<div style="font-size:12px;color:var(--muted);margin-top:8px">How to get there:</div><ul>${goal.hints.map((h) => `<li>${h}</li>`).join('')}</ul>`;
      if (unlocks.length) html += `<div style="font-size:12px;color:var(--muted);margin-top:8px">Unlocks: ${unlocks.join(', ')}</div>`;
      html += '</div>';
    } else {
      html += `<div class="goal-card"><h3>${icon('trophy')}Highest level reached</h3>Keep every score high and close all material loops.</div>`;
    }
    content.innerHTML = html;
  }

  /**
   * Shows what raises or lowers a score
   * @param {string} index
   */
  openScoreSheet(index = 'wellbeing') {
    this.#scoreIndex = index;
    this.closeAllSheets('score-sheet');
    this.#renderScoreSheet();
    document.getElementById('score-sheet').hidden = false;
    window.tutorialState?.onPlayerAction?.('open-sheet', 'score-sheet');
  }

  #renderScoreSheet() {
    const body = document.getElementById('score-sheet-body');
    const scoring = window.scoringSystem;
    if (!body || !scoring) return;
    const meta = {
      wellbeing: { emoji: 'smile', name: 'Wellbeing', hint: 'Homes with road + power, parks, shops and a reliable power grid make citizens happy.' },
      education: { emoji: 'education', name: 'Education', hint: 'Schools and awareness centers raise education. Upgrading them helps even more.' },
      health: { emoji: 'heart', name: 'Health', hint: 'Hospitals, parks and clean water raise health. Heavy industry, waste and pollution lower it.' },
      sustainability: { emoji: 'leaf', name: 'Sustainability', hint: 'Clean energy, recycling centers, sorting plants and actually recycling waste raise it. Factories lower it.' },
      pollution: { emoji: 'factory', name: 'Pollution', hint: 'Waste that is not recycled leaks into the city. Recycle, sort and burn waste for energy to bring it down.' }
    };
    const index = meta[this.#scoreIndex] ? this.#scoreIndex : 'wellbeing';
    const m = meta[index];
    const tabs = ['wellbeing', 'education', 'health', 'sustainability']
      .map((key) => `<button class="build-tab ${key === index ? 'active' : ''}" data-score-tab="${key}">${icon(meta[key].emoji)}<span>${meta[key].name}</span></button>`)
      .join('');

    let html = `<div class="score-tabs">${tabs}</div>`;
    if (index === 'pollution') {
      const value = Math.round(window.globalPollution?.totalPollution || 0);
      html += `<div class="score-big">${icon(m.emoji)}${value}</div><p class="score-hint">${m.hint}</p>`;
    } else {
      const value = Math.round(scoring[index] ?? 0);
      const target = Math.round(scoring.targets?.[index] ?? value);
      const trend = target > value ? `rising to ${target}` : target < value ? `falling to ${target}` : 'stable';
      html += `<div class="score-big" style="color:${ScoringSystem.getScoreColor(value)}">${icon(m.emoji)}${value}</div>
        <div style="color:var(--muted);font-size:13px;margin-bottom:8px">${m.name} is ${trend}</div>`;
      for (const row of scoring.breakdown?.[index] ?? []) {
        const cls = row.value >= 0 ? 'pos' : 'neg';
        html += `<div class="score-row"><span>${row.label}</span><span class="${cls}">${row.value > 0 && row.label !== 'Base' ? '+' : ''}${row.value}</span></div>`;
      }
      html += `<p class="score-hint">${icon('bulb')}${m.hint}</p>`;
      html += `<p class="score-hint">${icon('star')}Management score: <b>${Math.round(scoring.managementScore)}</b> (grows over time when all scores are high)</p>`;
    }
    body.innerHTML = html;
  }

  // ───────────────────────────── Inspector ─────────────────────────────

  /**
   * Shows the selected building (or hides the inspector)
   * @param {SimObject | null} object
   */
  updateInfoPanel(object) {
    const panel = document.getElementById('info-panel');
    const content = document.getElementById('info-content');
    if (!panel || !content) return;

    if (!object) {
      panel.hidden = true;
      content.innerHTML = '';
      this.#inspected = null;
      this.#applyHighlights();
      return;
    }

    const isNew = this.#inspected !== object;
    if (!isNew) {
      // Don't rebuild while the player is using a control inside or confirming a demolish
      const active = document.activeElement;
      if (active && content.contains(active) && active.matches('input, select, textarea')) return;
      if (performance.now() < this.#demolishArmedUntil) return;
    }

    this.#inspected = object;
    const scroll = content.scrollTop;
    const info = getBuildingInfo(object.type);
    const title = object.isPlayerHouse ? 'City Hall' : (info?.name ?? getBuildingName(object.type));
    const thumb = object.isPlayerHouse ? 'residential' : object.type;
    document.getElementById('info-title').innerHTML = `<span class="info-thumb"><img src="/images/buildings/${thumb}.webp" alt=""></span><span>${title}</span>`;

    let html = '';
    const status = object.getStatusInfo?.();
    if (status) {
      html += `<div class="info-status ${status.ok ? '' : 'bad'}">${icon(status.ok ? 'check-circle' : 'warning')}<span>${stripEmoji(status.text)}</span></div>`;
    }
    if (info?.description && !object.isPlayerHouse) {
      html += `<div style="font-size:13px;color:var(--muted);margin-bottom:6px">${info.description}</div>`;
    }
    html += object.toHTML?.() ?? '';
    if (!object.isPlayerHouse && window.game?.city) {
      const refund = window.game.city.getDemolishRefund(object.x, object.y);
      html += `<div class="inspector-actions"><button class="danger" data-action="demolish">${icon('trash')}Demolish${refund ? ` (+${formatMoney(refund)})` : ''}</button></div>`;
    }
    content.innerHTML = html;

    if (isNew) {
      this.closeAllSheets('info-panel');
      content.scrollTop = 0;
    } else {
      content.scrollTop = scroll;
    }
    panel.hidden = false;
    this.#applyHighlights();
  }

  /** Compatibility no-op (player house buttons use inline handlers) */
  attachPlayerHouseButtonListeners() {}

  #inspectorDemolish(button) {
    const object = this.#inspected;
    const game = window.game;
    if (!object || !game?.city) return;
    if (button.dataset.armed !== '1') {
      button.dataset.armed = '1';
      button.innerHTML = `${icon('warning')}Tap again to demolish`;
      this.#demolishArmedUntil = performance.now() + 3000;
      setTimeout(() => {
        if (button.isConnected && button.dataset.armed === '1') {
          button.dataset.armed = '';
          button.innerHTML = `${icon('trash')}Demolish`;
        }
      }, 3000);
      return;
    }
    this.#demolishArmedUntil = 0;
    const name = getBuildingName(object.type);
    const result = game.city.bulldoze(object.x, object.y);
    if (result.ok) {
      game.selectObject(null);
      game.shadowsDirty = true;
      game.calculateScoresNow();
      this.showHint(`Demolished ${name}${result.refund ? ` · +${formatMoney(result.refund)}` : ''}`);
    } else if (result.message) {
      this.showNotification('Can’t demolish', result.message, 'warning');
    }
  }

  getBuildingDisplayName(type) {
    return getBuildingName(type);
  }

  /** Energy produced in the last tick */
  calculateEnergyProduction() {
    return Math.round(window.game?.city?.energyStats?.produced ?? 0);
  }

  /** Energy needed by all connected buildings */
  calculateEnergyConsumption() {
    return Math.round(window.game?.city?.energyStats?.demand ?? 0);
  }

  // ───────────────────────────── Floating panels ─────────────────────────────

  getOrCreatePanel(id, title) {
    for (const sheetId of GameUI.SHEETS) {
      const sheet = document.getElementById(sheetId);
      if (sheet) sheet.hidden = true;
    }
    if (window.innerWidth <= 768 && window.game?.selectedObject) window.game.selectObject(null);

    let panel = document.getElementById(id);
    if (!panel) {
      panel = document.createElement('div');
      panel.id = id;
      panel.className = 'floating-panel';
      panel.style.display = 'none';
      document.getElementById('ui').appendChild(panel);
    }

    let header = panel.querySelector('.panel-header');
    if (!header) {
      header = document.createElement('div');
      header.className = 'panel-header';
      panel.insertBefore(header, panel.firstChild);
    }
    header.innerHTML = `<span>${title}</span><button class="panel-close" title="Close" onclick="ui.closePanel('${id}')">✕</button>`;
    this.#renderToolState();
    window.tutorialState?.onPlayerAction?.('open-panel', id);
    return panel;
  }

  closePanel(panelId) {
    const panel = document.getElementById(panelId);
    if (panel) panel.style.display = 'none';
  }

  closeAllPanels() {
    document.querySelectorAll('.floating-panel').forEach((panel) => {
      panel.style.display = 'none';
    });
  }

  /** Panels are positioned by CSS now (sheet on phones, card on desktop) */
  initPanelDrag() {}

  /** Compatibility no-op */
  initResourcePanelDrag() {}

  // ───────────────────────────── Notifications ─────────────────────────────

  /**
   * Shows a toast. Identical messages within a few seconds are merged.
   * @param {string} title
   * @param {string} message
   * @param {'info'|'success'|'warning'|'error'} type
   */
  showNotification(title, message = '', type = 'info') {
    const key = `${title}|${message}`;
    const now = performance.now();
    if ((this.#recentToasts.get(key) ?? -Infinity) > now - 4000) return;
    this.#recentToasts.set(key, now);
    if (this.#recentToasts.size > 50) this.#recentToasts.clear();
    const toastIcon = { success: 'check-circle', warning: 'warning', error: 'error', info: 'info' }[type] ?? 'info';
    this.#pushToast(`${icon(toastIcon, 'toast-icon')}<div class="toast-body"><b>${stripEmoji(String(title ?? ''))}</b>${message ? `<span>${stripEmoji(String(message))}</span>` : ''}</div>`, type, type === 'error' ? 4500 : 3500);
  }

  /**
   * Small, short-lived message
   * @param {string} text
   */
  showHint(text) {
    const key = `hint|${text}`;
    const now = performance.now();
    if ((this.#recentToasts.get(key) ?? -Infinity) > now - 1200) return;
    this.#recentToasts.set(key, now);
    this.#pushToast(`<div class="toast-body"><span>${stripEmoji(String(text))}</span></div>`, "hint", 1800);
  }

  #pushToast(html, type, duration) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = html;
    toast.addEventListener('click', () => this.#dismissToast(toast));
    container.appendChild(toast);
    while (container.children.length > 3) container.firstElementChild.remove();
    setTimeout(() => this.#dismissToast(toast), duration);
  }

  #dismissToast(toast) {
    if (!toast.isConnected || toast.classList.contains('leaving')) return;
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 260);
  }

  // ───────────────────────────── Help, save, level up ─────────────────────────────

  toggleHelpModal() {
    const modal = document.getElementById('help-modal');
    if (!modal) return;
    const opening = modal.style.display === 'none' || modal.style.display === '';
    modal.style.display = opening ? 'flex' : 'none';
    if (opening) {
      this.#pausedBeforeHelp = this.isPaused;
      this.setPaused(true);
    } else {
      this.setPaused(this.#pausedBeforeHelp);
    }
  }

  toggleScenarioObjectives() {
    const body = document.getElementById('scenario-objectives-body');
    const arrow = document.getElementById('scenario-objectives-toggle');
    if (!body) return;
    const hidden = body.style.display === 'none';
    body.style.display = hidden ? '' : 'none';
    if (arrow) arrow.textContent = hidden ? '▼' : '▲';
  }

  loadGame() {
    if (!window.saveSystem?.hasSaveData()) {
      this.showNotification('Nothing to load', 'There is no saved city yet.', 'info');
      return;
    }
    if (!confirm('Load your saved city? Progress since the last save will be lost.')) return;
    sessionStorage.setItem('circularworld-autocontinue', '1');
    location.reload();
  }

  onLevelUp(newLevel, oldLevel) {
    if (!document.getElementById('build-menu')?.hidden) this.renderBuildMenu();
    this.updateGameState(window.gameState);
    this.showLevelUpModal(newLevel);
  }

  /** Compatibility: the build menu shows locks itself */
  updateToolbarVisibility() {
    if (!document.getElementById('build-menu')?.hidden) this.renderBuildMenu();
  }

  // ───────────────────────────── Tutorial ─────────────────────────────

  showTutorialPanel() {
    const panel = document.getElementById('tutorial-panel');
    if (panel) panel.hidden = false;
    document.body.classList.add('tutorial-on');
  }

  hideTutorialPanel() {
    const panel = document.getElementById('tutorial-panel');
    if (panel) panel.hidden = true;
    document.body.classList.remove('tutorial-on');
    this.setTutorialHighlight([]);
    this.updateGameState(window.gameState);
  }

  toggleTutorialMinimize(force) {
    const panel = document.getElementById('tutorial-panel');
    if (!panel) return;
    const collapsed = force ?? !panel.classList.contains('collapsed');
    panel.classList.toggle('collapsed', collapsed);
    const button = document.getElementById('tutorial-collapse-btn');
    if (button) button.textContent = collapsed ? '+' : '–';
  }

  /**
   * @param {{ title: string, text: string, task?: string, button?: string, check?: Function, highlight?: string[] }} step
   * @param {number} index
   * @param {number} total
   */
  updateTutorialPanel(step, index = 0, total = 1) {
    if (!step) return;
    const $ = (id) => document.getElementById(id);
    $('tutorial-step-count').textContent = `Tutorial · step ${index + 1} of ${total}`;
    $('tutorial-progress-bar').style.width = `${Math.round((index / Math.max(1, total - 1)) * 100)}%`;
    $('tutorial-title').textContent = stripEmoji(step.title);
    $('tutorial-text').innerHTML = step.text;
    const task = $('tutorial-task');
    task.innerHTML = step.task ? `${icon('arrow')}<span>${stripEmoji(step.task)}</span>` : '';
    task.classList.remove('done');
    const next = $('tutorial-next-btn');
    next.hidden = !!step.check;
    next.textContent = step.button || 'Next';
    this.toggleTutorialMinimize(false);
    this.showTutorialPanel();
    this.setTutorialHighlight(step.highlight || []);
  }

  /**
   * Marks the current tutorial task as done
   */
  setTutorialTaskDone() {
    const task = document.getElementById('tutorial-task');
    if (task && task.textContent) {
      task.classList.add('done');
      task.querySelector('.icon')?.replaceWith(document.createRange().createContextualFragment(icon('check-circle')));
    }
  }

  /**
   * Shows a small hint under the tutorial task (null hides it)
   * @param {string | null} text
   */
  setTutorialHint(text) {
    const element = document.getElementById('tutorial-hint');
    if (!element) return;
    element.innerHTML = text ? `${icon('bulb')}<span>${stripEmoji(text)}</span>` : '';
    element.hidden = !text;
  }

  /**
   * Pulses the given elements
   * @param {string[]} selectors
   */
  setTutorialHighlight(selectors) {
    this.#highlightSelectors = selectors || [];
    this.#applyHighlights();
  }

  #applyHighlights() {
    document.querySelectorAll('.tutorial-highlight').forEach((el) => el.classList.remove('tutorial-highlight'));
    for (const selector of this.#highlightSelectors) {
      document.querySelectorAll(selector).forEach((el) => el.classList.add('tutorial-highlight'));
    }
  }

  nextTutorialStep() {
    window.tutorialState?.next();
  }

  restartTutorial() {
    if (!confirm('Restart the tutorial? Your city stays as it is.')) return;
    this.closeAllSheets();
    window.tutorialState?.start();
  }

  /** The tutorial guides instead of locking buttons */
  lockToolbar() {}

  unlockToolbar() {}

}

window.ui = new GameUI();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => window.ui.init());
} else {
  window.ui.init();
}
