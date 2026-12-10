/**
 * Save/Load System - Handles game state persistence using localStorage
 */

// Import createBuilding for reconstruction
import { createBuilding } from './sim/buildings/buildingFactory.js';
import { getBuildCost } from './buildCatalog.js';

const SAVE_KEY = 'circularWorld_save';

/**
 * Serialize game state to JSON
 */
export function saveGame() {
  try {
    if (!window.gameState || !window.resourceManager || !window.game || !window.game.city) {
      console.error('Cannot save: Game not initialized');
      return false;
    }

    const saveData = {
      version: '1.0',
      timestamp: Date.now(),
      
      // Game State
      gameState: {
        money: window.gameState.money,
        energy: window.gameState.energy,
        level: window.gameState.level,
        xp: window.gameState.xp,
        circularScore: window.gameState.circularScore,
        scenarioId: window.gameState.scenarioId,
        scenarioActive: window.gameState.scenarioActive
      },
      
      // Resources
      resources: { ...window.resourceManager.resources },
      
      // City
      city: {
        name: window.game.city.cityName || window.game.city.name || 'My City',
        size: window.game.city.size,
        simTime: window.game.city.simTime,
        buildings: []
      },
      
      // City Policies
      cityPolicies: window.cityPolicies ? {
        recyclingPriority: window.cityPolicies.recyclingPriority,
        energyPolicy: window.cityPolicies.energyPolicy,
        productionEnvironmentBalance: window.cityPolicies.productionEnvironmentBalance,
        productionMode: window.cityPolicies.productionMode,
        salesPolicy: window.cityPolicies.salesPolicy,
        taxPolicy: window.cityPolicies.taxPolicy,
        workforceDistribution: { ...window.cityPolicies.workforceDistribution },
        energyTradeMode: window.cityPolicies.energyTradeMode,
        autoSave: window.cityPolicies.autoSave,
        autoSaveInterval: window.cityPolicies.autoSaveInterval
      } : null,
      
      // Scores (so a loaded city doesn't start from zero again)
      scores: window.scoringSystem ? {
        wellbeing: window.scoringSystem.wellbeing,
        education: window.scoringSystem.education,
        health: window.scoringSystem.health,
        sustainability: window.scoringSystem.sustainability,
        managementScore: window.scoringSystem.managementScore,
        bonuses: { ...(window.scoringSystem.bonuses || {}) }
      } : null,

      // Tutorial State
      tutorialState: window.tutorialState ? {
        isActive: window.tutorialState.isActive,
        currentStep: window.tutorialState.currentStep,
        completedSteps: Array.from(window.tutorialState.completedSteps || [])
      } : null
    };

    // Serialize all buildings
    for (let x = 0; x < window.game.city.size; x++) {
      for (let y = 0; y < window.game.city.size; y++) {
        const tile = window.game.city.getTile(x, y);
        if (tile && tile.building) {
          const building = tile.building;
          
          // Get building data
          const buildingData = {
            x: x,
            y: y,
            type: building.type,
            level: building.level || 1,
            name: building.name || null,
            buildCost: building.buildCost ?? null
          };
          
          // Add building-specific data
          if (building.type === 'factory' || building.type === 'textile-factory' || 
              building.type === 'technology-factory' || building.type === 'steel-factory' || 
              building.type === 'automotive-factory') {
            // Factory specific
            buildingData.style = building.style;
          } else if (building.type === 'residential' || building.type === 'commercial' || 
                     building.type === 'industrial') {
            // Zone specific
            buildingData.style = building.style;
            buildingData.developmentState = building.development ? building.development.state : null;
            buildingData.developmentLevel = building.development ? building.development.level : 1;
            buildingData.isPlayerHouse = building.isPlayerHouse || false;
            
            // Commercial zone inventory
            if (building.type === 'commercial' && building.inventory) {
              buildingData.inventory = { ...building.inventory };
            }
          } else if (building.type === 'farming') {
            // Farming area
            buildingData.developmentState = building.development ? building.development.state : null;
            buildingData.developmentLevel = building.development ? building.development.level : 1;
          }
          
          saveData.city.buildings.push(buildingData);
        }
      }
    }

    // Save to localStorage
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    return true;
  } catch (error) {
    console.error('Error saving game:', error);
    return false;
  }
}

/**
 * Load game state from JSON
 */
export function loadGame() {
  try {
    const saveDataStr = localStorage.getItem(SAVE_KEY);
    if (!saveDataStr) {
      return false;
    }

    const saveData = JSON.parse(saveDataStr);
    
    if (!saveData || !saveData.gameState || !saveData.resources || !saveData.city) {
      console.error('Invalid save data');
      return false;
    }

    // Restore GameState
    if (window.gameState) {
      window.gameState.money = saveData.gameState.money ?? 500000;
      window.gameState.energy = saveData.gameState.energy ?? 0;
      window.gameState.level = saveData.gameState.level ?? 1;
      window.gameState.xp = saveData.gameState.xp ?? 0;
      window.gameState.circularScore = saveData.gameState.circularScore ?? 0;
      window.gameState.scenarioId = saveData.gameState.scenarioId || null;
      window.gameState.scenarioActive = saveData.gameState.scenarioActive || false;
      window.gameState.updateUI();
    }

    // Restore Resources
    if (window.resourceManager) {
      // Resource types added after the save was made keep their default amount
      window.resourceManager.resources = { ...window.resourceManager.resources, ...saveData.resources };
      window.resourceManager.updateUI();
    }

    // Restore City Policies
    if (window.cityPolicies && saveData.cityPolicies) {
      window.cityPolicies.recyclingPriority = saveData.cityPolicies.recyclingPriority || 50;
      window.cityPolicies.energyPolicy = saveData.cityPolicies.energyPolicy || 'balanced';
      window.cityPolicies.productionEnvironmentBalance = saveData.cityPolicies.productionEnvironmentBalance || 50;
      window.cityPolicies.productionMode = saveData.cityPolicies.productionMode || 'balanced';
      window.cityPolicies.salesPolicy = saveData.cityPolicies.salesPolicy || 'auto';
      window.cityPolicies.taxPolicy = saveData.cityPolicies.taxPolicy || 'medium';
      window.cityPolicies.workforceDistribution = saveData.cityPolicies.workforceDistribution || {
        factories: 60,
        recycling: 20,
        commercial: 20
      };
      window.cityPolicies.energyTradeMode = saveData.cityPolicies.energyTradeMode || 'none';
      window.cityPolicies.autoSave = saveData.cityPolicies.autoSave !== undefined ? saveData.cityPolicies.autoSave : true;
      window.cityPolicies.autoSaveInterval = saveData.cityPolicies.autoSaveInterval || 30;
    }

    // Restore scores
    if (saveData.scores && window.scoringSystem) {
      for (const index of ['wellbeing', 'education', 'health', 'sustainability']) {
        const value = Number(saveData.scores[index]);
        if (Number.isFinite(value)) {
          window.scoringSystem[index] = value;
          window.scoringSystem.targets[index] = value;
          if (window.gameState) window.gameState[index] = value;
        }
      }
      window.scoringSystem.managementScore = Number(saveData.scores.managementScore) || 0;
      if (saveData.scores.bonuses) window.scoringSystem.bonuses = { ...window.scoringSystem.bonuses, ...saveData.scores.bonuses };
    }

    // Restore the tutorial (it only runs on level 1)
    const level = saveData.gameState?.level || 1;
    if (window.tutorialState) {
      if (level === 1 && saveData.tutorialState?.isActive) {
        window.tutorialState.restore(saveData.tutorialState.currentStep || 0);
      } else {
        window.tutorialState.stop();
      }
    }

    // Return save data for city reconstruction
    return saveData;
  } catch (error) {
    console.error('Error loading game:', error);
    return false;
  }
}

/**
 * Check if save data exists
 */
export function hasSaveData() {
  return localStorage.getItem(SAVE_KEY) !== null;
}

/**
 * Delete save data
 */
export function deleteSave() {
  localStorage.removeItem(SAVE_KEY);
}

/**
 * Reconstruct city from save data
 * This should be called after creating a new City object
 */
export function reconstructCity(saveData, city) {
  if (!saveData || !saveData.city || !city) {
    return false;
  }

  try {
    if (saveData.city.name) {
      city.name = saveData.city.name;
      if (window.game) window.game.cityName = saveData.city.name;
    }
    if (saveData.city.simTime) {
      city.simTime = saveData.city.simTime;
    }

    const placed = [];
    for (const buildingData of saveData.city.buildings ?? []) {
      try {
        const tile = city.getTile(buildingData.x, buildingData.y);
        if (!tile || tile.building) continue;

        const building = createBuilding(buildingData.x, buildingData.y, buildingData.type);
        if (!building) {
          console.warn(`Unknown building in save: ${buildingData.type}`);
          continue;
        }

        if (buildingData.level) building.level = buildingData.level;
        if (buildingData.name) building.name = buildingData.name;
        building.buildCost = buildingData.buildCost ?? getBuildCost(building.type);

        if (building.development && buildingData.developmentState) {
          building.development.state = buildingData.developmentState;
          building.development.level = buildingData.developmentLevel || 1;
        }
        if (buildingData.isPlayerHouse) {
          building.isPlayerHouse = true;
        }
        if (building.type === 'commercial' && buildingData.inventory && building.inventory) {
          building.inventory = { ...buildingData.inventory };
        }

        tile.setBuilding(building);
        placed.push(building);
      } catch (error) {
        console.error(`Error restoring building at (${buildingData.x}, ${buildingData.y}):`, error);
      }
    }

    // Draw once every building exists (roads pick their shape from their neighbours)
    for (const building of placed) {
      try {
        // The tile hides its grass under roads and draws the building
        city.getTile(building.x, building.y)?.refreshView(city);
        if (building.type === 'road') city.vehicleGraph?.updateTile(building.x, building.y, building);
      } catch (error) {
        console.error(`Error drawing ${building.type} at (${building.x}, ${building.y}):`, error);
      }
    }

    return true;
  } catch (error) {
    console.error('Error reconstructing city:', error);
    return false;
  }
}

/**
 * Short description of the saved city (for the welcome screen)
 * @returns {{ cityName: string, level: number, money: number, timestamp: number | null } | null}
 */
export function getSaveSummary() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!data?.city) return null;
    return {
      cityName: data.city.name || 'My City',
      level: data.gameState?.level ?? 1,
      money: data.gameState?.money ?? 0,
      timestamp: data.timestamp ?? null
    };
  } catch {
    return null;
  }
}

// Export functions to window for global access
window.saveSystem = {
  saveGame,
  loadGame,
  hasSaveData,
  deleteSave,
  reconstructCity,
  getSaveSummary
};

