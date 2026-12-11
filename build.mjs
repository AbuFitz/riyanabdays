import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';

const photos = [
  'd9b64dc0-dd5e-4716-8af6-f30507df5aae.jpeg',
  '50263605-c824-4e25-a65f-fab86d262b38.jpeg',
  '8b2a28ce-43dc-4a06-8c47-0f4a0f346efc.jpeg',
  'IMG_0578.jpeg',
  'ddf5a097-ede9-4720-a8f5-3c30b8c6e35d.jpeg',
  '62d8558b-71a0-4199-adb6-491f0d74e43a.jpeg',
  'IMG_1193.jpeg',
  '6be34529-ce32-4d3a-b89f-188d75c49925.jpeg',
  'a9fa8b48-510a-4926-87de-2134fcdc9661.jpeg',
  'f289630a-fbd1-41e2-baf2-d9d1d7248404.jpeg',
];

await rm('dist/memories', { recursive: true, force: true });
await mkdir('dist/memories', { recursive: true });
const urls = await Promise.all(photos.map(async (name, index) => {
  const url = `memories/${index + 1}.webp`;
  await sharp(name).rotate().resize({
    width: 1800,
    height: 1800,
    fit: 'inside',
    withoutEnlargement: true,
  }).webp({ quality: 91 }).toFile(`dist/${url}`);
  return url;
}));

await writeFile('dist/memories.json', JSON.stringify(urls));
await Promise.all([
  copyFile('src/index.html', 'dist/index.html'),
  copyFile('src/style.css', 'dist/style.css'),
  copyFile('node_modules/kontra/LICENSE', 'dist/KONTRA-LICENSE.txt'),
  copyFile('node_modules/three/LICENSE', 'dist/THREE-LICENSE.txt'),
  copyFile('node_modules/canvas-confetti/LICENSE', 'dist/CONFETTI-LICENSE.txt'),
  build({ entryPoints: ['src/game.js'], bundle: true, outdir: 'dist', format: 'esm', splitting: true, minify: true }),
]);
