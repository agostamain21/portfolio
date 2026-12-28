// Builds og-image.jpg (1200x630), the picture shown when the site link is shared.
// Source portrait: "ben agosta.jpg" in the project folder (not committed). Run: node scripts/make-og-image.mjs
import sharp from 'sharp';

const W = 1200, H = 630, BG = '#0a0a0b';
const photoW = Math.round(H * 0.8);                 // portrait is 4:5
const photo = await sharp('ben agosta.jpg').resize({ height: H, width: photoW, fit: 'cover' }).toBuffer();
const x = W - photoW;

const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${photoW}" height="${H}">
  <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${BG}"/><stop offset=".45" stop-color="${BG}" stop-opacity="0"/></linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/></svg>`);

const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Segoe UI, Helvetica, Arial, sans-serif" fill="#ececee">
  <text x="72" y="268" font-size="26" letter-spacing="5" fill="#8ab4ff">DETROIT</text>
  <text x="68" y="368" font-size="112" font-weight="300" letter-spacing="-2">Ben Agosta</text>
  <text x="72" y="430" font-size="30" fill="#b4b4bc">Video · Drone · Photo · Graphic Design</text>
  <rect x="72" y="462" width="72" height="3" fill="#8ab4ff"/>
</svg>`);

await sharp({ create: { width: W, height: H, channels: 3, background: BG } })
  .composite([{ input: photo, left: x, top: 0 }, { input: fade, left: x, top: 0 }, { input: text }])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile('og-image.jpg');
console.log('og-image.jpg written');
