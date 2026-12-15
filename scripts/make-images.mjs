// Generates the favicon, the Apple touch icon and the 1200×630 Open Graph image
// from src/data/site.json, in the site's retro-desktop style. Run with `npm run images`
// after changing the name, role or themes, then commit the files in public/.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const site = JSON.parse(await readFile(new URL('../src/data/site.json', import.meta.url), 'utf8'));
const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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

// Open Graph image: one window on a muted desktop, with a sticky note, a cursor and a
// light paper grain, so link previews (LinkedIn, Slack…) look calm rather than glossy.
// The note uses Ink Free (Windows); other systems fall back to Segoe Print or a cursive font.
const projects = JSON.parse(await readFile(new URL('../src/data/projects.json', import.meta.url), 'utf8')).projects;
const host = 'anhvu-ta-portfolio.vercel.app'; // the production address shown in the taskbar
const UI = "Tahoma, Verdana, 'DejaVu Sans', sans-serif";
const SERIF = "Georgia, Cambria, 'DejaVu Serif', serif";
const MONO = "Consolas, 'Lucida Console', 'DejaVu Sans Mono', monospace";
const HAND = "'Ink Free', 'Segoe Print', cursive";
const c = { face: '#dcd8cf', hi: '#fbfaf6', lo: '#9a968d', dk: '#3a3a36', ink: '#1f2422', ta: '#3d6763', tb: '#6f948f' };

const bevel = (x, y, w, h) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.face}"/>
  <path d="M${x} ${y}h${w}v2H${x + 2}v${h - 2}H${x}z" fill="${c.hi}"/>
  <path d="M${x + w} ${y + h}H${x}v-2h${w - 2}V${y}h2z" fill="${c.dk}"/>
  <path d="M${x + w - 2} ${y + h - 2}H${x + 2}v-2h${w - 6}V${y + 2}h2z" fill="${c.lo}"/>`;
const sunken = (x, y, w, h, fill) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>
  <path d="M${x} ${y}h${w}v2H${x + 2}v${h - 2}H${x}z" fill="${c.lo}"/>
  <path d="M${x + w} ${y + h}H${x}v-2h${w - 2}V${y}h2z" fill="${c.hi}"/>`;
const folderIcon = (x, y) =>
  `<g transform="translate(${x} ${y}) scale(1.6)" shape-rendering="crispEdges"><path d="M2.5 7.5h10l2 2h15v17h-27z" fill="#d9bf73" stroke="#6b5a2a"/><path d="M3 11h26" stroke="#efe0b0"/></g>`;
const textIcon = (x, y) =>
  `<g transform="translate(${x} ${y}) scale(1.6)" shape-rendering="crispEdges"><path d="M6.5 2.5h14l6 6v21h-20z" fill="#fbfaf6" stroke="#2a2a2a"/><path d="M20.5 2.5v6h6" fill="#dedad0" stroke="#2a2a2a"/><path d="M9 12h14M9 15h14M9 18h14M9 21h9" stroke="#5d7f9e"/></g>`;
const icons = [
  ['projects', folderIcon],
  ['about.txt', textIcon],
  ['skills.txt', textIcon],
  ['contact.txt', textIcon],
]
  .map(([label, icon], i) => icon(48, 52 + i * 98) + `<text x="73" y="${122 + i * 98}" text-anchor="middle" font-family="${UI}" font-size="15" fill="#f4f1ea">${label}</text>`)
  .join('');

// The photo sits in a sunken frame on the left of the window, like a picture opened on the desktop.
const photo = await sharp(fileURLToPath(new URL('../src/assets/photo/anhvu-ta.jpg', import.meta.url)))
  .resize(448, 448)
  .jpeg({ quality: 88 })
  .toBuffer();
const photoUri = `data:image/jpeg;base64,${photo.toString('base64')}`;

// Wrap the role over lines of at most `max` characters.
const wrap = (text, max) =>
  text.split(' ').reduce((lines, word) => {
    const last = lines[lines.length - 1];
    if (last && (last + ' ' + word).length <= max) lines[lines.length - 1] = last + ' ' + word;
    else lines.push(word);
    return lines;
  }, []);
const roleLines = wrap(site.role, 36);

const og = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" seed="7"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="table" tableValues="0 0.08"/></feComponentTransfer>
    </filter>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#ffffff" opacity="0.13"/></pattern>
    <linearGradient id="tb" x1="0" x2="1"><stop offset="0" stop-color="${c.ta}"/><stop offset="1" stop-color="${c.tb}"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#6f8f8a"/>
  <rect width="1200" height="630" fill="url(#dots)"/>
  ${icons}

  <!-- window -->
  <rect x="172" y="66" width="900" height="420" fill="#000" opacity="0.16"/>
  ${bevel(160, 54, 900, 420)}
  <rect x="165" y="59" width="890" height="34" fill="url(#tb)"/>
  <text x="179" y="82" font-family="${UI}" font-size="17" font-weight="700" fill="#f4f1ea">about.txt — ${esc(site.name)}</text>
  ${bevel(1021, 65, 26, 22)}
  <path d="M1028 71l12 10M1040 71l-12 10" stroke="${c.ink}" stroke-width="2.4"/>
  ${sunken(180, 106, 860, 346, '#f7f4ee')}

  <!-- photo -->
  ${sunken(212, 134, 236, 236, c.face)}
  <image x="218" y="140" width="224" height="224" href="${photoUri}" xlink:href="${photoUri}" preserveAspectRatio="xMidYMid slice"/>
  <text x="214" y="398" font-family="${MONO}" font-size="15" fill="#8a8f8b">${esc(site.handle)}.jpg</text>

  <!-- text -->
  <text x="484" y="200" font-family="${SERIF}" font-size="70" font-weight="700" fill="${c.ink}">${esc(site.name)}</text>
  ${roleLines.map((l, i) => `<text x="487" y="${246 + i * 30}" font-family="${UI}" font-size="22" fill="#45504c">${esc(l)}</text>`).join('')}
  <text x="487" y="${246 + roleLines.length * 30 + 16}" font-family="${UI}" font-size="21" font-weight="700" fill="${c.ta}">${esc(site.themes)}</text>
  <line x1="487" y1="362" x2="1004" y2="362" stroke="#d8d3c8" stroke-dasharray="4 5"/>
  <text x="487" y="396" font-family="${MONO}" font-size="18" fill="#6a716d" xml:space="preserve">projects/  about.txt  skills.txt  contact.txt</text>
  <text x="487" y="426" font-family="${MONO}" font-size="16" fill="#8a8f8b">${projects.length} projects · 1 working paper</text>

  <!-- sticky note -->
  <g transform="translate(905 418) rotate(-4)">
    <rect x="4" y="6" width="210" height="118" fill="#000" opacity="0.15"/>
    <rect width="210" height="118" fill="#efe2a8"/>
    <rect width="210" height="18" fill="#e6d68f"/>
    <text x="18" y="56" font-family="${HAND}" font-size="25" fill="#3a3326">papers, demos</text>
    <text x="18" y="90" font-family="${HAND}" font-size="25" fill="#3a3326">&amp; the code →</text>
  </g>
  <g transform="translate(968 150) scale(1.4)"><path d="M0 0v17l4-4 3 7 3-1-3-7h6z" fill="#ffffff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></g>

  <!-- taskbar -->
  <rect x="0" y="582" width="1200" height="48" fill="${c.face}"/>
  <rect x="0" y="582" width="1200" height="2" fill="${c.hi}"/>
  ${bevel(10, 590, 176, 34)}
  <rect x="20" y="597" width="40" height="20" fill="${c.ta}"/>
  <text x="40" y="612" text-anchor="middle" font-family="${UI}" font-size="11" font-weight="700" fill="#f4f1ea">${esc(initials)}</text>
  <text x="70" y="613" font-family="${UI}" font-size="16" font-weight="700" fill="${c.ink}">${esc(site.name)}</text>
  ${sunken(900, 590, 290, 34, c.face)}
  <text x="1045" y="613" text-anchor="middle" font-family="${UI}" font-size="15" fill="${c.ink}">${host}</text>
  <rect width="1200" height="630" filter="url(#grain)"/>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(out('og.png'));

console.log('Wrote public/favicon.svg, public/apple-touch-icon.png, public/og.png');
