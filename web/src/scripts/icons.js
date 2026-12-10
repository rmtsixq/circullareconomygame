/**
 * Interface icons – one consistent line-icon set (24×24 grid, 1.8 stroke, round caps).
 * Icons are injected once as an SVG sprite and referenced with <use>.
 *
 * Any emoji that still reaches the DOM (old notification texts, building
 * descriptions…) is converted to the matching icon, or removed if there is none,
 * so the interface never mixes emoji with the icon set.
 */

const P = {
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.4c-.5-.8-1.4-1.2-2.6-1.2-1.5 0-2.6.8-2.6 1.9 0 2.6 5.3 1.3 5.3 3.9 0 1.1-1.2 1.9-2.7 1.9-1.2 0-2.2-.5-2.7-1.4M12 6.6v1.6M12 15.8v1.6"/>',
  bolt: '<path d="M13.2 2.8 5 13.6h6.6l-.9 7.6 8.3-10.8h-6.6z"/>',
  people: '<circle cx="9" cy="8.2" r="3.2"/><path d="M3 19.5c.6-3.2 3-5.1 6-5.1s5.4 1.9 6 5.1"/><path d="M15.8 5.4a3 3 0 0 1 0 5.6M17.2 14.6c2 .5 3.4 2.1 3.8 4.9"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  smile: '<circle cx="12" cy="12" r="8.6"/><path d="M8.4 14.2c.9 1.3 2.1 2 3.6 2s2.7-.7 3.6-2M9.2 9.6h.01M14.8 9.6h.01"/>',
  education: '<path d="M2.6 9.2 12 4.8l9.4 4.4-9.4 4.4z"/><path d="M6.4 11v4.6c1.5 1.4 3.4 2.1 5.6 2.1s4.1-.7 5.6-2.1V11M21.4 9.2v5.4"/>',
  heart: '<path d="M12 19.6s-7.6-4.5-7.6-10A4.3 4.3 0 0 1 12 6.9a4.3 4.3 0 0 1 7.6 2.7c0 5.5-7.6 10-7.6 10z"/>',
  leaf: '<path d="M5.2 19.2C4.6 11 9.4 5.4 19.6 4.4c.4 10-4.6 15.2-12.6 15.2"/><path d="M5.2 19.2c2.6-4.2 5.8-6.9 9.4-8.6"/>',
  recycle: '<path d="M19.6 13.2a7.8 7.8 0 0 1-13.2 4.3M4.4 10.8a7.8 7.8 0 0 1 13.2-4.3"/><path d="M18 3.6v3.6h-3.6M6 20.4v-3.6h3.6"/>',
  factory: '<path d="M3 20V11.2l5 3v-3l5 3V5.4h4.2L18 20"/><path d="M2.4 20h19.2M7 17h2M12 17h2"/>',
  pointer: '<path d="m5.2 3.8 12.6 6-5.4 1.8-1.9 5.6z"/><path d="m12.6 12.6 5.2 5.2"/>',
  crane: '<path d="M6 21V4.2M6 4.2h13.2M6 8.4l4.2-4.2M16 4.2v4.6M14.2 8.8h3.6v3h-3.6zM3.4 21h5.2"/>',
  road: '<path d="M8.4 3.2 5 20.8M15.6 3.2 19 20.8M12 4v2.4M12 10.6v2.8M12 17.6v2.6"/>',
  trash: '<path d="M4 6.4h16M9 6.4V4.2h6v2.2M6.2 6.4l.9 13.4h9.8l.9-13.4M10.2 10.2v6M13.8 10.2v6"/>',
  pause: '<path d="M8.6 5.4v13.2M15.4 5.4v13.2"/>',
  play: '<path d="M7.6 5.2v13.6L18.6 12z"/>',
  menu: '<path d="M4.4 7.2h15.2M4.4 12h15.2M4.4 16.8h15.2"/>',
  close: '<path d="m6.6 6.6 10.8 10.8M17.4 6.6 6.6 17.4"/>',
  'rotate-left': '<path d="M4 12.2A8 8 0 1 0 6.6 6.3L4 8.6"/><path d="M4 4.4v4.2h4.2"/>',
  'rotate-right': '<path d="M20 12.2a8 8 0 1 1-2.6-5.9L20 8.6"/><path d="M20 4.4v4.2h-4.2"/>',
  plus: '<path d="M12 5.4v13.2M5.4 12h13.2"/>',
  minus: '<path d="M5.4 12h13.2"/>',
  home: '<path d="M3.8 11 12 4.4l8.2 6.6"/><path d="M6.2 9.4V20h11.6V9.4M10 20v-5.4h4V20"/>',
  box: '<path d="M3.8 7.6 12 3.4l8.2 4.2v8.8L12 20.6l-8.2-4.2z"/><path d="M3.8 7.6 12 11.8l8.2-4.2M12 11.8v8.8"/>',
  cart: '<path d="M3 4.4h2.4l2.2 10.8h10.6l2-7.8H6.4"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>',
  bricks: '<path d="M3.4 5.6h17.2v12.8H3.4zM3.4 9.9h17.2M3.4 14.1h17.2M9 5.6v4.3M15 9.9v4.2M9 14.1v4.3"/>',
  target: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2"/>',
  chart: '<path d="M4 20h16M7.2 20v-6M12 20V7.6M16.8 20v-9.6"/>',
  trend: '<path d="m3.6 16.8 5.6-5.6 4 4 7.2-7.2M15 8h5.4v5.4"/>',
  columns: '<path d="M3.4 9 12 4.2 20.6 9M5.6 9.4v8.4M9.8 9.4v8.4M14.2 9.4v8.4M18.4 9.4v8.4M3.4 20h17.2"/>',
  save: '<path d="M12 3.6v11M7.4 10.2 12 14.8l4.6-4.6M4.4 16.6v3.2h15.2v-3.2"/>',
  folder: '<path d="M3.4 6.6c0-.8.7-1.4 1.5-1.4h4.3l2 2.2h7.9c.8 0 1.5.6 1.5 1.4v8.8c0 .8-.7 1.4-1.5 1.4H4.9c-.8 0-1.5-.6-1.5-1.4z"/>',
  map: '<path d="M3.4 6.4 9 4l6 2.4 5.6-2.4v13.6L15 20l-6-2.4L3.4 20z"/><path d="M9 4v13.6M15 6.4V20"/>',
  help: '<circle cx="12" cy="12" r="8.6"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.5M12 16.8h.01"/>',
  check: '<path d="m5.2 12.6 4.4 4.4 9.2-9.6"/>',
  'check-circle': '<circle cx="12" cy="12" r="8.6"/><path d="m8.2 12.4 2.6 2.6 5-5.2"/>',
  warning: '<path d="M12 4 2.8 19.6h18.4z"/><path d="M12 10v4.4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2M12 7.8h.01"/>',
  error: '<circle cx="12" cy="12" r="8.6"/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"/>',
  lock: '<rect x="5.6" y="10.6" width="12.8" height="9.4" rx="2"/><path d="M8.4 10.6V8a3.6 3.6 0 0 1 7.2 0v2.6"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  wind: '<path d="M3.4 8.4h9.8a2.8 2.8 0 1 0-2.8-2.8M3.4 12.2h14.2a2.8 2.8 0 1 1-2.8 2.8M3.4 16h6.6"/>',
  water: '<path d="M12 3.4s6 6.4 6 10.8a6 6 0 0 1-12 0c0-4.4 6-10.8 6-10.8z"/>',
  flame: '<path d="M12 3.4c.9 3.4 5.2 5.4 5.2 10a5.2 5.2 0 0 1-10.4 0c0-2.4 1.4-3.9 2.4-4.9.1 1.9 1 2.9 2 3.4.2-3.2.8-5.6.8-8.5z"/>',
  house: '<path d="M4 11.2 12 4.8l8 6.4"/><path d="M6.2 9.6V20h11.6V9.6M10 20v-5h4v5"/>',
  tree: '<path d="M12 21v-5.4M12 3.4a4.8 4.8 0 0 0-4.4 6.8 3.9 3.9 0 0 0 1.6 7.2h5.6a3.9 3.9 0 0 0 1.6-7.2A4.8 4.8 0 0 0 12 3.4z"/>',
  shop: '<path d="M4.2 9.4 5.6 4.4h12.8l1.4 5"/><path d="M4.2 9.4h15.6M5.4 9.4V20h13.2V9.4M10 20v-5h4v5"/>',
  hospital: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
  megaphone: '<path d="M3.6 10v4h3l7 4.4V5.6l-7 4.4z"/><path d="M16.8 8.8a4.6 4.6 0 0 1 0 6.4M6.6 14l1 5"/>',
  bulb: '<path d="M9.2 17.8h5.6M10.2 20.6h3.6M12 3.4a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2v.6h5.2v-.6c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.4z"/>',
  trophy: '<path d="M8 4.2h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.8a3.2 3.2 0 0 0 3.4 4M16 6h3.2a3.2 3.2 0 0 1-3.4 4M12 13.2v3.4M8.4 20h7.2M10 16.6h4V20h-4z"/>',
  globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.6 3 2.6 14.2 0 17.2M12 3.4c-2.6 3-2.6 14.2 0 17.2"/>',
  car: '<path d="M5 16v-4.6l1.9-4.8h10.2l1.9 4.8V16zM3.4 16h17.2M7.4 19v-3M16.6 19v-3M7.6 12.6h.01M16.4 12.6h.01"/>',
  truck: '<path d="M3 6.4h11v9.6H3zM14 9.6h4l3 3.4V16h-7"/><circle cx="7" cy="17.6" r="1.6"/><circle cx="17" cy="17.6" r="1.6"/>',
  shirt: '<path d="M8.2 4.2 3.6 7.2l2 3.8 2-.9V20h8.8V10.1l2 .9 2-3.8-4.6-3c-.5 1.4-2 2.4-3.8 2.4s-3.3-1-3.8-2.4z"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="1.6"/><path d="M10 3.6V7M14 3.6V7M10 17v3.4M14 17v3.4M3.6 10H7M3.6 14H7M17 10h3.4M17 14h3.4"/>',
  wheat: '<path d="M12 21V8.6M12 8.6C9.2 8.6 8.2 6.2 8.2 4c2.5 0 3.8 2 3.8 4.6zM12 8.6c2.8 0 3.8-2.4 3.8-4.6-2.5 0-3.8 2-3.8 4.6zM12 14.2c-2.8 0-3.8-2.4-3.8-4.6 2.5 0 3.8 2 3.8 4.6zM12 14.2c2.8 0 3.8-2.4 3.8-4.6-2.5 0-3.8 2-3.8 4.6z"/>',
  magnet: '<path d="M6 4.2v7.6a6 6 0 0 0 12 0V4.2h-3.8v7.6a2.2 2.2 0 0 1-4.4 0V4.2z"/><path d="M6 8h3.8M14.2 8H18"/>',
  plug: '<path d="M9 3.4v4.4M15 3.4v4.4M6.2 7.8h11.6v3a5.8 5.8 0 0 1-11.6 0zM12 16.6v4"/>',
  sparkle: '<path d="m12 3.4 1.9 5.1 5.1 1.9-5.1 1.9L12 17.4l-1.9-5.1L5 10.4l5.1-1.9z"/><path d="M18.4 15.4v4M16.4 17.4h4"/>',
  book: '<path d="M4.4 5.4c0-1.1.9-2 2-2h13.2v15.2H6.4a2 2 0 0 0-2 2z"/><path d="M4.4 20.6V5.4M8.4 7.4h7.2"/>',
  arrow: '<path d="M4.6 12h14.8M13.4 6l6 6-6 6"/>',
  chevron: '<path d="m9.4 5.4 6.6 6.6-6.6 6.6"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>',
  'trend-down': '<path d="m3.6 7.2 5.6 5.6 4-4 7.2 7.2M15 16h5.4v-5.4"/>',
  hand: '<path d="M8.6 11.4V5.8a1.4 1.4 0 0 1 2.8 0v4.6M11.4 10.2V4.6a1.4 1.4 0 0 1 2.8 0v5.8M14.2 10.4V6.2a1.4 1.4 0 0 1 2.8 0v7.4c0 4-2.6 6.8-6.2 6.8-2.4 0-3.8-1-5.2-3l-2.4-3.6a1.4 1.4 0 0 1 2.3-1.6l1.1 1.4V8.4a1.4 1.4 0 0 1 2.8 0"/>',
  gauge: '<path d="M4.2 16.6a8.4 8.4 0 1 1 15.6 0"/><path d="m12 13.4 3.4-4.2"/><circle cx="12" cy="13.6" r="1.2"/>',
  pin: '<path d="M12 21s-6.4-5.6-6.4-10.6a6.4 6.4 0 0 1 12.8 0C18.4 15.4 12 21 12 21z"/><circle cx="12" cy="10.4" r="2.4"/>',
  question: '<circle cx="12" cy="12" r="8.6"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.5M12 16.8h.01"/>',
  mail: '<rect x="3.6" y="5.6" width="16.8" height="12.8" rx="2"/><path d="m4.4 7 7.6 6 7.6-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>',
  bin: '<path d="M4.6 7h14.8l-1.4 13H6z"/><path d="M3.4 7h17.2M9.4 7V4.2h5.2V7"/>'
};

/** Emoji → icon name. Unlisted emoji are removed. */
const EMOJI = {
  '💰': 'coin', '💵': 'coin', '💸': 'coin', '🪙': 'coin', '💲': 'coin', '🤑': 'coin',
  '⚡': 'bolt', '🔋': 'bolt', '🔌': 'plug',
  '👥': 'people', '👷': 'people', '🧑': 'people', '👤': 'people', '👨': 'people', '👩': 'people', '🧑‍🤝‍🧑': 'people',
  '⭐': 'star', '🌟': 'star', '✨': 'sparkle', '🎉': 'sparkle', '🎊': 'sparkle', '🥳': 'sparkle',
  '😊': 'smile', '🙂': 'smile', '😀': 'smile', '😃': 'smile', '😄': 'smile',
  '🎓': 'education', '📚': 'book', '📖': 'book', '🏫': 'education',
  '❤️': 'heart', '❤': 'heart', '💚': 'heart', '🩺': 'hospital', '🏥': 'hospital', '💊': 'hospital',
  '♻️': 'recycle', '♻': 'recycle', '🔁': 'recycle', '🔄': 'recycle', '🌱': 'leaf', '🌿': 'leaf', '🍃': 'leaf',
  '🏭': 'factory', '🏗️': 'crane', '🏗': 'crane', '🚧': 'crane', '🔨': 'crane', '🔧': 'gear', '⚙️': 'gear', '🛠️': 'gear',
  '👆': 'pointer', '👉': 'arrow', '➡️': 'arrow', '🖐️': 'hand', '✋': 'hand',
  '🛣️': 'road', '🛣': 'road', '🚜': 'trash', '🗑️': 'bin', '🗑': 'bin', '🧹': 'trash',
  '⏸': 'pause', '⏸️': 'pause', '▶': 'play', '▶️': 'play',
  '🏠': 'house', '🏡': 'house', '🏘️': 'house', '🏢': 'house', '🏙️': 'house', '🏛️': 'columns', '🏛': 'columns',
  '📦': 'box', '🛒': 'cart', '🧱': 'bricks', '🎯': 'target', '📊': 'chart', '📈': 'trend', '📉': 'trend-down',
  '💾': 'save', '📂': 'folder', '📁': 'folder', '🗺️': 'map', '🗺': 'map', '❓': 'help', '❔': 'help',
  '✅': 'check-circle', '✔️': 'check', '☑️': 'check', '⚠️': 'warning', '⚠': 'warning', '🚨': 'warning', '❗': 'warning',
  'ℹ️': 'info', '❌': 'error', '⛔': 'error', '🚫': 'error', '🔒': 'lock', '🔐': 'lock', '🔓': 'lock',
  '☀️': 'sun', '☀': 'sun', '🌞': 'sun', '🌬️': 'wind', '💨': 'wind', '🌊': 'water', '💧': 'water', '🚰': 'water',
  '🔥': 'flame', '🌳': 'tree', '🌲': 'tree', '🌴': 'tree', '🏪': 'shop', '🏬': 'shop', '🛍️': 'shop',
  '📢': 'megaphone', '📣': 'megaphone', '💡': 'bulb', '🧠': 'bulb', '🏆': 'trophy', '🥇': 'trophy', '🏅': 'trophy',
  '🌍': 'globe', '🌎': 'globe', '🌐': 'globe', '🚗': 'car', '🚙': 'car', '🚚': 'truck', '🚛': 'truck',
  '👕': 'shirt', '🧵': 'shirt', '💻': 'chip', '📱': 'chip', '🖥️': 'chip', '🌾': 'wheat', '🚜‍': 'trash',
  '🧲': 'magnet', '⏱️': 'clock', '⏰': 'clock', '⌛': 'clock', '⏳': 'clock', '📋': 'book', '📝': 'book',
  '📍': 'pin', '✉️': 'mail', '🏝️': 'map', '🏝': 'map', '🔩': 'gear', '⛏️': 'crane', '🪨': 'bricks', '🧪': 'sparkle',
  '🎮': 'star', '👋': 'hand', '🤝': 'people', '💪': 'star', '🔔': 'info', '😢': 'warning', '😟': 'warning',
  '😞': 'warning', '😡': 'warning', '🤒': 'heart', '🏃': 'people', '🚀': 'trend', '🌡️': 'gauge', '🛢️': 'factory'
};

const SPRITE_ID = 'cw-icon-sprite';

function injectSprite() {
  if (document.getElementById(SPRITE_ID)) return;
  const symbols = Object.entries(P)
    .map(([name, body]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${body}</symbol>`)
    .join('');
  const holder = document.createElement('div');
  holder.innerHTML = `<svg id="${SPRITE_ID}" xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${symbols}</svg>`;
  document.body.prepend(holder.firstChild);
}

/** Painted icons (Cozy UI style) that replace the line icons where available */
const ART = {
  coin: 'coin', bolt: 'energy', people: 'people', star: 'level', smile: 'wellbeing', education: 'education',
  heart: 'health', leaf: 'sustainability', recycle: 'cat-recycling', factory: 'cat-industry', pointer: 'inspect',
  crane: 'build', road: 'road', trash: 'demolish', bin: 'cat-recycling', pause: 'pause', play: 'play', menu: 'menu',
  close: 'close', error: 'close', 'rotate-left': 'rotate-left', 'rotate-right': 'rotate-right', plus: 'zoom-in',
  minus: 'zoom-out', home: 'home', house: 'cat-city', box: 'storage', cart: 'market', shop: 'market',
  bricks: 'materials', target: 'goals', chart: 'scores', trend: 'statistics', columns: 'policies', save: 'save',
  folder: 'load', map: 'scenarios', help: 'help', question: 'help', 'check-circle': 'check', check: 'check',
  warning: 'warning', info: 'info', lock: 'lock', sun: 'sun', water: 'water', bulb: 'bulb', trophy: 'trophy',
  book: 'tutorial', sparkle: 'level', globe: 'sustainability', wind: 'energy', flame: 'energy', plug: 'energy',
  tree: 'sustainability', megaphone: 'help', hospital: 'health', gear: 'build', truck: 'materials', hand: 'inspect'
};

/** Icon markup: a painted icon when one exists, otherwise the line icon */
export function icon(name, cls = '') {
  if (ART[name]) {
    return `<img class="icon icon-img ${cls}" src="/ui/icons/${ART[name]}.webp" alt="" draggable="false">`;
  }
  if (!P[name]) return '';
  return `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
}

export function hasIcon(name) {
  return !!P[name];
}

// Emoji, optional variation selector / skin tone / ZWJ sequences
const EMOJI_RE = /(?:\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}️?)*)/gu;
const HAS_EMOJI = /\p{Extended_Pictographic}/u;
// Characters that are pictographic but used as normal typography here
const KEEP = new Set(['©', '®', '™', '↔', '↕', '↩', '↪', '▪', '▫', '◻', '◼', '★', '☆', '✓', '✕', '✗', '‼', '⁉', '〰', '↗', '↘', '↙', '↖']);

function lookup(emoji) {
  return EMOJI[emoji] ?? EMOJI[emoji.replace(/️/g, '')] ?? EMOJI[emoji + '️'] ?? null;
}

/** Plain text without emoji (for titles, confirm() texts, attributes) */
export function stripEmoji(text) {
  if (!text || !HAS_EMOJI.test(text)) return text;
  return text
    .replace(EMOJI_RE, (m) => (KEEP.has(m) ? m : ''))
    .replace(/\s{2,}/g, ' ')
    .replace(/^\s+/, '');
}

function convertTextNode(node) {
  const text = node.nodeValue;
  if (!text || !HAS_EMOJI.test(text)) return;
  const parent = node.parentNode;
  if (!parent || parent.closest?.('svg, textarea, script, style')) return;

  const frag = document.createDocumentFragment();
  let last = 0;
  let changed = false;
  text.replace(EMOJI_RE, (match, offset) => {
    if (KEEP.has(match)) return match;
    changed = true;
    frag.append(text.slice(last, offset));
    const name = lookup(match);
    if (name) {
      const span = document.createElement('span');
      span.className = 'icon-inline';
      span.innerHTML = icon(name);
      frag.append(span);
    }
    last = offset + match.length;
    return match;
  });
  if (!changed) return;
  let rest = text.slice(last);
  frag.append(rest);
  // Tidy up spacing left by removed emoji at the start
  const first = frag.firstChild;
  if (first && first.nodeType === 3) first.nodeValue = first.nodeValue.replace(/^\s+/, '');
  parent.replaceChild(frag, node);
}

function convertTree(root) {
  if (root.nodeType === 3) return convertTextNode(root);
  if (root.nodeType !== 1 || root.closest?.('svg')) return;
  if (root.title && HAS_EMOJI.test(root.title)) root.title = stripEmoji(root.title);
  if (!HAS_EMOJI.test(root.textContent)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(convertTextNode);
}

let observer = null;

/** Swap line icons written into the HTML for their painted versions */
function upgradeStaticIcons(root = document) {
  root.querySelectorAll?.('svg.icon').forEach((svg) => {
    const name = svg.querySelector('use')?.getAttribute('href')?.replace('#i-', '');
    if (!name || !ART[name]) return;
    const extra = [...svg.classList].filter((c) => c !== 'icon').join(' ');
    svg.outerHTML = icon(name, extra);
  });
}

export function startIconSystem() {
  injectSprite();
  upgradeStaticIcons();
  convertTree(document.body);
  if (observer) return;
  observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') convertTextNode(r.target);
      else r.addedNodes.forEach(convertTree);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });

  // Native dialogs can't show icons
  const nativeConfirm = window.confirm.bind(window);
  const nativeAlert = window.alert.bind(window);
  window.confirm = (msg) => nativeConfirm(stripEmoji(String(msg ?? '')));
  window.alert = (msg) => nativeAlert(stripEmoji(String(msg ?? '')));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startIconSystem, { once: true });
} else {
  startIconSystem();
}
