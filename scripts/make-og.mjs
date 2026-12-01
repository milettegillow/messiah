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
  ['S', '#9e2a36'],
  ['A', '#b0532e'],
  ['B', '#a8842f'],
  ['C', '#74813f'],
  ['D', '#4d8178'],
  ['F', '#6e7080'],
];

const size = 104;
const gap = 24;
const rowWidth = tiers.length * size + (tiers.length - 1) * gap;
const x0 = (1200 - rowWidth) / 2;
const y0 = 400;

// Bärenreiter-blue band behind the tier letters, between the inner gold rules.
const bandTop = y0 - 30;
const bandHeight = size + 60;

const tiles = tiers
  .map(([letter, color], i) => {
    const x = x0 + i * (size + gap);
    return `<rect x="${x}" y="${y0}" width="${size}" height="${size}" rx="6" fill="${color}" stroke="#c9a45c" stroke-width="2"/>
    ${text(letter, x + size / 2, y0 + size / 2 + 26, 76, '#f3ead8')}`;
  })
  .join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="paper" cx="50%" cy="35%" r="75%">
      <stop offset="0%" stop-color="#fbf7ee"/>
      <stop offset="100%" stop-color="#f5efe2"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#paper)"/>
  <rect x="43" y="${bandTop}" width="1114" height="${bandHeight}" fill="#1f3c74"/>
  <line x1="43" y1="${bandTop}" x2="1157" y2="${bandTop}" stroke="#c9a45c" stroke-opacity="0.6" stroke-width="2"/>
  <line x1="43" y1="${bandTop + bandHeight}" x2="1157" y2="${bandTop + bandHeight}" stroke="#c9a45c" stroke-opacity="0.6" stroke-width="2"/>
  <rect x="28" y="28" width="1144" height="574" fill="none" stroke="#c9a45c" stroke-width="3"/>
  <rect x="42" y="42" width="1116" height="546" fill="none" stroke="#c9a45c" stroke-opacity="0.6" stroke-width="1"/>
  ${text('Rate the Messiah', 600, 168, 96, '#8f7034')}
  ${text('chorus numbers', 600, 272, 96, '#8f7034')}
  <line x1="390" y1="314" x2="810" y2="314" stroke="#c9a45c" stroke-width="2"/>
  <rect x="594" y="308" width="12" height="12" fill="#c9a45c" transform="rotate(45 600 314)"/>
  ${tiles}
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(out);
const meta = await sharp(out).metadata();
console.log(`wrote ${out} ${meta.width}x${meta.height}`);

