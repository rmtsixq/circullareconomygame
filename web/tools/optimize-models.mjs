/**
 * Optimizes the 3D models used by the game (see src/scripts/assets/models.js).
 *
 * - Models whose materials are replaced at runtime (preserveMaterials = false)
 *   lose their embedded textures and unused vertex attributes (vertex colors).
 * - Models that keep their own materials get their textures down-scaled and
 *   converted to WebP; normal / metal-roughness / occlusion maps are dropped
 *   because buildings are rendered far too small for them to matter.
 * - Very dense meshes are simplified, everything is welded, joined (fewer draw
 *   calls), quantized and compressed with EXT_meshopt_compression.
 *
 * Usage (from the web/ folder):
 *   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp
 *   node tools/optimize-models.mjs <sourceModelsDir> <outputModelsDir>
 *
 * The output file name of a `folder/scene.gltf` source is `folder.glb`.
 * Run it on the ORIGINAL (unoptimized) models only.
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, meshopt, flatten, join } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [srcDir, outDir] = process.argv.slice(2);
if (!srcDir || !outDir) {
  console.error('usage: node tools/optimize-models.mjs <sourceModelsDir> <outputModelsDir>');
  process.exit(1);
}

const models = (await import(pathToFileURL(path.join(here, '..', 'src', 'scripts', 'assets', 'models.js')).href)).default;

// Collect unique source files (a file can be used by several model keys)
const files = new Map();
for (const meta of Object.values(models)) {
  const src = meta.source ?? meta.filename;
  const prev = files.get(src);
  files.set(src, { preserve: !!meta.preserveMaterials || !!prev?.preserve });
}

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

fs.mkdirSync(outDir, { recursive: true });

const KEEP_ATTRIBUTES = new Set(['POSITION', 'NORMAL', 'TEXCOORD_0']);
let before = 0;
let after = 0;

function sizeOf(p) {
  const st = fs.statSync(p);
  return st.isDirectory() ? fs.readdirSync(p).reduce((a, f) => a + sizeOf(path.join(p, f)), 0) : st.size;
}

for (const [file, { preserve }] of files) {
  const input = path.join(srcDir, file);
  if (!fs.existsSync(input)) {
    console.warn(`skip (missing): ${file}`);
    continue;
  }
  const outName = file.endsWith('.gltf') ? `${path.dirname(file).replace(/[\/]/g, '_')}.glb` : file;
  const output = path.join(outDir, outName);

  const doc = await io.read(input);
  const root = doc.getRoot();

  if (!preserve) {
    // Materials are replaced by the shared texture atlas at runtime
    root.listTextures().forEach((t) => t.dispose());
    for (const mesh of root.listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        for (const semantic of prim.listSemantics()) {
          if (!KEEP_ATTRIBUTES.has(semantic)) prim.setAttribute(semantic, null);
        }
      }
    }
  } else {
    for (const mat of root.listMaterials()) {
      mat.setNormalTexture(null);
      mat.setOcclusionTexture(null);
      if (mat.getMetallicRoughnessTexture()) {
        mat.setMetallicRoughnessTexture(null);
        mat.setMetallicFactor(0);
        mat.setRoughnessFactor(Math.max(mat.getRoughnessFactor(), 0.75));
      }
      mat.setMetallicFactor(Math.min(mat.getMetallicFactor(), 0.2));
    }
  }

  let vertexCount = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) vertexCount += prim.getAttribute('POSITION')?.getCount() ?? 0;
  }

  // Dense meshes: drop normals so vertices can be shared and simplified.
  // glTF viewers (and three.js) render meshes without normals flat-shaded.
  const dense = vertexCount > 40000;
  if (dense) {
    for (const mesh of root.listMeshes()) {
      for (const prim of mesh.listPrimitives()) prim.setAttribute('NORMAL', null);
    }
  }

  const transforms = [
    dedup(),
    flatten(),
    join({ keepNamed: false }),
    weld(),
  ];
  if (dense) {
    transforms.push(simplify({ simplifier: MeshoptSimplifier, ratio: 20000 / vertexCount, error: 0.02 }));
  }
  transforms.push(
    prune({ keepAttributes: !preserve }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  await doc.transform(...transforms);

  await io.write(output, doc);

  const inSize = file.endsWith('.gltf') ? sizeOf(path.dirname(input)) : sizeOf(input);
  const outSize = sizeOf(output);
  before += inSize;
  after += outSize;
  let outVerts = 0;
  for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) outVerts += prim.getAttribute('POSITION')?.getCount() ?? 0;
  console.log(`${file.padEnd(42)} ${(inSize / 1024).toFixed(0).padStart(7)}K -> ${(outSize / 1024).toFixed(0).padStart(5)}K  verts ${vertexCount} -> ${outVerts}  prims ${root.listMeshes().reduce((a, m) => a + m.listPrimitives().length, 0)}  => ${outName}`);
}

console.log(`\nTOTAL ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(2)} MB`);
