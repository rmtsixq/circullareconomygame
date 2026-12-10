import { runEconomyTick } from './economy.js';
import * as THREE from 'three';
import { AssetManager } from './assets/assetManager.js';
import { CameraManager } from './camera.js';
import { InputManager } from './input.js';
import { City } from './sim/city.js';
import { VisualEffectsManager } from './visualEffects.js';
import { QuizSystem } from './quizSystem.js';
import { getBuildCost, getBuildingName, formatMoney } from './buildCatalog.js';

// Start downloading the 3D models immediately, while the player is still on the welcome screen
window.assetManager = window.assetManager || new AssetManager();

/** Real time (ms) per simulation tick at 1x speed */
export const TICK_MS = 3000;
export const SPEEDS = [1, 2, 4];

const CITY_SIZE = 20;
const IS_TOUCH = window.matchMedia?.('(pointer: coarse)').matches ?? false;

const CURSOR_OK = 0x3ddc84;
const CURSOR_BAD = 0xff5252;
const CURSOR_SELECT = 0xffffff;

/**
 * Manager for the Three.js scene and the game loop
 */
export class Game {
  /** @type {City} */
  city;
  /** @type {import('./sim/simObject.js').SimObject | null} */
  selectedObject = null;
  /** @type {import('./sim/simObject.js').SimObject | null} */
  focusedObject = null;
  /** Current simulation tick */
  currentTick = 0;
  /** Simulation speed multiplier */
  speed = 1;
  /** True once the city exists and the loop runs */
  isReady = false;
  /** Set when the shadow map has to be re-rendered */
  shadowsDirty = true;

  #lastFrameTime = 0;
  #tickAccumulator = 0;
  #hover = { active: false, x: 0, y: 0, dirty: false, cameraVersion: -1 };
  #paint = null;
  #pendingDemolish = null;
  #cursor;
  #cursorFlashUntil = 0;
  #raycaster = new THREE.Raycaster();
  #ndc = new THREE.Vector2();
  #tmpVec = new THREE.Vector3();
  #timers = [];
  #resizeHandler = () => this.#onResize();

  /**
   * @param {City | null} city
   * @param {string} cityName
   * @param {{ loadSave?: boolean }} options
   */
  constructor(city = null, cityName = 'My City', options = {}) {
    this.cityName = cityName;
    this.options = { loadSave: true, ...options };
    if (city) this.city = city;

    const pixelRatioCap = IS_TOUCH ? 1.5 : 2;
    const devicePixelRatio = window.devicePixelRatio || 1;

    this.renderer = new THREE.WebGLRenderer({
      antialias: devicePixelRatio < 2,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, pixelRatioCap));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Buildings rarely change, so the shadow map is only redrawn when needed
    this.renderer.shadowMap.autoUpdate = false;

    this.scene = new THREE.Scene();

    const gameWindow = window.ui.gameWindow;
    this.renderer.setSize(gameWindow.clientWidth, gameWindow.clientHeight);
    gameWindow.appendChild(this.renderer.domElement);

    this.cameraManager = new CameraManager(gameWindow);
    this.inputManager = new InputManager(this.renderer.domElement, this.cameraManager, this);

    this.#cursor = this.#createCursor();

    window.addEventListener('resize', this.#resizeHandler);
    window.visualViewport?.addEventListener('resize', this.#resizeHandler);

    this.#boot();
  }

  /**
   * Waits for the essential models, then builds or loads the city
   */
  async #boot() {
    const ui = window.ui;
    ui.showLoadingText();
    const unsubscribe = window.assetManager.onProgress((loaded, total) => ui.setLoadingProgress?.(loaded, total));

    try {
      await window.assetManager.ready;
    } catch (error) {
      console.error('Model loading failed, continuing with placeholders', error);
    }
    unsubscribe?.();

    if (!window.visualEffects) {
      window.visualEffects = new VisualEffectsManager(this.scene);
    }
    if (!window.quizSystem) {
      window.quizSystem = new QuizSystem();
    }

    let saveData = null;
    if (this.options.loadSave && window.saveSystem?.hasSaveData()) {
      saveData = window.saveSystem.loadGame();
    }

    if (!saveData) {
      window.gameState?.reset();
      window.resourceManager?.reset();
      window.cityPolicies?.reset();
      window.globalPollution?.reset?.();
      window.tutorialState?.reset?.();
    }

    window.market?.initialize(window.gameState?.level ?? 1);

    if (!this.city) {
      const cityName = saveData?.city?.name || this.cityName || 'My City';
      this.city = new City(CITY_SIZE, cityName);
      this.cityName = cityName;
    }
    this.initialize(this.city);

    if (saveData && window.saveSystem) {
      window.saveSystem.reconstructCity(saveData, this.city);
      if (saveData.city?.name) this.cityName = saveData.city.name;
    } else {
      // New game: the City Hall sits in the middle of the map
      const center = Math.floor(this.city.size / 2);
      const result = this.city.placeBuilding(center, center, 'residential', { skipTutorialCheck: true, free: true, silent: true });
      const hall = result.building;
      if (hall) {
        hall.name = 'City Hall';
        hall.isPlayerHouse = true;
        hall.refreshView(this.city);
      }
    }

    this.cameraManager.setCitySize(this.city.size);
    const hall = this.#findCityHall();
    this.cameraManager.focusOn(hall ? hall.x : this.city.size / 2, hall ? hall.y : this.city.size / 2);

    ui.hideLoadingText();
    ui.onGameReady?.(this);

    // Tutorial for new players (level 1 without a save)
    if (!saveData && window.tutorialState && (window.gameState?.level ?? 1) === 1) {
      window.tutorialState.start();
    } else if (window.tutorialState?.isActive && (window.gameState?.level ?? 1) > 1) {
      window.tutorialState.stop();
    }

    this.isReady = true;
    this.calculateScoresNow();
    this.start();

    // Auto-save
    this.#timers.push(setInterval(() => {
      if (window.cityPolicies?.autoSave && window.saveSystem && this.isReady && !window.tutorialState?.isActive) {
        window.saveSystem.saveGame();
      }
    }, Math.max(15, window.cityPolicies?.autoSaveInterval || 30) * 1000));

    // Save when the page is hidden (closing the tab / switching apps on mobile)
    this.#onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && window.cityPolicies?.autoSave && !window.tutorialState?.isActive) {
        window.saveSystem?.saveGame();
      }
    };
    document.addEventListener('visibilitychange', this.#onVisibilityChange);
  }

  #onVisibilityChange = null;

  #findCityHall() {
    let hall = null;
    this.city?.forEachBuilding((building) => {
      if (building.isPlayerHouse) hall = building;
    });
    return hall;
  }

  /**
   * Initializes the scene, clearing all existing assets
   * @param {City} city
   */
  initialize(city) {
    this.scene.clear();
    this.scene.add(city);
    this.#setupLights(city);
    this.#setupGrid(city);
    this.scene.add(this.#cursor);
    if (window.visualEffects) window.visualEffects.scene = this.scene;
    this.shadowsDirty = true;
  }

  #setupGrid(city) {
    const texture = window.assetManager.textures.grid;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(city.size, city.size);

    const grid = new THREE.Mesh(
      new THREE.BoxGeometry(city.size, 0.1, city.size),
      new THREE.MeshBasicMaterial({ color: 0x000000, map: texture, transparent: true, opacity: 0.2 })
    );
    grid.position.set(city.size / 2 - 0.5, -0.04, city.size / 2 - 0.5);
    this.scene.add(grid);
  }

  #setupLights(city) {
    const center = city.size / 2 - 0.5;
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(center - 10, 20, center + 4);
    sun.target.position.set(center, 0, center);
    sun.castShadow = true;
    const extent = city.size * 0.75;
    sun.shadow.camera.left = -extent;
    sun.shadow.camera.right = extent;
    sun.shadow.camera.top = extent;
    sun.shadow.camera.bottom = -extent;
    const mapSize = IS_TOUCH ? 1024 : 2048;
    sun.shadow.mapSize.set(mapSize, mapSize);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 60;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  }

  #createCursor() {
    const geometry = new THREE.PlaneGeometry(0.94, 0.94);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({
      color: CURSOR_OK,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      depthTest: false
    });
    const cursor = new THREE.Mesh(geometry, material);
    cursor.renderOrder = 10;
    cursor.visible = false;
    return cursor;
  }

  /** Starts the render loop */
  start() {
    this.#lastFrameTime = performance.now();
    this.renderer.setAnimationLoop(this.draw.bind(this));
  }

  /** Stops the render loop */
  stop() {
    this.renderer.setAnimationLoop(null);
  }

  /**
   * Stops everything and frees the canvas (used when restarting)
   */
  destroy() {
    this.stop();
    this.#timers.forEach((id) => clearInterval(id));
    window.removeEventListener('resize', this.#resizeHandler);
    window.visualViewport?.removeEventListener('resize', this.#resizeHandler);
    if (this.#onVisibilityChange) document.removeEventListener('visibilitychange', this.#onVisibilityChange);
    this.renderer.domElement.remove();
    this.renderer.dispose();
  }

  /**
   * Called every animation frame
   * @param {number} time
   */
  draw(time = performance.now()) {
    const dt = Math.min(0.1, Math.max(0, (time - this.#lastFrameTime) / 1000));
    this.#lastFrameTime = time;

    this.cameraManager.update(dt);

    // Fixed-step simulation
    if (this.isReady && !window.ui.isPaused) {
      this.#tickAccumulator += dt * 1000 * this.speed;
      let steps = 0;
      while (this.#tickAccumulator >= TICK_MS && steps < 2) {
        this.#tickAccumulator -= TICK_MS;
        this.simulate();
        steps++;
      }
      if (steps === 2) this.#tickAccumulator = Math.min(this.#tickAccumulator, TICK_MS);
    }

    this.city?.draw();
    this.#updateHover(time);
    window.visualEffects?.update();

    if (this.shadowsDirty) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowsDirty = false;
    }

    this.renderer.render(this.scene, this.cameraManager.camera);
  }

  /** Progress (0-1) until the next tick, for UI */
  get tickProgress() {
    return Math.min(1, this.#tickAccumulator / TICK_MS);
  }

  /**
   * Sets the simulation speed
   * @param {number} speed
   */
  setSpeed(speed) {
    this.speed = SPEEDS.includes(speed) ? speed : 1;
    window.ui?.updateSpeedButton?.(this.speed);
  }

  cycleSpeed() {
    const index = SPEEDS.indexOf(this.speed);
    this.setSpeed(SPEEDS[(index + 1) % SPEEDS.length]);
  }

  /**
   * Recalculates the scores immediately (e.g. right after building something)
   */
  calculateScoresNow() {
    window.gameState?.calculateCircularScore();
    window.ui?.updateGameState(window.gameState);
  }

  /**
   * Moves the simulation forward by one step
   */
  simulate() {
    if (!this.city) return;
    this.currentTick++;

    window.market?.updatePrices(this.currentTick);

    if (window.globalPollution && window.levelUnlocks?.isUnlocked('global-pollution', window.gameState.level)) {
      window.globalPollution.decay();
      window.globalPollution.applyPenalties(this.currentTick);
    }

    this.city.simulate(1, this.currentTick);

    // Automatic trading
    if (window.market && window.resourceManager && window.gameState) {
      if (window.market.autoSellEnabled) {
        window.market.autoSellProducts(window.resourceManager, window.gameState);
      }
      if (window.levelUnlocks?.isUnlocked('auto-buy', window.gameState.level)) {
        window.market.autoBuyMaterials(window.resourceManager, window.gameState);
      }
    }

    runEconomyTick(this.city, this.currentTick);

    window.gameState?.calculateCircularScore();
    window.gameState?.checkLevelUp();

    window.quizSystem?.simulate(this.city, this.currentTick);

    if (window.scenarioSystem && window.gameState?.scenarioActive) {
      window.scenarioSystem.checkConditions(this.currentTick);
    }

    if (window.tutorialState?.isActive) {
      window.tutorialState.checkStepCompletion();
    }

    // Drop the selection if the building no longer exists
    if (this.selectedObject && !this.selectedObject.parent) {
      this.selectObject(null);
    }

    window.ui?.onTick?.(this);
  }

  // ─────────────────────────────── Input ───────────────────────────────

  /**
   * Converts a screen position into normalized device coordinates
   */
  #toNdc(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.#ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    return this.#ndc;
  }

  /**
   * Returns the building/tile object directly under the pointer
   */
  #raycastObject(clientX, clientY) {
    if (!this.city) return null;
    this.#raycaster.setFromCamera(this.#toNdc(clientX, clientY), this.cameraManager.camera);
    const hits = this.#raycaster.intersectObjects(this.city.root.children, true);
    for (const hit of hits) {
      const simObject = hit.object.userData;
      if (simObject && typeof simObject.x === 'number' && typeof simObject.toHTML === 'function') {
        return simObject;
      }
    }
    return null;
  }

  /**
   * Finds the tile under the pointer
   * @param {boolean} preferObjects Use building meshes first (for inspecting/demolishing tall buildings)
   */
  #pickTile(clientX, clientY, preferObjects) {
    if (!this.city) return null;
    if (preferObjects) {
      const object = this.#raycastObject(clientX, clientY);
      if (object) {
        const tile = this.city.getTile(object.x, object.y);
        if (tile) return tile;
      }
    }
    const point = this.cameraManager.groundPointAt(clientX, clientY, this.#tmpVec);
    if (!point) return null;
    return this.city.getTile(Math.round(point.x), Math.round(point.z));
  }

  /**
   * A tap / click on the map
   */
  tapAt(clientX, clientY) {
    if (!this.isReady) return;
    const tool = window.ui?.activeToolId || 'select';
    const preferObjects = tool === 'select' || tool === 'bulldoze';
    const tile = this.#pickTile(clientX, clientY, preferObjects);

    if (!tile) {
      if (tool === 'select') this.selectObject(null);
      return;
    }

    switch (tool) {
      case 'select':
        this.selectObject(tile.building ?? null);
        break;
      case 'bulldoze':
        this.#demolish(tile);
        break;
      default:
        this.#build(tile, tool);
        break;
    }
  }

  #build(tile, type) {
    if (tile.building) {
      // Tapping an existing building while building: show what it is
      this.#flashTile(tile, false);
      window.ui?.showHint?.('Tile already used – tap an empty tile.');
      return;
    }

    const result = this.city.placeBuilding(tile.x, tile.y, type);
    this.#flashTile(tile, result.ok);
    if (result.ok) {
      window.ui?.onBuildingPlaced?.(type, result);
      this.shadowsDirty = true;
      this.calculateScoresNow();
    }
  }

  #demolish(tile) {
    const building = tile.building;
    if (!building) {
      this.#flashTile(tile, false);
      return;
    }
    if (building.isPlayerHouse) {
      this.#flashTile(tile, false);
      window.ui?.showNotification('🏛️ City Hall', 'Your City Hall cannot be demolished.', 'warning');
      return;
    }

    const now = performance.now();
    const cost = building.buildCost ?? getBuildCost(building.type);
    const refund = this.city.getDemolishRefund(tile.x, tile.y);
    const name = getBuildingName(building.type);

    // Expensive buildings need a second tap to avoid accidents
    if (cost >= 10000 && (this.#pendingDemolish?.tile !== tile || now > this.#pendingDemolish.expires)) {
      this.#pendingDemolish = { tile, expires: now + 3500 };
      this.#flashTile(tile, false, 900);
      window.ui?.showNotification('🚜 Tap again to demolish', `${name} · refund ${formatMoney(refund)}`, 'warning');
      return;
    }
    this.#pendingDemolish = null;

    const result = this.city.bulldoze(tile.x, tile.y);
    if (result.ok) {
      if (this.selectedObject === building) this.selectObject(null);
      this.#flashTile(tile, true);
      window.ui?.showHint?.(`Demolished ${name}${result.refund ? ` · +${formatMoney(result.refund)}` : ''}`);
      this.shadowsDirty = true;
      this.calculateScoresNow();
    } else if (result.message) {
      window.ui?.showNotification('🚜 Demolish', result.message, 'warning');
    }
  }

  /**
   * Called while dragging with a "paint" tool (roads)
   */
  paintAt(clientX, clientY) {
    if (!this.isReady) return;
    const tool = window.ui?.activeToolId;
    const tile = this.#pickTile(clientX, clientY, false);
    if (!tile || !tool) return;

    if (!this.#paint) this.#paint = { last: null, count: 0, cost: 0, stopped: false };
    const paint = this.#paint;
    if (paint.stopped || paint.last === tile) return;

    const path = paint.last ? this.#tilePath(paint.last, tile) : [tile];
    for (const step of path) {
      if (step.building) continue;
      const check = this.city.canPlaceBuilding(step.x, step.y, tool);
      if (!check.ok) {
        paint.stopped = true;
        window.ui?.showNotification(check.reason === 'money' ? '💰 Not enough money' : '🔒 Not available', check.message, 'warning');
        break;
      }
      const result = this.city.placeBuilding(step.x, step.y, tool, { silent: true });
      if (result.ok) {
        paint.count++;
        paint.cost += result.cost;
      }
    }
    paint.last = tile;
    this.#flashTile(tile, !paint.stopped);
  }

  endPaint() {
    const paint = this.#paint;
    this.#paint = null;
    if (paint && paint.count > 0) {
      window.ui?.onBuildingPlaced?.(window.ui.activeToolId, { ok: true, cost: paint.cost, count: paint.count });
      this.shadowsDirty = true;
      this.calculateScoresNow();
    }
  }

  /**
   * 4-connected list of tiles from a (exclusive) to b (inclusive)
   */
  #tilePath(a, b) {
    const tiles = [];
    let x = a.x;
    let y = a.y;
    let guard = 0;
    while ((x !== b.x || y !== b.y) && guard++ < 100) {
      const dx = b.x - x;
      const dy = b.y - y;
      if (Math.abs(dx) >= Math.abs(dy)) x += Math.sign(dx);
      else y += Math.sign(dy);
      const tile = this.city.getTile(x, y);
      if (tile) tiles.push(tile);
    }
    return tiles;
  }

  /**
   * Mouse hover (desktop only)
   */
  setHover(clientX, clientY) {
    this.#hover.active = true;
    this.#hover.x = clientX;
    this.#hover.y = clientY;
    this.#hover.dirty = true;
  }

  clearHover() {
    this.#hover.active = false;
    this.#hover.dirty = true;
  }

  /** Forces the hover highlight to be recomputed (e.g. tool changed) */
  refreshHover() {
    this.#hover.dirty = true;
  }

  #setFocused(object) {
    if (this.focusedObject === object) return;
    this.focusedObject?.setFocused(false);
    this.focusedObject = object;
    this.focusedObject?.setFocused(true);
  }

  #updateHover(time) {
    const hover = this.#hover;
    const cameraChanged = hover.cameraVersion !== this.cameraManager.version;
    if (hover.dirty || (hover.active && cameraChanged)) {
      hover.dirty = false;
      hover.cameraVersion = this.cameraManager.version;

      if (!hover.active || !this.city || this.inputManager.isDragging && !this.#paint) {
        this.#setFocused(null);
        if (time > this.#cursorFlashUntil) this.#cursor.visible = false;
      } else {
        const tool = window.ui?.activeToolId || 'select';
        const tile = this.#pickTile(hover.x, hover.y, tool === 'select' || tool === 'bulldoze');
        if (!tile) {
          this.#setFocused(null);
          this.#cursor.visible = false;
        } else if (tool === 'select') {
          this.#setFocused(tile.building ?? null);
          this.#showCursor(tile, CURSOR_SELECT, 0.18);
        } else if (tool === 'bulldoze') {
          this.#setFocused(tile.building ?? null);
          const ok = !!tile.building && !tile.building.isPlayerHouse;
          this.#showCursor(tile, ok ? CURSOR_BAD : 0x888888, ok ? 0.5 : 0.2);
        } else {
          this.#setFocused(null);
          const check = this.city.canPlaceBuilding(tile.x, tile.y, tool);
          this.#showCursor(tile, check.ok ? CURSOR_OK : CURSOR_BAD, 0.45);
        }
      }
    } else if (!hover.active && this.#cursor.visible && time > this.#cursorFlashUntil) {
      this.#cursor.visible = false;
    }
  }

  #showCursor(tile, color, opacity) {
    this.#cursor.position.set(tile.x, 0.08, tile.y);
    this.#cursor.material.color.setHex(color);
    this.#cursor.material.opacity = opacity;
    this.#cursor.visible = true;
  }

  /**
   * Briefly highlights a tile (feedback for taps on touch screens)
   */
  #flashTile(tile, ok, duration = 450) {
    this.#showCursor(tile, ok ? CURSOR_OK : CURSOR_BAD, 0.55);
    this.#cursorFlashUntil = performance.now() + duration;
  }

  /**
   * Selects an object and shows it in the inspector
   * @param {import('./sim/simObject.js').SimObject | null} object
   */
  selectObject(object) {
    if (this.selectedObject !== object) {
      this.selectedObject?.setSelected(false);
      this.selectedObject = object;
      this.selectedObject?.setSelected(true);
    }
    window.ui?.updateInfoPanel(this.selectedObject);
    if (object) window.tutorialState?.onPlayerAction?.('select', object.type, object);
  }

  /** Backwards compatibility */
  updateSelectedObject() {
    this.selectObject(this.focusedObject);
  }

  /**
   * Upgrades the building at the given coordinates
   */
  upgradeFactory(x, y) {
    const tile = this.city?.getTile(x, y);
    const building = tile?.building;
    if (!building || typeof building.upgrade !== 'function') return;

    if (window.tutorialState?.isActive && !window.tutorialState.isActionAllowed('upgrade')) {
      window.ui?.showNotification('🔒 Not yet', 'Follow the current tutorial step first.', 'warning');
      return;
    }

    if (building.upgrade()) {
      building.refreshView(this.city);
      this.shadowsDirty = true;
      window.ui?.showHint?.(`⬆️ ${getBuildingName(building.type)} upgraded to level ${building.level ?? ''}`);
      window.tutorialState?.onPlayerAction?.('upgrade', building.type, building);
      this.calculateScoresNow();
      if (this.selectedObject === building) window.ui.updateInfoPanel(building);
    }
  }

  /**
   * Manual recycling at a recycling center
   */
  processRecycling(x, y) {
    const building = this.city?.getTile(x, y)?.building;
    if (!building || typeof building.startRecycling !== 'function') return;

    if (building.startRecycling()) {
      window.ui?.showHint?.('♻️ Recycling run complete');
      if (this.selectedObject === building) window.ui.updateInfoPanel(building);
      window.ui.updateResources(window.resourceManager);
      this.calculateScoresNow();
    } else {
      window.ui?.showNotification('♻️ Recycling', 'Needs power and something to recycle.', 'warning');
    }
  }

  /**
   * Resizes the renderer to fit the current game window
   */
  #onResize() {
    const gameWindow = window.ui.gameWindow;
    this.renderer.setSize(gameWindow.clientWidth, gameWindow.clientHeight);
    this.cameraManager.resize();
  }

  /** Backwards compatibility */
  onResize() {
    this.#onResize();
  }
}

// ─────────────────────────────── Welcome screen ───────────────────────────────

function initWelcomeScreen() {
  const welcomeScreen = document.getElementById('welcome-screen');
  const rootWindow = document.getElementById('root-window');
  const cityNameInput = document.getElementById('city-name-input');
  const newButton = document.getElementById('welcome-ok-button');
  const continueButton = document.getElementById('continue-button');
  const progressBar = document.getElementById('welcome-progress-bar');
  const progressText = document.getElementById('welcome-progress-text');

  if (!welcomeScreen || !newButton) return;

  // Model download progress (starts before the player presses anything)
  window.assetManager.onProgress((loaded, total) => {
    const pct = total > 0 ? Math.round((loaded / total) * 100) : 100;
    if (progressBar) progressBar.style.width = `${pct}%`;
    if (progressText) progressText.textContent = pct >= 100 ? 'Ready to build' : `Loading 3D models… ${pct}%`;
  });

  const hasSave = !!window.saveSystem?.hasSaveData();
  if (hasSave && continueButton) {
    continueButton.hidden = false;
    const savedName = window.saveSystem.getSaveSummary?.()?.cityName;
    if (savedName) continueButton.textContent = `▶ Continue “${savedName}”`;
  }

  function launch(cityName, loadSave) {
    welcomeScreen.style.display = 'none';
    rootWindow.style.display = 'block';
    window.game = new Game(null, cityName, { loadSave });
  }

  function startNewGame() {
    const cityName = (cityNameInput?.value || '').trim() || 'My City';
    if (window.saveSystem?.hasSaveData()) {
      if (!confirm('Start a new city? Your saved city will be replaced.')) return;
      window.saveSystem.deleteSave();
    }
    launch(cityName, false);
  }

  newButton.addEventListener('click', startNewGame);
  continueButton?.addEventListener('click', () => launch('My City', true));
  cityNameInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') startNewGame();
  });

  // "Load game" from inside the game reloads the page and continues directly
  if (hasSave && sessionStorage.getItem('circularworld-autocontinue') === '1') {
    sessionStorage.removeItem('circularworld-autocontinue');
    launch('My City', true);
  }
}

if (!new URLSearchParams(window.location.search).has('dev')) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWelcomeScreen);
  } else {
    initWelcomeScreen();
  }
}
