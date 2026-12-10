import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import modelDefinitions from './models.js';

// Use base URL from import.meta.env or fallback to '/'
const baseUrl = import.meta.env.BASE_URL || '/';

/**
 * Models that must be available before the game starts (empty map, roads,
 * player house and the buildings used by the tutorial). Everything else is
 * streamed in the background and shown as a simple placeholder until it arrives.
 */
const CORE_MODELS = [
  'grass',
  'road-straight', 'road-end', 'road-corner', 'road-three-way', 'road-four-way',
  'under-construction',
  'residential-A1', 'residential-B1', 'residential-C1',
  'solar-panel-1',
  'textile-factory-A1',
];

/** Number of model files downloaded at the same time */
const MAX_PARALLEL_DOWNLOADS = 4;

/** The game never waits longer than this for the core models (ms) */
const CORE_TIMEOUT = 20000;

export class AssetManager {
  textureLoader = new THREE.TextureLoader();
  gltfLoader = new GLTFLoader();

  textures = {
    'base': this.#loadTexture(`${baseUrl}textures/base.png`),
    'specular': this.#loadTexture(`${baseUrl}textures/specular.png`),
    'grid': this.#loadTexture(`${baseUrl}textures/grid.png`),
  };

  statusIcons = {
    'no-power': this.#loadTexture(`${baseUrl}statusIcons/no-power.png`, true),
    'no-road-access': this.#loadTexture(`${baseUrl}statusIcons/no-road-access.png`, true),
    'critical-waste': this.#createWarningIcon(),
    'missing-resources': this.#createMaterialShortageIcon()
  };

  /**
   * Definitions of every model the game knows about (see models.js).
   * A key existing here does NOT mean the model has finished downloading;
   * use `isLoaded()` for that. `getModel()` always works for known keys.
   */
  models = modelDefinitions;

  /** Prepared (scaled/rotated/material-replaced) model templates by key */
  #templates = {};
  /** url -> { url, keys, state: 'idle'|'queued'|'loading'|'loaded'|'failed' } */
  #files = new Map();
  #queue = [];
  #activeDownloads = 0;
  /** model key -> Set of SimObjects showing a placeholder for that key */
  #waiting = new Map();
  #coreUrls = new Set();
  #coreFinished = 0;
  #coreResolved = false;
  #resolveReady = () => { };
  #progressListeners = new Set();
  #atlasMaterial = null;
  #placeholderGeometries = {};
  #warnedUnknown = new Set();

  /**
   * Resolves when the core models are loaded (or after a timeout, so the game
   * can never get stuck on the loading screen because of a single file)
   * @type {Promise<void>}
   */
  ready;

  constructor() {
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    this.#atlasMaterial = new THREE.MeshLambertMaterial({
      map: this.textures.base,
      specularMap: this.textures.specular
    });

    // Group the model keys by file so each file is downloaded only once
    for (const [key, meta] of Object.entries(modelDefinitions)) {
      const url = `${baseUrl}models/${meta.filename}`;
      let file = this.#files.get(url);
      if (!file) {
        file = { url, keys: [], state: 'idle' };
        this.#files.set(url, file);
      }
      file.keys.push(key);
    }

    for (const key of CORE_MODELS) {
      const file = this.#fileForKey(key);
      if (file) this.#coreUrls.add(file.url);
    }

    this.ready = new Promise((resolve) => {
      this.#resolveReady = resolve;
    });

    // Core files first, then vehicles (visible as soon as roads exist), then the rest
    for (const url of this.#coreUrls) this.#enqueue(url);
    for (const [key, meta] of Object.entries(modelDefinitions)) {
      if (meta.type === 'vehicle') this.#enqueue(this.#fileForKey(key).url);
    }
    for (const url of this.#files.keys()) this.#enqueue(url);

    if (this.#coreUrls.size === 0) this.#finishCore();
    setTimeout(() => this.#finishCore(), CORE_TIMEOUT);

    this.#pump();
  }

  /**
   * Registers a callback for core-model loading progress
   * @param {(loaded: number, total: number) => void} callback
   */
  onProgress(callback) {
    this.#progressListeners.add(callback);
    callback(this.#coreFinished, this.#coreUrls.size);
    return () => this.#progressListeners.delete(callback);
  }

  /**
   * @param {string} name
   * @returns {boolean} True if the model key is defined in models.js
   */
  hasModel(name) {
    return Object.prototype.hasOwnProperty.call(modelDefinitions, name);
  }

  /**
   * @param {string} name
   * @returns {boolean} True if the model has been downloaded and is ready to use
   */
  isLoaded(name) {
    return !!this.#templates[name];
  }

  /**
   * Returns the keys of all loaded models of a given type (e.g. 'vehicle')
   * @param {string} type
   * @returns {string[]}
   */
  getLoadedModelNames(type) {
    return Object.keys(this.#templates).filter((key) => modelDefinitions[key]?.type === type);
  }

  /**
   * Returns a cloned copy of a mesh. If the model is still downloading, a
   * lightweight placeholder is returned and `simObject.refreshView()` is
   * called again once the real model is available.
   * @param {string} name The name of the mesh to retrieve
   * @param {Object} simObject The SimObject object that corresponds to this mesh
   * @param {boolean} transparent True if materials should be transparent. Default is false.
   * @returns {THREE.Object3D | null} null only for unknown model names
   */
  getModel(name, simObject, transparent = false) {
    const template = this.#templates[name];

    if (!template) {
      if (!this.hasModel(name)) {
        if (!this.#warnedUnknown.has(name)) {
          this.#warnedUnknown.add(name);
          console.warn(`Model "${name}" is not defined in models.js`);
        }
        return null;
      }

      // Known model that is not downloaded yet: prioritize it and show a placeholder
      const file = this.#fileForKey(name);
      if (file.state !== 'failed') {
        if (simObject) {
          if (!this.#waiting.has(name)) this.#waiting.set(name, new Set());
          this.#waiting.get(name).add(simObject);
        }
        this.#enqueue(file.url, true);
        this.#pump();
      }
      return this.#createPlaceholder(name, simObject, transparent);
    }

    const mesh = template.clone();

    // Clone materials so each object has a unique material
    // This is so we can set the modify the texture of each
    // mesh independently (e.g. highlight on mouse over,
    // abandoned buildings, etc.))
    mesh.traverse((obj) => {
      obj.userData = simObject;
      if (obj.material) {
        obj.material = obj.material.clone();
        obj.material.transparent = transparent;
      }
    });

    return mesh;
  }

  #fileForKey(key) {
    const meta = modelDefinitions[key];
    if (!meta) return null;
    return this.#files.get(`${baseUrl}models/${meta.filename}`) ?? null;
  }

  #enqueue(url, urgent = false) {
    const file = this.#files.get(url);
    if (!file) return;

    if (file.state === 'idle') {
      file.state = 'queued';
      if (urgent) this.#queue.unshift(url);
      else this.#queue.push(url);
    } else if (file.state === 'queued' && urgent) {
      const index = this.#queue.indexOf(url);
      if (index > 0) {
        this.#queue.splice(index, 1);
        this.#queue.unshift(url);
      }
    }
  }

  #pump() {
    while (this.#activeDownloads < MAX_PARALLEL_DOWNLOADS && this.#queue.length > 0) {
      const url = this.#queue.shift();
      const file = this.#files.get(url);
      if (!file || file.state !== 'queued') continue;
      this.#download(file);
    }
  }

  #download(file) {
    file.state = 'loading';
    this.#activeDownloads++;

    const done = () => {
      this.#activeDownloads--;
      if (this.#coreUrls.has(file.url)) {
        this.#coreFinished++;
        this.#notifyProgress();
        if (this.#coreFinished >= this.#coreUrls.size) this.#finishCore();
      }
      this.#pump();
    };

    this.gltfLoader.load(
      file.url,
      (gltf) => {
        try {
          file.state = 'loaded';
          for (const key of file.keys) {
            this.#templates[key] = this.#prepareTemplate(gltf.scene, modelDefinitions[key]);
          }
        } catch (error) {
          file.state = 'failed';
          console.error(`Failed to prepare model ${file.url}`, error);
        }
        done();
        if (file.state === 'loaded') {
          for (const key of file.keys) this.#refreshWaiting(key);
        }
      },
      undefined,
      (error) => {
        file.state = 'failed';
        console.error(`Failed to load model ${file.url}`, error);
        for (const key of file.keys) this.#waiting.delete(key);
        done();
      }
    );
  }

  /**
   * Creates a ready-to-clone template for a model key
   */
  #prepareTemplate(scene, { filename, type, scale = 1, rotation = 0, receiveShadow = true, castShadow = true, preserveMaterials = false }) {
    const mesh = scene.clone();
    mesh.name = filename;

    mesh.traverse((obj) => {
      if (obj.material) {
        if (!preserveMaterials) {
          obj.material = this.#atlasMaterial;
        }
        obj.receiveShadow = receiveShadow;
        obj.castShadow = type === 'vehicle' ? false : castShadow;
      }
    });

    mesh.rotation.set(0, THREE.MathUtils.degToRad(rotation), 0);
    mesh.scale.set(scale / 30, scale / 30, scale / 30);
    return mesh;
  }

  /**
   * Swaps placeholders for the real model once it has loaded
   */
  #refreshWaiting(key) {
    const waiting = this.#waiting.get(key);
    if (!waiting) return;
    this.#waiting.delete(key);

    const city = window.game?.city;
    for (const simObject of waiting) {
      // Skip objects that were removed from the scene in the meantime
      if (!simObject?.parent || typeof simObject.refreshView !== 'function') continue;
      try {
        simObject.refreshView(city);
      } catch (error) {
        console.warn(`Could not refresh ${simObject.name} after loading ${key}`, error);
      }
    }
  }

  #finishCore() {
    if (this.#coreResolved) return;
    this.#coreResolved = true;
    this.#notifyProgress();
    this.#resolveReady();
  }

  #notifyProgress() {
    const total = this.#coreUrls.size;
    const loaded = this.#coreResolved ? total : this.#coreFinished;
    for (const callback of this.#progressListeners) {
      try {
        callback(loaded, total);
      } catch (error) {
        console.warn(error);
      }
    }
  }

  /**
   * Simple box shown while a model is downloading (or if it failed to load)
   */
  #createPlaceholder(name, simObject, transparent) {
    const type = modelDefinitions[name]?.type;
    let geometryKey = 'building';
    let color = 0xc7d3dc;
    if (type === 'terrain') {
      geometryKey = 'terrain';
      color = 0x7cb342;
    } else if (type === 'road') {
      geometryKey = 'road';
      color = 0x5f6368;
    } else if (type === 'vehicle') {
      geometryKey = 'vehicle';
      color = 0xffffff;
    }

    if (!this.#placeholderGeometries[geometryKey]) {
      let geometry;
      switch (geometryKey) {
        case 'terrain':
          geometry = new THREE.BoxGeometry(1, 0.1, 1);
          geometry.translate(0, -0.05, 0);
          break;
        case 'road':
          geometry = new THREE.BoxGeometry(1, 0.02, 1);
          geometry.translate(0, 0.01, 0);
          break;
        case 'vehicle':
          geometry = new THREE.BoxGeometry(0.2, 0.08, 0.1);
          geometry.translate(0, 0.04, 0);
          break;
        default:
          geometry = new THREE.BoxGeometry(0.6, 0.35, 0.6);
          geometry.translate(0, 0.175, 0);
      }
      this.#placeholderGeometries[geometryKey] = geometry;
    }

    const material = new THREE.MeshLambertMaterial({
      color,
      transparent: true,
      opacity: transparent ? 0.5 : 0.85
    });
    const mesh = new THREE.Mesh(this.#placeholderGeometries[geometryKey], material);
    mesh.name = `placeholder:${name}`;
    mesh.userData = simObject;
    mesh.receiveShadow = true;
    mesh.castShadow = geometryKey === 'building';
    return mesh;
  }

  /**
   * Loads the texture at the specified URL
   * @param {string} url
   * @returns {THREE.Texture} A texture object
   */
  #loadTexture(url, flipY = false) {
    const texture = this.textureLoader.load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = flipY;
    return texture;
  }

  /**
   * Create a warning icon texture dynamically
   * @returns {THREE.Texture}
   */
  #createWarningIcon() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');

    // Draw warning triangle
    context.fillStyle = '#FF9800';
    context.beginPath();
    context.moveTo(32, 8);
    context.lineTo(56, 52);
    context.lineTo(8, 52);
    context.closePath();
    context.fill();

    // Draw exclamation mark
    context.fillStyle = '#FFFFFF';
    context.font = 'bold 32px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('!', 32, 34);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /**
   * Create a material shortage icon texture dynamically
   * @returns {THREE.Texture}
   */
  #createMaterialShortageIcon() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');

    // Red circle background with white border
    context.fillStyle = '#f44336';
    context.beginPath();
    context.arc(32, 32, 28, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 3;
    context.stroke();

    // Box
    context.fillStyle = '#FFFFFF';
    context.fillRect(18, 20, 28, 20);
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(46, 20);
    context.lineTo(50, 16);
    context.lineTo(50, 36);
    context.lineTo(46, 40);
    context.stroke();
    context.beginPath();
    context.moveTo(18, 20);
    context.lineTo(22, 16);
    context.lineTo(50, 16);
    context.stroke();

    // X mark to indicate shortage
    context.strokeStyle = '#f44336';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(24, 28);
    context.lineTo(40, 44);
    context.moveTo(40, 28);
    context.lineTo(24, 44);
    context.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
}
