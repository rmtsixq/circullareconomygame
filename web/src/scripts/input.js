/**
 * Unified mouse / touch / pen input for the city view (Pointer Events).
 *
 * Touch:  tap = use tool · drag = move map (or draw roads with the road tool)
 *         pinch = zoom · two fingers = move map · twist = rotate
 * Mouse:  click = use tool · left drag = move map (or draw roads)
 *         right drag = rotate · middle drag = move map · wheel = zoom
 * Keys:   WASD / arrows = move · Q / E = rotate · + / - = zoom · Esc = select tool
 */

/** Movement (px) before a press becomes a drag */
const TAP_SLOP_MOUSE = 6;
const TAP_SLOP_TOUCH = 12;
/** Twist (degrees) needed before a two-finger gesture starts rotating */
const TWIST_THRESHOLD = 15;
/** Tools that are applied continuously while dragging */
const PAINT_TOOLS = new Set(['road']);

export class InputManager {
  /** Last known pointer position (client coordinates) */
  mouse = { x: 0, y: 0 };

  /** True while the mouse is over the canvas (hover highlight) */
  isHovering = false;

  /** Map of active pointers */
  #pointers = new Map();

  /** 'idle' | 'pending' | 'pan' | 'paint' | 'rotate' | 'gesture' | 'wait' */
  #mode = 'idle';

  #gesture = null;

  /**
   * @param {HTMLElement} element
   * @param {import('./camera.js').CameraManager} cameraManager
   * @param {import('./game.js').Game} game
   */
  constructor(element, cameraManager, game) {
    this.element = element;
    this.camera = cameraManager;
    this.game = game;

    element.style.touchAction = 'none';

    element.addEventListener('pointerdown', this.#onPointerDown.bind(this));
    element.addEventListener('pointermove', this.#onPointerMove.bind(this));
    element.addEventListener('pointerup', this.#onPointerUp.bind(this));
    element.addEventListener('pointercancel', this.#onPointerCancel.bind(this));
    element.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') {
        this.isHovering = false;
        this.game.clearHover();
      }
    });
    element.addEventListener('wheel', this.#onWheel.bind(this), { passive: false });
    element.addEventListener('contextmenu', (event) => event.preventDefault());

    window.addEventListener('keydown', this.#onKeyDown.bind(this));
  }

  get isDragging() {
    return this.#mode === 'pan' || this.#mode === 'paint' || this.#mode === 'rotate' || this.#mode === 'gesture';
  }

  #onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button > 2) return;

    try {
      this.element.setPointerCapture(event.pointerId);
    } catch (e) {
      // Ignore (pointer may already be gone)
    }

    this.#pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      type: event.pointerType,
      button: event.button
    });

    this.mouse.x = event.clientX;
    this.mouse.y = event.clientY;

    if (this.#pointers.size === 1) {
      if (event.pointerType === 'mouse' && event.button === 2) {
        this.#mode = 'rotate';
      } else if (event.pointerType === 'mouse' && event.button === 1) {
        this.#mode = 'pan';
      } else {
        this.#mode = 'pending';
      }
    } else if (this.#pointers.size === 2) {
      if (this.#mode === 'paint') this.game.endPaint();
      this.#startGesture();
    }
  }

  #onPointerMove(event) {
    this.mouse.x = event.clientX;
    this.mouse.y = event.clientY;

    const pointer = this.#pointers.get(event.pointerId);

    if (!pointer) {
      // Plain mouse hover
      if (event.pointerType === 'mouse') {
        this.isHovering = true;
        this.game.setHover(event.clientX, event.clientY);
      }
      return;
    }

    const prevX = pointer.x;
    const prevY = pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    switch (this.#mode) {
      case 'pending': {
        const slop = pointer.type === 'mouse' ? TAP_SLOP_MOUSE : TAP_SLOP_TOUCH;
        if (Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) > slop) {
          const tool = window.ui?.activeToolId;
          if (PAINT_TOOLS.has(tool)) {
            this.#mode = 'paint';
            this.game.paintAt(pointer.startX, pointer.startY);
            this.game.paintAt(pointer.x, pointer.y);
          } else {
            this.#mode = 'pan';
            this.camera.panScreen(pointer.startX, pointer.startY, pointer.x, pointer.y);
          }
        }
        break;
      }
      case 'pan':
        this.camera.panScreen(prevX, prevY, pointer.x, pointer.y);
        break;
      case 'paint':
        this.game.paintAt(pointer.x, pointer.y);
        break;
      case 'rotate':
        this.camera.rotate(-(pointer.x - prevX) * 0.3);
        break;
      case 'gesture':
        this.#updateGesture();
        break;
      default:
        break;
    }

    if (event.pointerType === 'mouse') {
      this.game.setHover(event.clientX, event.clientY);
    }
  }

  #onPointerUp(event) {
    const pointer = this.#pointers.get(event.pointerId);
    if (!pointer) return;
    this.#pointers.delete(event.pointerId);

    if (this.#mode === 'pending' && this.#pointers.size === 0) {
      this.game.tapAt(pointer.x, pointer.y, pointer.type);
    }

    this.#finishPointer();
  }

  #onPointerCancel(event) {
    if (!this.#pointers.has(event.pointerId)) return;
    this.#pointers.delete(event.pointerId);
    this.#finishPointer();
  }

  #finishPointer() {
    if (this.#pointers.size === 0) {
      if (this.#mode === 'paint') this.game.endPaint();
      this.#mode = 'idle';
      this.#gesture = null;
    } else if (this.#mode === 'gesture') {
      // One finger still down after a pinch: ignore it until it is lifted
      this.#mode = 'wait';
      this.#gesture = null;
    }
  }

  #gesturePoints() {
    const [a, b] = [...this.#pointers.values()];
    return {
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI
    };
  }

  #startGesture() {
    this.#mode = 'gesture';
    const p = this.#gesturePoints();
    this.#gesture = { ...p, twist: 0, rotating: false };
  }

  #updateGesture() {
    if (!this.#gesture || this.#pointers.size < 2) return;
    const p = this.#gesturePoints();
    const g = this.#gesture;

    // Two-finger pan
    this.camera.panScreen(g.cx, g.cy, p.cx, p.cy);

    // Pinch zoom around the fingers
    const factor = p.distance / g.distance;
    if (Number.isFinite(factor) && factor > 0) {
      this.camera.zoomAt(factor, p.cx, p.cy);
    }

    // Twist rotation (only after a clear twist, so pinching doesn't rotate)
    let deltaAngle = p.angle - g.angle;
    if (deltaAngle > 180) deltaAngle -= 360;
    if (deltaAngle < -180) deltaAngle += 360;
    g.twist += deltaAngle;
    if (!g.rotating && Math.abs(g.twist) > TWIST_THRESHOLD) {
      g.rotating = true;
    }
    if (g.rotating) {
      this.camera.rotate(-deltaAngle);
    }

    g.cx = p.cx;
    g.cy = p.cy;
    g.distance = p.distance;
    g.angle = p.angle;
  }

  #onWheel(event) {
    event.preventDefault();
    // Trackpad pinch arrives as ctrl+wheel
    const intensity = event.ctrlKey ? 0.01 : 0.0015;
    const delta = event.deltaMode === 1 ? event.deltaY * 30 : event.deltaY;
    this.camera.zoomAt(Math.exp(-delta * intensity), event.clientX, event.clientY);
  }

  #onKeyDown(event) {
    const target = event.target;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
      return;
    }
    if (!window.game?.city) return;

    const step = 60;
    switch (event.key) {
      case 'ArrowUp': case 'w': case 'W':
        this.camera.panBy(0, step);
        break;
      case 'ArrowDown': case 's': case 'S':
        this.camera.panBy(0, -step);
        break;
      case 'ArrowLeft': case 'a': case 'A':
        this.camera.panBy(step, 0);
        break;
      case 'ArrowRight': case 'd': case 'D':
        this.camera.panBy(-step, 0);
        break;
      case 'q': case 'Q':
        this.camera.rotateStep(-1);
        break;
      case 'e': case 'E':
        this.camera.rotateStep(1);
        break;
      case '+': case '=':
        this.camera.zoomAt(1.2);
        break;
      case '-': case '_':
        this.camera.zoomAt(1 / 1.2);
        break;
      case 'Escape':
        window.ui?.handleEscape?.();
        break;
      case ' ':
        if (!event.repeat) {
          event.preventDefault();
          window.ui?.togglePause();
        }
        break;
      default:
        return;
    }
  }
}
