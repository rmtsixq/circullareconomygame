import * as THREE from 'three';

const SELECTED_COLOR = 0x777722;
const HIGHLIGHTED_COLOR = 0x444444;

export class SimObject extends THREE.Object3D {
  /**
   * @type {THREE.Object3D?}
   */
  #mesh = null;
  /**
   * World position of the object
   * @type {THREE.Vector3}
   */
  #worldPos = new THREE.Vector3();

  #selected = false;
  #focused = false;

  /**
   * Emissive color used when the object is neither selected nor focused
   * (e.g. the golden glow of the City Hall)
   * @type {number}
   */
  baseEmissive = 0;

  /**
   * @param {number} x The x-coordinate of the object
   * @param {number} y The y-coordinate of the object
   */
  constructor(x = 0, y = 0) {
    super();
    this.name = 'SimObject';
    this.position.x = x;
    this.position.z = y;
  }

  get x() {
    this.getWorldPosition(this.#worldPos);
    return Math.round(this.#worldPos.x);
  }

  get y() {
    this.getWorldPosition(this.#worldPos);
    return Math.round(this.#worldPos.z);
  }

  /**
   * @type {THREE.Object3D?}
   */
  get mesh() {
    return this.#mesh;
  }

  /**
   * Replaces the visual representation of this object.
   * Only the old mesh is cleaned up - the simulation state is untouched.
   * @param {THREE.Object3D?} value
   */
  setMesh(value) {
    if (this.#mesh === value) return;

    if (this.#mesh) {
      this.#disposeMesh(this.#mesh);
      this.remove(this.#mesh);
    }

    this.#mesh = value;

    if (this.#mesh) {
      this.add(this.#mesh);
      this.#applyEmission();
    }

    if (window.game) window.game.shadowsDirty = true;
  }

  /**
   * Updates the state of this object by one simulation step
   * @param {any} city
   */
  simulate(city) {
    // Override in subclass
  }

  /**
   * @param {boolean} value
   */
  setSelected(value) {
    this.#selected = !!value;
    this.#applyEmission();
  }

  /**
   * @param {boolean} value
   */
  setFocused(value) {
    this.#focused = !!value;
    this.#applyEmission();
  }

  /**
   * Re-applies the highlight state (call after changing baseEmissive)
   */
  refreshHighlight() {
    this.#applyEmission();
  }

  #applyEmission() {
    if (!this.#mesh) return;
    const color = this.#selected ? SELECTED_COLOR : this.#focused ? HIGHLIGHTED_COLOR : this.baseEmissive;
    this.#mesh.traverse((obj) => {
      const material = obj.material;
      if (!material) return;
      if (Array.isArray(material)) {
        material.forEach((m) => m.emissive?.setHex(color));
      } else {
        material.emissive?.setHex(color);
      }
    });
  }

  /**
   * Frees the GPU resources owned by a mesh. Geometry is shared with the
   * model templates, so only the per-instance materials are disposed.
   * @param {THREE.Object3D} mesh
   */
  #disposeMesh(mesh) {
    mesh.traverse((obj) => {
      const material = obj.material;
      if (!material) return;
      if (Array.isArray(material)) {
        material.forEach((m) => m.dispose());
      } else {
        material.dispose();
      }
    });
  }

  /**
   * Handles any clean up needed before an object is removed
   */
  dispose() {
    if (this.#mesh) {
      this.#disposeMesh(this.#mesh);
    }
  }

  /**
   * Returns an HTML representation of this object
   * @returns {string}
   */
  toHTML() {
    return '';
  }
}
