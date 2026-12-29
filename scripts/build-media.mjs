// Generates optimized, responsive WebP images + media/manifest.json from your source folders.
// Run:  npm run build:media      (only re-processes new/changed files)
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'media');
const WIDTHS = [480, 960, 1600];
const BIG = { photo: 2400, drone: 2400 }; // extra large size for photography (used by the lightbox on big/retina screens)

// Tab id -> source folder(s) next to this project (put new images in them, then run the build).
// Each folder can also carry a default subsection (see DEFAULT_SUB below).
const SOURCES = {
  video: ['VIDEO'],
  drone: ['DRONE PHOTO'],
  photo: ['PHOTO', 'REAL ESTATE', 'ROME BEST', 'ENGAGEMENT', 'WEDDING', 'HEAD SHOTS', 'MODELING', 'CITY'],
  graphics: ['GRAPHICS', 'DESIGNS', 'THUMBNAILS'],
};
// Folder of hand-picked favorites per tab. A copy of a photo that is already in a source folder
// marks that photo as featured (it is not added twice). A leading two-digit number sets the order.
const FEATURED = { photo: 'FEATURED PHOTOS', graphics: 'FEATURED GRAPHIC DESIGN' };
const IMG = /\.(jpe?g|png|webp|tiff?|avif)$/i;

const slug = (s) => s.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const title = (f) => {
  const t = f.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  return t === t.toUpperCase() ? t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : t;
};
const readJSON = (p, fallback) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback);

const order = readJSON(path.join(ROOT, 'content', 'order.json'), {});
const videos = readJSON(path.join(ROOT, 'content', 'videos.json'), []);
// Subsection per image: content/assign.json maps file name -> subsection id, per tab.
// Anything not listed gets the tab's default below (undefined = shown only under "All").
const assign = readJSON(path.join(ROOT, 'content', 'assign.json'), {});
// Default subsection by tab, or by source folder (folder wins). Override per file in assign.json; use "hide" to skip a file.
const DEFAULT_SUB = { graphics: 'graphics', drone: 'photo', 'REAL ESTATE': 'real-estate', 'ROME BEST': 'city', ENGAGEMENT: 'engagement', WEDDING: 'wedding', DESIGNS: 'logos', THUMBNAILS: 'thumbnails', 'HEAD SHOTS': 'head-shots', MODELING: 'modeling', CITY: 'city' };
// Camera/phone file names and anything with a long number (street addresses, IDs) get a generic alt text instead
const GENERIC = /^(IMG|DJI|DSC|PXL)|[0-9]{5,}/i;
const manifest = { categories: { video: [], drone: [], photo: [], graphics: [] } };

for (const [cat, folders] of Object.entries(SOURCES)) {
  const entries = [];
  for (const folder of folders) {
    const d = path.join(ROOT, folder);
    if (!fs.existsSync(d)) continue;
    const fs_ = fs.readdirSync(d).filter((f) => IMG.test(f));
    const pinned = order[cat] || [];
    fs_.sort((a, b) => {
      const ia = pinned.indexOf(a), ib = pinned.indexOf(b);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 1e9 : ia) - (ib === -1 ? 1e9 : ib);
      return a.localeCompare(b, undefined, { numeric: true });
    });
    for (const f of fs_) entries.push({ file: f, folder, dir: d });
  }
  const picks = path.join(ROOT, FEATURED[cat] || '');
  if (FEATURED[cat] && fs.existsSync(picks)) {
    const files = fs.readdirSync(picks).filter((f) => IMG.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    files.forEach((f, i) => {
      const plain = f.replace(/^\d{2} /, '');
      const data = fs.readFileSync(path.join(picks, f));
      // same content first (survives renaming), then same file name
      const match = entries.find((e) => { const p = path.join(e.dir, e.file); return fs.statSync(p).size === data.length && fs.readFileSync(p).equals(data); })
        || entries.find((e) => e.file.toLowerCase() === plain.toLowerCase());
      if (match) match.featured = i + 1;
      else entries.push({ file: f, folder: FEATURED[cat], dir: picks, featured: i + 1 });
    });
  }
  if (!entries.length) continue;
  fs.mkdirSync(path.join(OUT, cat), { recursive: true });
  const used = new Set();
  let n = 0;

  for (const { file, folder, dir, featured } of entries) {
    const sub = (assign[cat] || {})[file] || DEFAULT_SUB[folder] || DEFAULT_SUB[cat];
    if (sub === 'hide') { console.log('  skipped (hidden)', file); continue; }
    n++;
    const src = path.join(dir, file);
    let name = slug(folder === FEATURED[cat] ? file.replace(/^\d{2} /, '') : file);
    if (used.has(name)) name += '-' + slug(folder);
    used.add(name);
    const base = `media/${cat}/${name}`;
    const meta = await sharp(src).rotate().metadata();
    const { width: w, height: h } = meta.orientation > 4 ? { width: meta.height, height: meta.width } : meta;
    const sizes = BIG[cat] ? [...WIDTHS, BIG[cat]] : WIDTHS;
    const widths = sizes.filter((x) => x < w);
    const top = Math.min(w, BIG[cat] || 1600);
    if (!widths.includes(top)) widths.push(top);
    const srcTime = fs.statSync(src).mtimeMs;

    for (const width of widths) {
      const outFile = path.join(ROOT, `${base}-${width}.webp`);
      if (fs.existsSync(outFile) && fs.statSync(outFile).mtimeMs > srcTime) continue;
      await sharp(src).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(outFile);
      console.log('  made', path.relative(ROOT, outFile));
    }
    const { dominant } = await sharp(src).resize(32).stats();
    const color = `rgb(${dominant.r},${dominant.g},${dominant.b})`;
    manifest.categories[cat].push({ type: 'image', title: GENERIC.test(file) ? `Photograph ${n}` : title(file), base, widths, w, h, color, sub, featured });
  }
}

// Videos are listed by hand in content/videos.json (YouTube / Vimeo id, or a local .mp4 path)
// YouTube thumbnails are downloaded once and optimized, so the grid never calls YouTube until a video is played
async function ytThumb(id) {
  for (const [name, crop] of [['maxresdefault', null], ['hqdefault', { left: 0, top: 45, width: 480, height: 270 }]]) {
    const r = await fetch(`https://i.ytimg.com/vi/${id}/${name}.jpg`).catch(() => null);
    if (r && r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      return crop ? sharp(buf).extract(crop).toBuffer() : buf;
    }
  }
  return null;
}
const VW = [480, 960, 1280];
for (const v of videos) {
  if (!manifest.categories[v.category]) continue;
  const item = { type: 'video', w: 1920, h: 1080, ...v };
  if (!item.sub && v.category === 'drone') item.sub = 'video';
  if (v.youtube && !v.poster) {
    const base = `media/${v.category}/yt-${v.youtube.replace(/[^A-Za-z0-9_-]/g, '')}`;
    const widths = VW.filter((w) => fs.existsSync(path.join(ROOT, `${base}-${w}.webp`)));
    if (widths.length !== VW.length) {
      const buf = await ytThumb(v.youtube);
      if (buf) {
        fs.mkdirSync(path.join(OUT, v.category), { recursive: true });
        for (const w of VW) await sharp(buf).resize({ width: w, withoutEnlargement: false }).webp({ quality: 78 }).toFile(path.join(ROOT, `${base}-${w}.webp`));
        console.log('  thumb', v.youtube);
        Object.assign(item, { base, widths: VW });
      }
    } else Object.assign(item, { base, widths: VW });
  }
  manifest.categories[v.category].push(item);
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest));
const n = Object.entries(manifest.categories).map(([k, v]) => `${k}: ${v.length}`).join(', ');
console.log(`manifest.json written (${n})`);
