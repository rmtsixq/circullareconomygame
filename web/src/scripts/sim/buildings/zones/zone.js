import * as THREE from 'three';
import { DEG2RAD } from 'three/src/math/MathUtils.js';
import { DevelopmentModule, DevelopmentState } from '../modules/development.js';
import { Building } from '../building.js';

/**
 * Represents a zoned building such as residential, commercial or industrial
 */
export class Zone extends Building {
  /**
   * The mesh style to use when rendering
   * Residential: A, B, C, D, E, F
   * Commercial: A, B
   */
  style = 'A'; // Will be set in constructor

  /**
   * @type {DevelopmentModule}
   */
  development = new DevelopmentModule(this);

  constructor(x = 0, y = 0) {
    super(x, y);
    
    this.name = 'Zone';
    this.power.required = 10;
    
    // Style will be set in subclasses (CommercialZone, ResidentialZone)
    // Default to 'A' if not set
    if (!this.style) {
      this.style = 'A';
    }
    
    // Randomize the building rotation
    this.rotation.y = 90 * Math.floor(4 * Math.random()) * DEG2RAD;
  }

  refreshView() {
    let modelName;
    switch (this.development.state) {
      case DevelopmentState.underConstruction:
      case DevelopmentState.undeveloped:
        modelName = 'under-construction';
        break;
      default:
        modelName = `${this.type}-${this.style}${this.development.level}`;
        break;
    }

    if (!window.assetManager.hasModel(modelName)) {
      const level = this.development.level || 1;
      modelName = window.assetManager.hasModel(`${this.type}-A${level}`) ? `${this.type}-A${level}` : 'under-construction';
    }

    let mesh = window.assetManager.getModel(modelName, this);
    if (!mesh) return;

    // Tint building a dark color if it is abandoned
    if (this.development.state === DevelopmentState.abandoned) {
      mesh.traverse((obj) => {
        if (obj.material) {
          obj.material.color = new THREE.Color(0x707070);
        }
      });
    }
    
    this.setMesh(mesh);
  }

  simulate(city) {
    super.simulate(city);
    this.development.simulate(city);
  }

  /**
   * Returns an HTML representation of this object
   * @returns {string}
   */
  toHTML() {
    let html = super.toHTML();
    html += this.development.toHTML();
    return html;
  }
}