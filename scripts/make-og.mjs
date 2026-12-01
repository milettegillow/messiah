// One-off: renders public/og.png (1200x630) from an SVG. Run with `npm run og`.
// Text is converted to outlines with opentype.js so the output doesn't depend on installed fonts.
import sharp from 'sharp';
import opentype from 'opentype.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../public/og.png', import.meta.url));
const fontFile = readFileSync(new URL('./fonts/PlayfairDisplay-Bold.ttf', import.meta.url));
const font = opentype.parse(fontFile.buffer.slice(fontFile.byteOffset, fontFile.byteOffset + fontFile.byteLength));

/** SVG path for text centred horizontally on cx with its baseline at y. */
function text(str, cx, y, size, fill) {
  // Pinned to opentype.js 1.x: 2.0 emits NaN for some repeated glyphs of this font.
  const width = font.getAdvanceWidth(str, size);
  const d = font.getPath(str, cx - width / 2, y, size).toPathData(2);
  return `<path d="${d}" fill="${fill}"/>`;
}

const tiers = [
  ['S', '#6a1824'],
  ['A', '#7a3322'],
  ['B', '#74561f'],
  ['C', '#4b552c'],
  ['D', '#2f4f4b'],
  ['F', '#3b4252'],
];

const size = 110;
const gap = 26;
const rowWidth = tiers.length * size + (tiers.length - 1) * gap;
const x0 = (1200 - rowWidth) / 2;
const y0 = 388;

const tiles = tiers
  .map(([letter, color], i) => {
    const x = x0 + i * (size + gap);
    return `<rect x="${x}" y="${y0}" width="${size}" height="${size}" fill="${color}" stroke="#c9a45c" stroke-opacity="0.7" stroke-width="2"/>
    ${text(letter, x + size / 2, y0 + size / 2 + 27, 80, '#f3ead8')}`;
  })
  .join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glow" cx="50%" cy="40%" r="70%">
      <stop offset="0%" stop-color="#2a2019"/>
      <stop offset="55%" stop-color="#17120f"/>
      <stop offset="100%" stop-color="#0d0a08"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect x="28" y="28" width="1144" height="574" fill="none" stroke="#c9a45c" stroke-width="3"/>
  <rect x="42" y="42" width="1116" height="546" fill="none" stroke="#c9a45c" stroke-opacity="0.5" stroke-width="1"/>
  ${text('Rate the Messiah', 600, 186, 96, '#c9a45c')}
  ${text('chorus numbers', 600, 290, 96, '#f3ead8')}
  <line x1="390" y1="334" x2="810" y2="334" stroke="#c9a45c" stroke-width="2"/>
  <rect x="594" y="328" width="12" height="12" fill="#c9a45c" transform="rotate(45 600 334)"/>
  ${tiles}
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(out);
const meta = await sharp(out).metadata();
console.log(`wrote ${out} ${meta.width}x${meta.height}`);

