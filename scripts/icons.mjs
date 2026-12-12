// Renders PNG icons from an SVG. Run: npm run icons
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';

// Copper espresso cup with crema and steam, on brushed steel.
const glyph = (scale) => `
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g fill="none" stroke="#d18b42" stroke-width="22" stroke-linecap="round" stroke-linejoin="round">
      <path d="M134 214h204v54c0 62-42 104-102 104s-102-42-102-104z"/>
      <path d="M338 236h18c26 0 44 18 44 42s-18 42-44 42h-26"/>
      <path d="M120 412h232"/>
      <path d="M206 160c-14-18 14-30 0-52M266 160c-14-18 14-30 0-52" stroke-width="16" opacity="0.7"/>
    </g>
    <ellipse cx="236" cy="226" rx="90" ry="10" fill="#f0b46e"/>
  </g>`;

const bg = (rounded) => `
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#26292c"/>
      <stop offset="1" stop-color="#141516"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" ${rounded ? 'rx="112"' : ''} fill="url(#g)"/>`;

const icon = (size, { rounded = true, scale = 1 } = {}) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  ${bg(rounded)}
  ${glyph(scale)}
</svg>`;

const out = (name, svg, size) =>
  writeFileSync(`public/${name}`, new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng());

out('icon-192.png', icon(192, { rounded: false }), 192);
out('icon-512.png', icon(512, { rounded: false }), 512);
out('icon-maskable-512.png', icon(512, { rounded: false, scale: 0.78 }), 512);
out('apple-touch-icon.png', icon(180, { rounded: false }), 180);
writeFileSync('public/icon.svg', icon(512).trim() + '\n');
console.log('icons written');
