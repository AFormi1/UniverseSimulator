// Draws the app icon and writes it in every size that browsers, Windows, iOS and Android ask for.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = new URL('../', import.meta.url);
const WEB = 'public/icons/';
const ANDROID = '../android/app/src/main/res/drawable-nodpi/';
const SIZE = 512;
const CENTER = SIZE / 2;

const GRADIENTS = `<defs>
<radialGradient id="sky" cx=".32" cy=".24" r="1"><stop offset="0" stop-color="#4a2a6b"/><stop offset=".45" stop-color="#1d1238"/><stop offset="1" stop-color="#08070b"/></radialGradient>
<radialGradient id="glow"><stop offset=".5" stop-color="#ff6f52" stop-opacity=".5"/><stop offset="1" stop-color="#ff6f52" stop-opacity="0"/></radialGradient>
<radialGradient id="globe" cx=".33" cy=".28" r=".85"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".35" stop-color="#ff8a5c"/><stop offset=".7" stop-color="#e0483f"/><stop offset="1" stop-color="#5c1440"/></radialGradient>
<linearGradient id="ring"><stop offset="0" stop-color="#ffe9c4"/><stop offset=".5" stop-color="#ffc27a"/><stop offset="1" stop-color="#b98cff"/></linearGradient>
</defs>`;

const SKY = `<rect width="${SIZE}" height="${SIZE}" fill="url(#sky)"/>`;

const STARS = [
  [96, 118, 5], [172, 66, 3], [404, 84, 6], [452, 176, 3], [60, 236, 3], [82, 398, 5], [190, 452, 3], [330, 440, 4],
  [436, 392, 5], [300, 50, 3],
].map(([x, y, radius]) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="#fff" opacity="${0.4 + radius / 10}"/>`).join('');

// the front half of the ring covers the globe, the back half hides behind it
function drawPlanet({ ringWidth = 24, hasGlow = true } = {}) {
  const ringHalf = (sweep) =>
    `<path d="M56 256A200 58 0 0 ${sweep} 456 256" fill="none" stroke="url(#ring)" stroke-width="${ringWidth}" stroke-linecap="round"/>`;
  return `${hasGlow ? '<circle cx="256" cy="256" r="205" fill="url(#glow)"/>' : ''}
<g transform="rotate(-24 256 256)">${ringHalf(1)}</g>
<circle cx="256" cy="256" r="118" fill="url(#globe)"/>
<g transform="rotate(-24 256 256)">${ringHalf(0)}</g>`;
}

// Android tints this one in the colors of the wallpaper, so only its shape counts
const MONOCHROME_PLANET = `<mask id="gap"><rect width="${SIZE}" height="${SIZE}" fill="#fff"/>
<path d="M56 256A200 58 0 0 0 456 256" transform="rotate(-24 256 256)" fill="none" stroke="#000" stroke-width="48"/></mask>
<circle cx="256" cy="256" r="118" fill="#fff" mask="url(#gap)"/>
<path d="M144 212C88 226 56 240 56 256A200 58 0 0 0 456 256C456 240 424 226 368 212" transform="rotate(-24 256 256)" fill="none" stroke="#fff" stroke-width="24" stroke-linecap="round"/>`;

const scaled = (content, scale) =>
  `<g transform="translate(${CENTER} ${CENTER}) scale(${scale}) translate(${-CENTER} ${-CENTER})">${content}</g>`;
const svg = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">${GRADIENTS}${content}</svg>`;
const rounded = (content) =>
  svg(`<clipPath id="tile"><rect width="${SIZE}" height="${SIZE}" rx="112"/></clipPath><g clip-path="url(#tile)">${content}</g>`);

const tile = rounded(SKY + STARS + scaled(drawPlanet(), 0.95));
// fine details would only blur in a browser tab
const smallTile = rounded(SKY + scaled(drawPlanet({ ringWidth: 40, hasGlow: false }), 1.06));
const fullBleed = svg(SKY + STARS + scaled(drawPlanet(), 0.85));
// launchers cut a circle out of the middle
const maskable = svg(SKY + STARS + scaled(drawPlanet(), 0.72));
// Android shows only the middle 72 of 108 parts
const androidForeground = svg(scaled(drawPlanet(), 0.56));
const androidBackground = svg(SKY + scaled(STARS, 0.72));
const androidMonochrome = svg(scaled(MONOCHROME_PLANET, 0.56));

const toPng = (source, width) => new Resvg(source, { fitTo: { mode: 'width', value: width } }).render().asPng();

const ICO_HEADER_BYTES = 6;
const ICO_ENTRY_BYTES = 16;

function toIco(images) {
  const header = Buffer.alloc(ICO_HEADER_BYTES + ICO_ENTRY_BYTES * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ width, png }, index) => {
    const entry = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * index;
    // 0 stands for 256
    header.writeUInt8(width % 256, entry);
    header.writeUInt8(width % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

const icoImages = [16, 24, 32, 48, 256].map((width) => ({ width, png: toPng(width < 48 ? smallTile : tile, width) }));

const files = {
  [`${WEB}favicon.svg`]: smallTile,
  'public/favicon.ico': toIco(icoImages),
  [`${WEB}apple-touch-icon.png`]: toPng(fullBleed, 180),
  [`${WEB}icon-192.png`]: toPng(tile, 192),
  [`${WEB}icon-512.png`]: toPng(tile, 512),
  [`${WEB}icon-maskable-512.png`]: toPng(maskable, 512),
  [`${ANDROID}ic_launcher_foreground.png`]: toPng(androidForeground, 432),
  [`${ANDROID}ic_launcher_background.png`]: toPng(androidBackground, 432),
  [`${ANDROID}ic_launcher_monochrome.png`]: toPng(androidMonochrome, 432),
};

for (const [path, content] of Object.entries(files)) {
  const target = fileURLToPath(new URL(path, ROOT));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
  console.log(`${path}: ${content.length} bytes`);
}
