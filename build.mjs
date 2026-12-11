import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';

const photos = (await readdir('.')).filter(name => /\.(jpe?g|png|webp|dng)$/i.test(name)).sort();
await mkdir('dist/memories', { recursive: true });

const urls = [];
for (const [index, name] of photos.entries()) {
  let input = name;
  if (name.toLowerCase().endsWith('.dng')) {
    // Use the camera's embedded JPEG preview so the browser can display RAW uploads.
    const raw = await readFile(name);
    const previews = [];
    for (let start = raw.indexOf(Buffer.from([255, 216, 255])); start >= 0;) {
      const end = raw.indexOf(Buffer.from([255, 217]), start + 3);
      if (end < 0) break;
      previews.push(raw.subarray(start, end + 2));
      start = raw.indexOf(Buffer.from([255, 216, 255]), start + 3);
    }
    for (const preview of previews.sort((a, b) => b.length - a.length)) {
      try {
        input = await sharp(preview).rotate().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 83 }).toBuffer();
        break;
      } catch {
        // Continue to the next candidate when a marker occurs inside unrelated RAW data.
      }
    }
    if (typeof input === 'string') {
      console.warn(`No embedded photograph could be decoded in ${name}`);
      continue;
    }
  }

  const url = `memories/${index + 1}.webp`;
  if (Buffer.isBuffer(input)) {
    await writeFile(`dist/${url}`, input);
  } else {
    await sharp(input).rotate().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 83 }).toFile(`dist/${url}`);
  }
  urls.push(url);
}

await writeFile('dist/memories.json', JSON.stringify(urls));
await Promise.all([
  copyFile('src/index.html', 'dist/index.html'),
  copyFile('src/style.css', 'dist/style.css'),
  copyFile('node_modules/kontra/LICENSE', 'dist/KONTRA-LICENSE.txt'),
  build({ entryPoints: ['src/game.js'], bundle: true, outfile: 'dist/game.js', format: 'esm' }),
]);
