// Dev-only tool (not part of the game bundle): renders building thumbnails and
// scenario covers from the game's own 3D models.
// In the browser console (dev server):  const m = await import('/scripts/dev/renderImages.js'); await m.renderBuildingThumbnails();
import * as THREE from 'three';
import { createBuilding } from '../sim/buildings/buildingFactory.js';
import { BUILDINGS } from '../buildCatalog.js';

const ENDPOINT = 'http://127.0.0.1:3999/save';
const DEG = Math.PI / 180;

function makeRenderer(width, height) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

function hideOverlays(root) {
  const hidden = [];
  root.traverse((o) => {
    if (o.isSprite && o.visible) { o.visible = false; hidden.push(o); }
  });
  return hidden;
}

function fitCamera(camera, box, azimuth, elevation, aspect, padding = 1.12) {
  const center = box.getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(
    Math.sin(azimuth * DEG) * Math.cos(elevation * DEG),
    Math.sin(elevation * DEG),
    Math.cos(azimuth * DEG) * Math.cos(elevation * DEG)
  );
  camera.position.copy(center).addScaledVector(dir, 60);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const inv = camera.matrixWorldInverse;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(inv);
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  let w = (maxX - minX) * padding, h = (maxY - minY) * padding;
  if (w / h > aspect) h = w / aspect; else w = h * aspect;
  camera.left = cx - w / 2; camera.right = cx + w / 2; camera.top = cy + h / 2; camera.bottom = cy - h / 2;
  camera.near = 1; camera.far = 200;
  camera.updateProjectionMatrix();
}

async function save(canvas, name, type = 'image/webp', quality = 0.88) {
  const blob = await new Promise((r) => canvas.toBlob(r, type, quality));
  await fetch(`${ENDPOINT}?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
  return blob.size;
}

function addLights(scene, target = new THREE.Vector3()) {
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(target.x - 10, 20, target.z + 4);
  sun.target.position.copy(target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 });
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target, new THREE.AmbientLight(0xffffff, 0.6));
}

export async function renderBuildingThumbnails(types = Object.keys(BUILDINGS), size = 256) {
  await window.assetManager?.ready;
  const city = window.game.city;
  const renderer = makeRenderer(size, size);
  const results = {};
  for (const type of types) {
    const scene = new THREE.Scene();
    addLights(scene);
    const building = createBuilding(0, 0, type);
    if (building.development) building.development.state = 'developed';
    if (type === 'road') building.position.set(0, 0, 0);
    building.refreshView(city);
    // Wait until the real model replaced the placeholder
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 50));
      building.refreshView(city);
      let meshes = 0; building.traverse((o) => { if (o.isMesh) meshes++; });
      if (meshes > 0 && i > 3) break;
    }
    building.position.set(0, 0, 0);
    building.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    hideOverlays(building);
    scene.add(building);
    building.updateMatrixWorld(true);
    const box = new THREE.Box3();
    building.traverse((o) => { if (o.isMesh && o.visible) box.expandByObject(o); });
    const camera = new THREE.OrthographicCamera();
    fitCamera(camera, box, 45, 32, 1, 1.08);
    renderer.render(scene, camera);
    results[type] = await save(renderer.domElement, `buildings/${type}.webp`);
    scene.remove(building);
  }
  renderer.dispose();
  return results;
}

/** Renders the current game view (the whole built-up area) as a wide cover image */
export async function renderCityCover(name, { width = 960, height = 600, azimuth = 45, elevation = 30, padding = 1.02, focusTypes = null, span = 4 } = {}) {
  const game = window.game;
  const city = game.city;
  const box = new THREE.Box3();
  if (focusTypes) {
    const pts = [];
    city.forEachBuilding((b) => { if (focusTypes.includes(b.type)) pts.push(new THREE.Vector3(b.x, 0, b.y)); });
    const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, pts.length));
    box.min.set(c.x - span, 0, c.z - span); box.max.set(c.x + span, 1.2, c.z + span);
  } else {
    city.forEachBuilding?.((b) => { b.traverse((o) => { if (o.isMesh && o.visible) box.expandByObject(o); }); });
  }
  const hidden = hideOverlays(game.scene);
  const renderer = makeRenderer(width, height);
  const camera = new THREE.OrthographicCamera();
  fitCamera(camera, box, azimuth, elevation, width / height, padding);
  game.scene.traverse((o) => { if (o.isDirectionalLight) o.shadow.needsUpdate = true; });
  renderer.shadowMap.autoUpdate = true;
  renderer.render(game.scene, camera);
  const bytes = await save(renderer.domElement, `scenarios/${name}.webp`, 'image/webp', 0.85);
  hidden.forEach((o) => (o.visible = true));
  renderer.dispose();
  return bytes;
}
