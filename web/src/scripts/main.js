/**
 * Single entry point - modules are evaluated in this order
 */
import './icons.js';
import './gameState.js';
import './scoringSystem.js';
import './resources.js';
import './cityPolicies.js';
import './globalPollution.js';
import './visualEffects.js';
import './levelUnlocks.js';
import './market.js';
import './buildCatalog.js';
import './tutorialState.js';
import './saveSystem.js';
import './scenarioSystem.js';
import './ui.js';
import './game.js';

// The developer console is only downloaded when it is used (?dev)
if (new URLSearchParams(window.location.search).has('dev')) {
  import('./devConsole.js');
}
