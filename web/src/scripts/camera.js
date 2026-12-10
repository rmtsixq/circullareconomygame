import * as THREE from 'three';

const DEG2RAD = Math.PI / 180.0;

// World units visible vertically when zoom = 1
const CAMERA_SIZE = 5;
const MIN_ZOOM = 0.12;
const MAX_ZOOM = 3.5;
// Fixed isometric-style pitch
const ELEVATION = 45;
// Speed of the animated 90° rotation (degrees per second)
const ROTATION_SPEED = 360;

const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/**
 * Orthographic city camera.
 * All movement is expressed in screen pixels so the map follows the finger/mouse 1:1.
 */
export class CameraManager {
  /**
   * @param {HTMLElement} element Element that contains the canvas
   */
  constructor(element) {
    this.element = element;

    const aspect = this.#aspect;
    this.camera = new THREE.OrthographicCamera(
      (CAMERA_SIZE * aspect) / -2,
      (CAMERA_SIZE * aspect) / 2,
      CAMERA_SIZE / 2,
      CAMERA_SIZE / -2, 1, 1000);
    this.camera.layers.enable(1);

    this.cameraOrigin = new THREE.Vector3(9.5, 0, 9.5);
    this.zoom = 0.5;
    this.azimuth = 225;
    this.targetAzimuth = 225;
    this.elevation = ELEVATION;
    this.bounds = { min: -1, max: 20 };

    this.raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();

    /** Incremented every time the view changes (used to refresh hover state) */
    this.version = 0;

    this.updateCameraPosition();
  }

  get #aspect() {
    const width = this.element.clientWidth || window.innerWidth;
    const height = this.element.clientHeight || window.innerHeight;
    return width / Math.max(1, height);
  }

  /**
   * Limits panning to the city area
   * @param {number} citySize
   */
  setCitySize(citySize) {
    this.bounds = { min: -1, max: citySize };
  }

  /**
   * Centers the camera on a tile and picks a zoom that fits the screen
   * @param {number} x
   * @param {number} z
   * @param {number} visibleUnits Approximate number of world units visible on the narrow screen side
   */
  focusOn(x, z, visibleUnits = this.defaultVisibleUnits) {
    this.cameraOrigin.set(x, 0, z);
    this.zoom = THREE.MathUtils.clamp(CAMERA_SIZE * Math.min(1, this.#aspect) / visibleUnits, MIN_ZOOM, MAX_ZOOM);
    this.updateCameraPosition();
  }

  /**
   * How many world units fit across the screen by default (closer on phones)
   * @type {number}
   */
  get defaultVisibleUnits() {
    return Math.min(window.innerWidth, window.innerHeight) < 600 ? 6.5 : 9;
  }

  /**
   * Applies any changes to camera position/orientation
   */
  updateCameraPosition() {
    this.cameraOrigin.x = THREE.MathUtils.clamp(this.cameraOrigin.x, this.bounds.min, this.bounds.max);
    this.cameraOrigin.z = THREE.MathUtils.clamp(this.cameraOrigin.z, this.bounds.min, this.bounds.max);

    this.camera.zoom = this.zoom;
    this.camera.position.x = 100 * Math.sin(this.azimuth * DEG2RAD) * Math.cos(this.elevation * DEG2RAD);
    this.camera.position.y = 100 * Math.sin(this.elevation * DEG2RAD);
    this.camera.position.z = 100 * Math.cos(this.azimuth * DEG2RAD) * Math.cos(this.elevation * DEG2RAD);
    this.camera.position.add(this.cameraOrigin);
    this.camera.lookAt(this.cameraOrigin);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.version++;
  }

  /**
   * Returns the point on the ground (y = 0) under a screen position
   * @param {number} clientX
   * @param {number} clientY
   * @param {THREE.Vector3} target
   * @returns {THREE.Vector3 | null}
   */
  groundPointAt(clientX, clientY, target = new THREE.Vector3()) {
    const rect = this.element.getBoundingClientRect();
    this._ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this._ndc, this.camera);
    return this.raycaster.ray.intersectPlane(GROUND_PLANE, target);
  }

  /**
   * Pans so the ground point under (fromX, fromY) moves to (toX, toY)
   */
  panScreen(fromX, fromY, toX, toY) {
    const before = this.groundPointAt(fromX, fromY);
    const after = this.groundPointAt(toX, toY);
    if (!before || !after) return;
    this.cameraOrigin.add(before.sub(after));
    this.updateCameraPosition();
  }

  /**
   * Pans by a screen-space offset in pixels (keyboard / buttons)
   */
  panBy(dxPixels, dyPixels) {
    const rect = this.element.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    this.panScreen(cx, cy, cx - dxPixels, cy - dyPixels);
  }

  /**
   * Zooms while keeping the ground point under the given screen position fixed
   * @param {number} factor > 1 zooms in, < 1 zooms out
   */
  zoomAt(factor, clientX, clientY) {
    const rect = this.element.getBoundingClientRect();
    if (clientX === undefined) {
      clientX = rect.left + rect.width / 2;
      clientY = rect.top + rect.height / 2;
    }

    const before = this.groundPointAt(clientX, clientY);
    this.zoom = THREE.MathUtils.clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    this.updateCameraPosition();
    const after = this.groundPointAt(clientX, clientY);
    if (before && after) {
      this.cameraOrigin.add(before.sub(after));
      this.updateCameraPosition();
    }
  }

  /**
   * Rotates the camera around the current focus point (free rotation)
   * @param {number} degrees
   */
  rotate(degrees) {
    this.azimuth += degrees;
    this.targetAzimuth = this.azimuth;
    this.updateCameraPosition();
  }

  /**
   * Animated rotation in 90° steps
   * @param {number} direction 1 or -1
   */
  rotateStep(direction) {
    // Snap to the classic isometric angles (45°, 135°, 225°, 315°)
    const base = Math.round((this.targetAzimuth - 45) / 90) * 90 + 45;
    this.targetAzimuth = base + 90 * direction;
  }

  /**
   * Advances camera animations
   * @param {number} dt Seconds since last frame
   */
  update(dt) {
    if (this.azimuth !== this.targetAzimuth) {
      const delta = this.targetAzimuth - this.azimuth;
      const step = Math.sign(delta) * Math.min(Math.abs(delta), ROTATION_SPEED * dt);
      this.azimuth += step;
      this.updateCameraPosition();
    }
  }

  resize() {
    const aspect = this.#aspect;
    this.camera.left = (CAMERA_SIZE * aspect) / -2;
    this.camera.right = (CAMERA_SIZE * aspect) / 2;
    this.camera.top = CAMERA_SIZE / 2;
    this.camera.bottom = CAMERA_SIZE / -2;
    this.updateCameraPosition();
  }
}
