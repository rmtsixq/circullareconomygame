import * as THREE from 'three';
import { BuildingType } from './buildings/buildingType.js';
import { createBuilding } from './buildings/buildingFactory.js';
import { Tile } from './tile.js';
import { VehicleGraph } from './vehicles/vehicleGraph.js';
import {
  getBuildCost,
  getBuildingName,
  getUnlockLevel,
  isBuildingUnlocked,
  formatMoney
} from '../buildCatalog.js';

/** Maximum energy that can be stored between ticks */
export const BATTERY_CAPACITY = 200;

/** Share of the construction cost returned when demolishing */
export const DEMOLISH_REFUND = 0.5;

/** Which energy-priority group a building type belongs to */
const ENERGY_GROUPS = {
  'residential': 'residential',
  'school': 'residential',
  'hospital': 'residential',
  'awareness-center': 'residential',
  'park': 'residential',
  'recycling-center': 'recycling',
  'mrf': 'recycling',
  'water-treatment': 'recycling',
  'waste-to-energy': 'recycling',
  'commercial': 'commercial',
  'textile-factory': 'factories',
  'technology-factory': 'factories',
  'steel-factory': 'factories',
  'automotive-factory': 'factories',
  'farming': 'factories'
};

const DEFAULT_ENERGY_PRIORITY = ['residential', 'recycling', 'commercial', 'factories'];

const XP_REWARDS = {
  'residential': 2,
  'commercial': 3,
  'textile-factory': 5,
  'technology-factory': 8,
  'steel-factory': 10,
  'automotive-factory': 15,
  'recycling-center': 5,
  'solar-panel': 3,
  'wind-turbine': 4,
  'hydro-plant': 6,
  'farming': 4
};

export class City extends THREE.Group {
  /**
   * Separate group for organizing debug meshes so they aren't included
   * in raycasting checks
   * @type {THREE.Group}
   */
  debugMeshes = new THREE.Group();
  /**
   * Root node for all scene objects
   * @type {THREE.Group}
   */
  root = new THREE.Group();
  /**
   * The size of the city in tiles
   * @type {number}
   */
  size = 16;
  /**
   * The current simulation time
   */
  simTime = 0;
  /**
   * 2D array of tiles that make up the city
   * @type {Tile[][]}
   */
  tiles = [];
  /**
   * @type {VehicleGraph}
   */
  vehicleGraph;
  /**
   * Energy statistics of the last tick
   */
  energyStats = { produced: 0, demand: 0, supplied: 0, stored: 0, unpowered: 0, capacity: BATTERY_CAPACITY };

  constructor(size, name = 'My City') {
    super();

    this.name = name;
    this.size = size;

    this.add(this.debugMeshes);
    this.add(this.root);

    this.tiles = [];
    for (let x = 0; x < this.size; x++) {
      const column = [];
      for (let y = 0; y < this.size; y++) {
        const tile = new Tile(x, y);
        tile.refreshView(this);
        this.root.add(tile);
        column.push(tile);
      }
      this.tiles.push(column);
    }

    this.vehicleGraph = new VehicleGraph(this.size);
    this.debugMeshes.add(this.vehicleGraph);
  }

  /**
   * The total population of the city
   * @type {number}
   */
  get population() {
    let population = 0;
    this.forEachBuilding((building) => {
      population += building.residents?.count ?? 0;
    });
    return population;
  }

  /**
   * Returns the tile at the coordinates or `null` if out of bounds
   * @param {number} x
   * @param {number} y
   * @returns {Tile | null}
   */
  getTile(x, y) {
    if (x === undefined || y === undefined ||
      x < 0 || y < 0 ||
      x >= this.size || y >= this.size) {
      return null;
    }
    return this.tiles[x][y];
  }

  /**
   * Calls `callback` for every building in the city
   * @param {(building: any, tile: Tile) => void} callback
   */
  forEachBuilding(callback) {
    for (let x = 0; x < this.size; x++) {
      for (let y = 0; y < this.size; y++) {
        const tile = this.tiles[x][y];
        if (tile.building) callback(tile.building, tile);
      }
    }
  }

  /**
   * Step the simulation forward
   * @param {number} steps Number of steps to simulate
   * @param {number} currentTick Current simulation tick
   */
  simulate(steps = 1, currentTick = 0) {
    for (let step = 0; step < steps; step++) {
      // 1. Hand out the energy produced last tick (plus the battery)
      this.#distributeEnergy();

      // 2. Simulate every building (producers add energy for the next tick)
      if (window.gameState) window.gameState.energyProducedThisTick = 0;
      for (let x = 0; x < this.size; x++) {
        for (let y = 0; y < this.size; y++) {
          const tile = this.tiles[x][y];
          if (tile.building) {
            try {
              tile.building.simulate(this, currentTick);
            } catch (error) {
              console.error(`Simulation error in ${tile.building.type} at ${x},${y}`, error);
            }
          } else {
            tile.simulate(this);
          }
        }
      }
      this.energyStats.produced = window.gameState?.energyProducedThisTick ?? 0;
    }
    this.simTime++;
  }

  /**
   * Group used for the energy priority of a building
   * @param {any} building
   */
  #energyRank(building, order) {
    if (building.isPlayerHouse) return -1;
    const group = ENERGY_GROUPS[building.type] ?? 'factories';
    const index = order.indexOf(group);
    return index === -1 ? order.length : index;
  }

  /**
   * Allocates the available energy to consumers in priority order.
   * Buildings that don't get their full demand are unpowered this tick.
   */
  #distributeEnergy() {
    const gameState = window.gameState;
    if (!gameState) return;

    const policyOrder = window.cityPolicies?.energyCrisisPriority;
    const order = Array.isArray(policyOrder) && policyOrder.length ? policyOrder : DEFAULT_ENERGY_PRIORITY;

    const consumers = [];
    this.forEachBuilding((building) => {
      if (!building.power) return;
      // Abandoned buildings and buildings without a road connection don't use power
      if (building.development?.state === 'abandoned' || building.roadAccess?.value === false) {
        building.power.supplied = 0;
        return;
      }
      if (building.power.required > 0) {
        consumers.push(building);
      } else {
        building.power.supplied = 0;
      }
    });

    consumers.sort((a, b) => this.#energyRank(a, order) - this.#energyRank(b, order));

    let available = Math.max(0, gameState.energy || 0);
    let demand = 0;
    let supplied = 0;
    let unpowered = 0;

    for (const building of consumers) {
      const need = building.power.required;
      demand += need;
      if (available >= need) {
        available -= need;
        supplied += need;
        building.power.supplied = need;
      } else {
        building.power.supplied = 0;
        unpowered++;
      }
    }

    gameState.energy = Math.min(available, BATTERY_CAPACITY);
    this.energyStats.demand = demand;
    this.energyStats.supplied = supplied;
    this.energyStats.unpowered = unpowered;
    this.energyStats.stored = gameState.energy;
  }

  /**
   * Checks whether a building can be placed
   * @param {number} x
   * @param {number} y
   * @param {string} buildingType
   * @param {{ skipTutorialCheck?: boolean, free?: boolean }} options
   * @returns {{ ok: boolean, reason?: string, message?: string, cost: number }}
   */
  canPlaceBuilding(x, y, buildingType, options = {}) {
    const tile = this.getTile(x, y);
    const cost = options.free ? 0 : getBuildCost(buildingType);
    const name = getBuildingName(buildingType);

    if (!tile) {
      return { ok: false, reason: 'out-of-bounds', message: 'Outside the city.', cost };
    }
    if (tile.building) {
      return { ok: false, reason: 'occupied', message: 'This tile is already used. Demolish first.', cost };
    }
    if (!options.skipTutorialCheck && window.tutorialState?.isActive &&
      !window.tutorialState.isActionAllowed(buildingType)) {
      return { ok: false, reason: 'tutorial', message: 'Follow the tutorial step first.', cost };
    }
    if (!options.skipTutorialCheck && !isBuildingUnlocked(buildingType)) {
      return { ok: false, reason: 'locked', message: `${name} unlocks at Level ${getUnlockLevel(buildingType)}.`, cost };
    }
    if (window.gameState && cost > 0 && window.gameState.money < cost) {
      return {
        ok: false,
        reason: 'money',
        message: `${name} costs ${formatMoney(cost)}. You have ${formatMoney(window.gameState.money)}.`,
        cost
      };
    }
    return { ok: true, cost };
  }

  /**
   * Places a building at the specified coordinates
   * @param {number} x
   * @param {number} y
   * @param {string} buildingType
   * @param {boolean | { skipTutorialCheck?: boolean, free?: boolean, silent?: boolean }} options
   * @returns {{ ok: boolean, reason?: string, message?: string, cost: number, building?: any }}
   */
  placeBuilding(x, y, buildingType, options = {}) {
    // Backwards compatibility: placeBuilding(x, y, type, true)
    if (typeof options === 'boolean') {
      options = { skipTutorialCheck: options, free: options };
    }

    const check = this.canPlaceBuilding(x, y, buildingType, options);
    if (!check.ok) {
      if (!options.silent && check.reason !== 'occupied') {
        window.ui?.showNotification(
          check.reason === 'money' ? '💰 Not enough money' : '🔒 Not available',
          check.message,
          check.reason === 'money' ? 'error' : 'warning'
        );
      }
      return check;
    }

    const building = createBuilding(x, y, buildingType);
    if (!building) {
      return { ok: false, reason: 'unknown', message: `Unknown building: ${buildingType}`, cost: 0 };
    }

    if (check.cost > 0 && window.gameState && !window.gameState.spendMoney(check.cost)) {
      return { ok: false, reason: 'money', message: 'Not enough money.', cost: check.cost };
    }

    const tile = this.getTile(x, y);
    building.buildCost = options.free ? getBuildCost(buildingType) : check.cost;
    tile.setBuilding(building);
    tile.refreshView(this);

    if (window.gameState && buildingType !== BuildingType.road && !options.free) {
      window.gameState.addXP(XP_REWARDS[buildingType] || 1);
    }

    this.#refreshNeighbors(x, y);

    if (building.type === BuildingType.road) {
      this.vehicleGraph.updateTile(x, y, building);
    }

    window.tutorialState?.onPlayerAction?.('build', buildingType, building);

    return { ok: true, cost: check.cost, building };
  }

  /**
   * Refund the player would get for demolishing the building on a tile
   * @param {number} x
   * @param {number} y
   */
  getDemolishRefund(x, y) {
    const building = this.getTile(x, y)?.building;
    if (!building) return 0;
    const cost = building.buildCost ?? getBuildCost(building.type);
    return Math.floor(cost * DEMOLISH_REFUND);
  }

  /**
   * Bulldozes the building at the specified coordinates
   * @param {number} x
   * @param {number} y
   * @returns {{ ok: boolean, refund?: number, message?: string }}
   */
  bulldoze(x, y) {
    const tile = this.getTile(x, y);
    if (!tile || !tile.building) {
      return { ok: false, message: 'Nothing to demolish here.' };
    }

    const building = tile.building;
    if (building.isPlayerHouse) {
      return { ok: false, message: 'Your City Hall cannot be demolished.' };
    }

    const refund = this.getDemolishRefund(x, y);

    if (building.type === BuildingType.road) {
      this.vehicleGraph.updateTile(x, y, null);
    }

    // setBuilding(null) disposes the old building
    tile.setBuilding(null);
    tile.refreshView(this);
    this.#refreshNeighbors(x, y);

    if (refund > 0 && window.gameState) {
      window.gameState.money += refund;
    }

    window.tutorialState?.onPlayerAction?.('bulldoze', building.type, null);

    return { ok: true, refund };
  }

  #refreshNeighbors(x, y) {
    this.getTile(x - 1, y)?.refreshView(this);
    this.getTile(x + 1, y)?.refreshView(this);
    this.getTile(x, y - 1)?.refreshView(this);
    this.getTile(x, y + 1)?.refreshView(this);
  }

  draw() {
    this.vehicleGraph.updateVehicles();
  }

  /**
   * True if the two tiles are connected through roads
   * (a building counts as connected when a road is next to it)
   * @param {{x:number,y:number}} a
   * @param {{x:number,y:number}} b
   */
  areConnectedByRoad(a, b) {
    const isRoad = (tile) => tile?.building?.type === BuildingType.road;
    const startRoads = this.getTileNeighbors(a.x, a.y).filter(isRoad);
    if (isRoad(this.getTile(a.x, a.y))) startRoads.push(this.getTile(a.x, a.y));
    const targets = new Set(this.getTileNeighbors(b.x, b.y).filter(isRoad).map((t) => t.id));
    if (isRoad(this.getTile(b.x, b.y))) targets.add(this.getTile(b.x, b.y).id);
    if (startRoads.length === 0 || targets.size === 0) return false;

    const visited = new Set();
    const queue = [...startRoads];
    while (queue.length > 0) {
      const tile = queue.shift();
      if (visited.has(tile.id)) continue;
      visited.add(tile.id);
      if (targets.has(tile.id)) return true;
      for (const n of this.getTileNeighbors(tile.x, tile.y)) {
        if (isRoad(n) && !visited.has(n.id)) queue.push(n);
      }
    }
    return false;
  }

  /**
   * Finds the first tile where the criteria are true
   * @param {{x: number, y: number}} start The starting coordinates of the search
   * @param {(Tile) => (boolean)} filter Called for each tile until it returns true
   * @param {number} maxDistance The maximum distance to search from the starting tile
   * @returns {Tile | null}
   */
  findTile(start, filter, maxDistance) {
    const startTile = this.getTile(start.x, start.y);
    if (!startTile) return null;
    const visited = new Set();
    const tilesToSearch = [startTile];

    while (tilesToSearch.length > 0) {
      const tile = tilesToSearch.shift();

      if (visited.has(tile.id)) continue;
      visited.add(tile.id);

      const distance = startTile.distanceTo(tile);
      if (distance > maxDistance) continue;

      tilesToSearch.push(...this.getTileNeighbors(tile.x, tile.y));

      if (filter(tile)) {
        return tile;
      }
    }

    return null;
  }

  /**
   * Finds and returns the neighbors of this tile
   * @param {number} x
   * @param {number} y
   */
  getTileNeighbors(x, y) {
    const neighbors = [];
    if (x > 0) neighbors.push(this.getTile(x - 1, y));
    if (x < this.size - 1) neighbors.push(this.getTile(x + 1, y));
    if (y > 0) neighbors.push(this.getTile(x, y - 1));
    if (y < this.size - 1) neighbors.push(this.getTile(x, y + 1));
    return neighbors;
  }
}
