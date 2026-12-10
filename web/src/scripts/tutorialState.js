import { BUILDINGS } from './buildCatalog.js';

/**
 * Interactive tutorial.
 *
 * Every step checks the real state of the city (not just button presses),
 * so it can't get stuck: if the player already did something, the step
 * completes on its own. Steps without a check wait for the "Next" button.
 */

const IS_TOUCH = window.matchMedia?.('(pointer: coarse)').matches ?? false;

const CONTROLS = IS_TOUCH
  ? '<b>Drag</b> to move the map, <b>pinch</b> to zoom and <b>twist</b> two fingers (or tap ⟲ ⟳) to rotate.'
  : '<b>Drag</b> to move the map, use the <b>mouse wheel</b> to zoom and <b>right-drag</b> (or Q / E) to rotate.';

const TAP = IS_TOUCH ? 'Tap' : 'Click';

/** @returns {import('./sim/city.js').City | null} */
const getCity = () => window.game?.city ?? null;

/**
 * All buildings of a type (the City Hall doesn't count as a house)
 * @param {string} type
 */
function buildingsOf(type) {
  const list = [];
  getCity()?.forEachBuilding((building) => {
    if (building.type === type && !building.isPlayerHouse) list.push(building);
  });
  return list;
}

/**
 * True if at least one of the buildings has a road within reach.
 * Road access is refreshed right away so the player gets instant feedback.
 */
function anyConnected(list) {
  const city = getCity();
  return list.some((building) => {
    if (city) building.roadAccess?.simulate?.(city);
    return building.roadAccess?.value === true;
  });
}

const isSheetOpen = (id) => {
  const element = document.getElementById(id);
  return !!element && !element.hidden;
};

const isPanelOpen = (id) => {
  const element = document.getElementById(id);
  return !!element && !!element.style.display && element.style.display !== 'none';
};

/** Switches the build menu to a category if it is open */
const showCategory = (category) => {
  if (isSheetOpen('build-menu')) window.ui?.openBuildMenu?.(category);
};


const STEPS = [
  {
    id: 'welcome',
    title: 'Welcome, Mayor! 👋',
    text: `The golden building is your <b>City Hall</b>. Let's build a small city where nothing goes to waste.<br>${CONTROLS}`,
    button: "Let's go!"
  },
  {
    id: 'build-menu',
    title: 'The Build menu 🏗️',
    text: 'Everything you can build is in here, sorted into <b>City</b>, <b>Energy</b>, <b>Industry</b> and <b>Recycling</b>. Each card shows the price 💰 and the power ⚡ it uses or makes.',
    task: `${TAP} 🏗️ Build at the bottom.`,
    highlight: ['#button-build'],
    check: () => isSheetOpen('build-menu')
  },
  {
    id: 'solar',
    title: 'Power comes first ⚡',
    text: 'Homes and factories need electricity. Open the <b>⚡ Energy</b> tab, pick <b>☀️ Solar Panel</b>, then tap an empty tile near the City Hall.',
    task: 'Build a ☀️ Solar Panel.',
    unlocks: ['solar-panel'],
    category: 'energy',
    highlight: ['#button-build', '.build-tab[data-cat="energy"]', '.build-card[data-build="solar-panel"]'],
    onEnter: () => showCategory('energy'),
    check: () => buildingsOf('solar-panel').length > 0
  },
  {
    id: 'road',
    title: 'Roads connect everything 🛣️',
    text: 'A building only works when a <b>road</b> is at most 3 tiles away. Pick <b>🛣️ Road</b> and <b>drag</b> across the map to draw a road from the City Hall to your solar panel.',
    task: 'Draw a road next to the Solar Panel.',
    highlight: ['#button-road'],
    onEnter: () => window.ui?.toggleBuildMenu?.(false),
    check: () => anyConnected(buildingsOf('solar-panel')),
    hint: () => (buildingsOf('solar-panel').length ? null : 'Your solar panel is gone – build a new one first.')
  },
  {
    id: 'house',
    title: 'Homes for your citizens 🏠',
    text: 'Open <b>🏗️ Build → City</b> and place a <b>House</b> next to the road. A house needs 5 ⚡ and your solar panel makes 8 ⚡.',
    task: 'Build a 🏠 House next to a road.',
    unlocks: ['residential'],
    category: 'city',
    highlight: ['#button-build', '.build-tab[data-cat="city"]', '.build-card[data-build="residential"]'],
    onEnter: () => showCategory('city'),
    check: () => anyConnected(buildingsOf('residential')),
    hint: () => (buildingsOf('residential').length
      ? 'Your house is too far from the road – extend the road or build closer.'
      : null)
  },
  {
    id: 'residents',
    title: 'People are moving in 👥',
    text: 'Houses with a road and power attract residents. Watch <b>👥</b> at the top. The <b>1×</b> button speeds up time.',
    task: 'Wait until someone moves into your house.',
    highlight: ['#stat-population', '#btn-speed'],
    onEnter: () => window.ui?.toggleBuildMenu?.(false),
    check: () => buildingsOf('residential').some((house) => (house.residents?.count ?? 0) > 0),
    hint: () => {
      const houses = buildingsOf('residential');
      if (!houses.length) return 'Build a house next to a road first.';
      if (!anyConnected(houses)) return 'Your house needs a road within 3 tiles.';
      if (!houses.some((house) => house.power?.isFullyPowered)) {
        return 'Your house has no power – make sure the Solar Panel touches a road.';
      }
      return null;
    }
  },
  {
    id: 'factory',
    title: 'Jobs and products 🏭',
    text: 'Factories employ your residents and turn raw materials into products that are <b>sold automatically</b> 💰. Open <b>🏗️ Build → Industry</b> and place a <b>👕 Textile Factory</b> next to the road.',
    task: 'Build a 👕 Textile Factory next to a road.',
    unlocks: ['textile-factory'],
    category: 'industry',
    highlight: ['#button-build', '.build-tab[data-cat="industry"]', '.build-card[data-build="textile-factory"]'],
    onEnter: () => showCategory('industry'),
    check: () => anyConnected(buildingsOf('textile-factory')),
    hint: () => (buildingsOf('textile-factory').length
      ? 'Your factory is too far from the road – extend the road.'
      : null)
  },
  {
    id: 'upgrade',
    title: 'More power needed 🔌',
    text: 'House and factory need 10 ⚡ together, but one solar panel makes only 8 ⚡ – that is why <b>⚡</b> at the top turns red. Tap your <b>Solar Panel</b> and press <b>Upgrade</b>.',
    task: 'Upgrade the Solar Panel (or build a second one).',
    highlight: ['#stat-energy', '#info-content .action-button'],
    onEnter: () => {
      window.ui?.toggleBuildMenu?.(false);
      window.ui?.selectTool?.('select');
    },
    check: () => {
      const panels = buildingsOf('solar-panel');
      return panels.length >= 2 || panels.some((panel) => panel.level >= 2);
    }
  },
  {
    id: 'market',
    title: 'Money and the Market 💰',
    text: 'Factories use up raw materials. When they run out, buy more in the <b>Market</b> – you can also sell products there.',
    task: `${TAP} 💰 at the top to open the Market.`,
    highlight: ['#stat-money'],
    onEnter: () => window.game?.selectObject?.(null),
    check: () => isPanelOpen('market-panel')
  },
  {
    id: 'scores',
    title: 'Grow your city 📈',
    text: 'The four scores – 😊 Wellbeing, 🎓 Education, ❤️ Health and ♻️ Sustainability – unlock new buildings as they rise. Each one shows exactly what raises or lowers it.',
    task: `${TAP} 😊 Wellbeing at the top.`,
    highlight: ['.score-chip[data-score="wellbeing"]'],
    check: () => isSheetOpen('score-sheet')
  },
  {
    id: 'done',
    title: "You're ready, Mayor! 🎉",
    text: 'Reach <b>😊 Wellbeing 55</b> to unlock Level 2 – the 🎯 goal at the top tracks it. More houses, a park and steady power will get you there. Storage, policies, saving and help are in the <b>Menu</b> (top right).',
    button: 'Start playing'
  }
];

export class TutorialState {
  /** Index of the current step (-1 when not running) */
  currentStep = -1;
  isActive = false;
  /** @type {Set<number>} */
  completedSteps = new Set();
  /** Building types the player may place right now (kept for old callers) */
  allowedActions = new Set();
  steps = STEPS;

  #advancing = false;
  #checkQueued = false;
  /** Simulation ticks spent on the current step (hints wait a moment) */
  #stepTicks = 0;

  /**
   * Starts the tutorial from the first step
   */
  start() {
    this.isActive = true;
    this.completedSteps.clear();
    this.#advancing = false;
    this.#goTo(0);
  }

  /**
   * Continues a tutorial from a saved game
   * @param {number} stepIndex
   */
  restore(stepIndex = 0) {
    this.isActive = true;
    this.#advancing = false;
    const index = Number.isFinite(stepIndex) ? stepIndex : 0;
    this.#goTo(Math.max(0, Math.min(index, this.steps.length - 1)));
  }

  /**
   * Turns the tutorial off without any rewards or pop-ups
   */
  stop() {
    this.isActive = false;
    this.currentStep = -1;
    this.allowedActions.clear();
    this.#advancing = false;
    window.ui?.hideTutorialPanel?.();
  }

  /**
   * Prepares a fresh tutorial (it starts with start())
   */
  reset() {
    this.stop();
    this.completedSteps.clear();
  }

  /**
   * Skips the rest of the tutorial
   */
  skip() {
    if (this.isActive) this.#finish(true);
  }

  /**
   * "Next" button: only steps without a task can be advanced by hand
   */
  next() {
    if (!this.isActive || this.#advancing) return;
    const step = this.steps[this.currentStep];
    if (!step || step.check) return;
    this.completedSteps.add(this.currentStep);
    this.#goTo(this.currentStep + 1);
  }

  /** @returns {object | null} */
  getCurrentStepInfo() {
    return this.isActive ? this.steps[this.currentStep] ?? null : null;
  }

  /**
   * Whether the player may use a tool / place a building type right now.
   * Only buildings that the tutorial hasn't introduced yet are blocked.
   * @param {string} action
   */
  isActionAllowed(action) {
    if (!this.isActive) return true;
    if (!BUILDINGS[action] || action === 'road') return true;
    return this.allowedActions.has(action);
  }

  /**
   * Called by the game whenever the player does something
   * @param {string} action
   */
  onPlayerAction(action) {
    if (!this.isActive) return;
    if (this.#checkQueued) return;
    this.#checkQueued = true;
    // Let the current action finish (DOM updates, road placement) first
    setTimeout(() => {
      this.#checkQueued = false;
      this.#evaluate(false);
    }, 0);
  }

  /**
   * Checks if the current step is done (called by the game every tick)
   */
  checkStepCompletion() {
    this.#evaluate(true);
  }

  /**
   * @param {boolean} fromTick true when called by the simulation
   */
  #evaluate(fromTick) {
    if (!this.isActive || this.#advancing) return;
    if (fromTick) this.#stepTicks++;
    const step = this.steps[this.currentStep];
    if (!step?.check) return;

    let done = false;
    try {
      done = !!step.check();
    } catch (error) {
      console.warn('Tutorial check failed', error);
    }

    if (done) {
      this.#completeCurrent();
      return;
    }

    // Give the simulation a couple of ticks before pointing out problems
    let hint = null;
    if (this.#stepTicks >= 2) {
      try {
        hint = step.hint?.() ?? null;
      } catch {
        hint = null;
      }
    }
    window.ui?.setTutorialHint?.(hint);
  }

  /**
   * Shows a step (also used when loading a saved game)
   * @param {number} index
   */
  initializeStep(index) {
    const step = this.steps[index];
    if (!step) return;
    this.currentStep = index;
    this.#stepTicks = 0;

    // Buildings introduced so far may be placed
    this.allowedActions = new Set();
    for (let i = 0; i <= index; i++) {
      for (const type of this.steps[i].unlocks ?? []) this.allowedActions.add(type);
    }

    try {
      step.onEnter?.();
    } catch (error) {
      console.warn('Tutorial step setup failed', error);
    }

    window.ui?.updateTutorialPanel?.({
      title: step.title,
      text: step.text,
      task: step.task,
      button: step.button,
      check: !!step.check,
      highlight: step.highlight ?? []
    }, index, this.steps.length);
    window.ui?.setTutorialHint?.(null);
    if (isSheetOpen('build-menu')) window.ui?.renderBuildMenu?.();

    // The step may already be done (e.g. when the tutorial is restarted)
    this.onPlayerAction('step');
  }

  #goTo(index) {
    if (index >= this.steps.length) {
      this.#finish(false);
      return;
    }
    this.initializeStep(index);
  }

  #completeCurrent() {
    this.#advancing = true;
    this.completedSteps.add(this.currentStep);
    window.ui?.setTutorialTaskDone?.();
    window.ui?.setTutorialHint?.(null);
    window.ui?.setTutorialHighlight?.([]);

    setTimeout(() => {
      this.#advancing = false;
      if (this.isActive) this.#goTo(this.currentStep + 1);
    }, 900);
  }

  /**
   * @param {boolean} skipped
   */
  #finish(skipped) {
    this.isActive = false;
    this.currentStep = -1;
    this.allowedActions.clear();
    this.#advancing = false;

    window.ui?.hideTutorialPanel?.();
    if (isSheetOpen('build-menu')) window.ui?.renderBuildMenu?.();

    // Level ups are paused while the tutorial runs
    window.gameState?.checkLevelUp?.();

    if (skipped) {
      window.ui?.showHint?.('Tutorial skipped – restart it any time from the Menu');
      return;
    }

    window.ui?.showNotification?.('🎉 Tutorial complete', 'Have fun building your circular city!', 'success');
    if (window.scenarioSystem && !window.scenarioSystem.activeScenario) {
      setTimeout(() => window.scenarioSystem.showScenarioSelection(), 800);
    }
  }
}

// Global tutorial state instance
window.tutorialState = new TutorialState();
