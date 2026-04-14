import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, '..', 'public', 'icons');

const variants = [
  { input: 'icon.svg', output: 'icon-192.png', size: 192 },
  { input: 'icon.svg', output: 'icon-512.png', size: 512 },
  { input: 'icon-maskable.svg', output: 'icon-maskable-192.png', size: 192 },
  { input: 'icon-maskable.svg', output: 'icon-maskable-512.png', size: 512 },
];

for (const { input, output, size } of variants) {
  const svgBuffer = await readFile(resolve(iconsDir, input));
  await sharp(svgBuffer, { density: 300 })
    .resize(size, size)
    .png()
    .toFile(resolve(iconsDir, output));
  console.log(`Generated ${output} (${size}x${size})`);
}
