// Generates optimized, responsive WebP images + media/manifest.json from your source folders.
// Run:  npm run build:media      (only re-processes new/changed files)
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'media');
const WIDTHS = [480, 960, 1600];

// Tab id -> source folder (put new images in these folders, then run the build)
const SOURCES = {
  video: 'VIDEO',
  drone: 'DRONE PHOTO',
  photo: 'PHOTO',
  graphics: 'GRAPHICS',
};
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
const DEFAULT_SUB = { graphics: 'graphics', drone: 'photo' };
const manifest = { categories: { video: [], drone: [], photo: [], graphics: [] } };

for (const [cat, folder] of Object.entries(SOURCES)) {
  const dir = path.join(ROOT, folder);
  if (!fs.existsSync(dir)) continue;
  const files = fs.readdirSync(dir).filter((f) => IMG.test(f));
  const pinned = order[cat] || [];
  files.sort((a, b) => {
    const ia = pinned.indexOf(a), ib = pinned.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 1e9 : ia) - (ib === -1 ? 1e9 : ib);
    return a.localeCompare(b, undefined, { numeric: true });
  });
  fs.mkdirSync(path.join(OUT, cat), { recursive: true });

  for (const file of files) {
    const src = path.join(dir, file);
    const base = `media/${cat}/${slug(file)}`;
    const meta = await sharp(src).rotate().metadata();
    const { width: w, height: h } = meta.orientation > 4 ? { width: meta.height, height: meta.width } : meta;
    const widths = WIDTHS.filter((x) => x < w);
    if (!widths.includes(Math.min(w, 1600))) widths.push(Math.min(w, 1600));
    const srcTime = fs.statSync(src).mtimeMs;

    for (const width of widths) {
      const outFile = path.join(ROOT, `${base}-${width}.webp`);
      if (fs.existsSync(outFile) && fs.statSync(outFile).mtimeMs > srcTime) continue;
      await sharp(src).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(outFile);
      console.log('  made', path.relative(ROOT, outFile));
    }
    const { dominant } = await sharp(src).resize(32).stats();
    const color = `rgb(${dominant.r},${dominant.g},${dominant.b})`;
    const sub = (assign[cat] || {})[file] || DEFAULT_SUB[cat];
    manifest.categories[cat].push({ type: 'image', title: title(file), base, widths, w, h, color, sub });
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
