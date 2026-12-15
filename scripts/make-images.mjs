// Generates the favicon, the Apple touch icon and the 1200×630 Open Graph image
// from src/data/site.json, in the site's retro-desktop style. Run with `npm run images`
// after changing the name, role or themes, then commit the files in public/.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const site = JSON.parse(await readFile(new URL('../src/data/site.json', import.meta.url), 'utf8'));
const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const font = "Tahoma, Verdana, 'DejaVu Sans', sans-serif";

const initials = site.name
  .split(/[\s-]+/)
  .map((w) => w[0])
  .join('')
  .slice(0, 3)
  .toUpperCase();

// Bevelled tile with the initials, like the monogram in the about window.
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges">
  <defs>
    <linearGradient id="t" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2b9690"/>
      <stop offset="1" stop-color="#0a5355"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" fill="#c3c3c3"/>
  <path d="M0 0h64v2H2v62H0z" fill="#ffffff"/>
  <path d="M64 64H0v-2h62V0h2z" fill="#0a0a0a"/>
  <rect x="6" y="6" width="52" height="52" fill="url(#t)"/>
  <text x="32" y="40" text-anchor="middle" font-family="${font}" font-size="${initials.length > 2 ? 19 : 24}" font-weight="700" fill="#ffffff">${esc(initials)}</text>
</svg>
`;
await writeFile(out('favicon.svg'), favicon);
await sharp(Buffer.from(favicon), { density: 300 }).resize(180, 180).png().toFile(out('apple-touch-icon.png'));

// Teal desktop with one window: title bar, name, role, themes, taskbar.
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" shape-rendering="crispEdges">
  <defs>
    <linearGradient id="tb" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0a5355"/>
      <stop offset="1" stop-color="#2b9690"/>
    </linearGradient>
    <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2b9690"/>
      <stop offset="1" stop-color="#0a5355"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#3b8580"/>

  <!-- window -->
  <rect x="108" y="78" width="1000" height="430" fill="#000000" opacity="0.18"/>
  <rect x="96" y="66" width="1000" height="430" fill="#c3c3c3"/>
  <path d="M96 66h1000v3H99v427h-3z" fill="#ffffff"/>
  <path d="M1096 496H96v-3h997V66h3z" fill="#0a0a0a"/>
  <rect x="102" y="72" width="988" height="44" fill="url(#tb)"/>
  <text x="122" y="102" font-family="${font}" font-size="22" font-weight="700" fill="#ffffff">about.txt — ${esc(site.name)}</text>
  <rect x="1044" y="80" width="36" height="28" fill="#c3c3c3"/>
  <path d="M1054 87l16 14M1070 87l-16 14" stroke="#111111" stroke-width="4"/>

  <rect x="126" y="140" width="940" height="336" fill="#ffffff"/>
  <path d="M126 140h940v2H128v334h-2z" fill="#808080"/>
  <rect x="160" y="176" width="150" height="150" fill="url(#m)"/>
  <text x="235" y="268" text-anchor="middle" font-family="${font}" font-size="48" font-weight="700" fill="#ffffff">${esc(initials)}</text>
  <text x="344" y="234" font-family="${font}" font-size="68" font-weight="700" fill="#111111">${esc(site.name)}</text>
  <text x="346" y="286" font-family="${font}" font-size="25" fill="#333333">${esc(site.role)}</text>
  <text x="346" y="326" font-family="${font}" font-size="25" font-weight="700" fill="#0b5c5e">${esc(site.themes)}</text>
  <text x="160" y="420" font-family="${font}" font-size="24" fill="#4a4a4a">projects/  ·  about.txt  ·  skills.txt  ·  contact.txt</text>

  <!-- taskbar -->
  <rect x="0" y="574" width="1200" height="56" fill="#c3c3c3"/>
  <rect x="0" y="574" width="1200" height="3" fill="#ffffff"/>
  <rect x="12" y="584" width="200" height="38" fill="#c3c3c3"/>
  <path d="M12 584h200v2H14v36h-2z" fill="#ffffff"/>
  <path d="M212 622H12v-2h198v-36h2z" fill="#0a0a0a"/>
  <rect x="22" y="592" width="44" height="22" fill="url(#m)"/>
  <text x="44" y="608" text-anchor="middle" font-family="${font}" font-size="12" font-weight="700" fill="#ffffff">${esc(initials)}</text>
  <text x="78" y="610" font-family="${font}" font-size="19" font-weight="700" fill="#111111">${esc(site.name)}</text>
  <text x="1182" y="610" text-anchor="end" font-family="${font}" font-size="18" fill="#111111">Portfolio · ${esc(site.themes)}</text>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(out('og.png'));

console.log('Wrote public/favicon.svg, public/apple-touch-icon.png, public/og.png');
