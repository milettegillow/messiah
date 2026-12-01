// One-off: renders public/og.png (1200x630) from an SVG. Run with `npm run og`.
// Text is converted to outlines with opentype.js so the output doesn't depend on installed fonts.
import sharp from 'sharp';
import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../public/og.png', import.meta.url));
const fontFile = readFileSync(new URL('./fonts/PlayfairDisplay-Bold.ttf', import.meta.url));
const font = opentype.parse(fontFile.buffer.slice(fontFile.byteOffset, fontFile.byteOffset + fontFile.byteLength));

/** SVG path for text centred horizontally on cx with its baseline at y. */
function text(str, cx, y, size, fill) {
  const width = font.getAdvanceWidth(str, size);
  const d = font.getPath(str, cx - width / 2, y, size).toPathData(2);
  return `<path d="${d}" fill="${fill}"/>`;
}

const tiers = [
  ['S', '#7a1f2b'],
  ['A', '#8b3d2a'],
  ['B', '#87642a'],
  ['C', '#5a6436'],
  ['D', '#3d5f5b'],
  ['F', '#4a5262'],
];

const size = 110;
const gap = 26;
const rowWidth = tiers.length * size + (tiers.length - 1) * gap;
const x0 = (1200 - rowWidth) / 2;
const y0 = 350;

const tiles = tiers
  .map(([letter, color], i) => {
    const x = x0 + i * (size + gap);
    return `<rect x="${x}" y="${y0}" width="${size}" height="${size}" fill="${color}" stroke="#b08d45" stroke-width="2"/>
    ${text(letter, x + size / 2, y0 + size / 2 + 27, 80, '#f8f1e2')}`;
  })
  .join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f6efdf"/>
  <rect x="28" y="28" width="1144" height="574" fill="none" stroke="#b08d45" stroke-width="3"/>
  <rect x="42" y="42" width="1116" height="546" fill="none" stroke="#b08d45" stroke-width="1"/>
  ${text('Messiah tier list', 600, 228, 112, '#3b2a1e')}
  <line x1="390" y1="278" x2="810" y2="278" stroke="#b08d45" stroke-width="2"/>
  <rect x="594" y="272" width="12" height="12" fill="#b08d45" transform="rotate(45 600 278)"/>
  ${tiles}
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(out);
const meta = await sharp(out).metadata();
console.log(`wrote ${out} ${meta.width}x${meta.height}`);

// Favicon: a gold Playfair "S", outlined so it renders without the web font.
const box = font.getPath('S', 0, 0, 48).getBoundingBox();
const s = font.getPath('S', 32 - (box.x1 + box.x2) / 2, 32 - (box.y1 + box.y2) / 2, 48).toPathData(2);
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="2" y="2" width="60" height="60" rx="6" fill="#f6efdf" stroke="#b08d45" stroke-width="3"/>
  <path d="${s}" fill="#8c6d2c"/>
</svg>
`;
writeFileSync(fileURLToPath(new URL('../public/favicon.svg', import.meta.url)), favicon);
console.log('wrote public/favicon.svg');
