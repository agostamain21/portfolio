const CATS = [
  { id: 'video',    label: 'Video',          sub: 'Films, edits and motion work.', cols: [1, 2, 2] },
  { id: 'drone',    label: 'Drone',          sub: 'Aerial photography and cinematography.', cols: [1, 2, 2] },
  { id: 'photo',    label: 'Photo',          sub: 'Portraits, events and moments in between.', cols: [2, 2, 3] },
  { id: 'graphics', label: 'Graphic Design', short: 'Graphics', sub: 'Social graphics, posters and branding.', cols: [2, 3, 3] },
  { id: 'about',    label: 'About', page: true },
];
const $ = (s) => document.querySelector(s);
const grid = $('#grid'), lb = $('#lb'), stage = $('#lb-stage');
let manifest, site = {}, cat, list = [], idx = 0;

const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const srcset = (it) => it.widths.map((w) => `${it.base}-${w}.webp ${w}w`).join(', ');
const biggest = (it) => `${it.base}-${it.widths[it.widths.length - 1]}.webp`;

async function init() {
  const [m, s] = await Promise.all([
    fetch('media/manifest.json').then((r) => r.json()),
    fetch('content/site.json').then((r) => r.json()).catch(() => ({})),
  ]);
  manifest = m; site = s;
  $('#copy').textContent = `© ${new Date().getFullYear()} ${site.name || ''}`;
  const links = [];
  if (site.email) links.push(`<a href="mailto:${esc(site.email)}">Email</a>`);
  if (site.instagram) links.push(`<a href="https://instagram.com/${esc(site.instagram)}" rel="noopener" target="_blank">Instagram</a>`);
  $('#contact').innerHTML = links.join('');

  $('#tabs').innerHTML = CATS.map((c) =>
    `<a class="tab" role="tab" aria-label="${c.label}" href="#${c.id}" data-id="${c.id}">${c.short ? `<span class="lg">${c.label}</span><span class="sm">${c.short}</span>` : c.label}${c.page ? '' : `<small>${manifest.categories[c.id].length || ''}</small>`}</a>`).join('');
  addEventListener('hashchange', route);
  route();
}

function route() {
  const id = location.hash.slice(1);
  const first = CATS.find((c) => !c.page && manifest.categories[c.id].length) || CATS[0];
  show(CATS.find((c) => c.id === id) || first, !!id);
}

function showAbout() {
  $('#about-role').textContent = site.role || '';
  $('#about-bio').innerHTML = (site.bio || []).map((p) => `<p>${esc(p)}</p>`).join('');
  const links = [];
  if (site.email) links.push(`<a class="btn" href="mailto:${esc(site.email)}">Get in touch</a>`);
  if (site.instagram) links.push(`<a class="btn ghost" href="https://instagram.com/${esc(site.instagram)}" rel="noopener" target="_blank">Instagram</a>`);
  $('#about-links').innerHTML = links.join('');
}

function show(c, scroll) {
  cat = c;
  list = c.page ? [] : manifest.categories[c.id];
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', t.dataset.id === c.id));
  const page = !!c.page;
  $('#about').hidden = !page;
  document.querySelector('.intro').hidden = page;
  grid.hidden = page;
  if (page) {
    document.title = `${c.label} — ${site.name || 'Portfolio'}`;
    $('#empty').hidden = true;
    showAbout();
    if (scroll) window.scrollTo({ top: 0 });
    return;
  }
  $('#heading').textContent = c.label;
  $('#sub').textContent = c.sub;
  document.title = `${c.label} — ${site.name || 'Portfolio'}`;
  grid.style.setProperty('--cols-m', c.cols[0]);
  grid.style.setProperty('--cols-t', c.cols[1]);
  grid.style.setProperty('--cols-d', c.cols[2]);
  const sizes = `(min-width:1100px) ${100 / c.cols[2]}vw, (min-width:760px) ${100 / c.cols[1]}vw, ${100 / c.cols[0]}vw`;

  $('#empty').hidden = list.length > 0;
  $('#empty').textContent = `${c.label} work is coming soon.`;
  grid.innerHTML = list.map((it, i) => {
    const ar = `${it.w} / ${it.h}`;
    if (it.type === 'image') {
      const eager = i < 2;
      return `<button class="tile" style="--ar:${ar};background:${it.color}" data-i="${i}" aria-label="View ${esc(it.title)}">` +
        `<img src="${it.base}-${it.widths[0]}.webp" srcset="${srcset(it)}" sizes="${sizes}" width="${it.w}" height="${it.h}" alt="${esc(it.title)}" ` +
        `${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></button>`;
    }
    const media = it.base
      ? `<img src="${it.base}-${it.widths[0]}.webp" srcset="${srcset(it)}" sizes="${sizes}" width="1280" height="720" alt="" ${i < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
      : it.poster
      ? `<img src="${esc(it.poster)}" alt="" loading="lazy" decoding="async">`
      : it.src ? `<video src="${esc(it.src)}#t=0.5" preload="metadata" muted playsinline></video>` : '';
    return `<button class="tile vid" style="--ar:${ar}" data-i="${i}" aria-label="Play ${esc(it.title || 'video')}">${media}<span class="play"></span><span class="cap">${esc(it.title || '')}</span></button>`;
  }).join('');
  grid.querySelectorAll('img, video').forEach((el) => {
    const on = () => el.classList.add('on');
    if (el.complete || el.readyState > 1) on(); else { el.addEventListener('load', on, { once: true }); el.addEventListener('loadeddata', on, { once: true }); el.addEventListener('error', on, { once: true }); }
  });
  if (scroll) window.scrollTo({ top: 0 });
}

grid.addEventListener('click', (e) => {
  const t = e.target.closest('.tile');
  if (t) open(+t.dataset.i);
});

/* Lightbox */
function render() {
  const it = list[idx];
  if (it.type === 'image') {
    stage.innerHTML = `<img src="${biggest(it)}" srcset="${srcset(it)}" sizes="100vw" alt="${esc(it.title)}">`;
    [idx - 1, idx + 1].forEach((j) => { if (list[j] && list[j].type === 'image') new Image().src = biggest(list[j]); });
  } else if (it.youtube) {
    stage.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(it.youtube)}?autoplay=1&rel=0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(it.title)}"></iframe>`;
  } else if (it.vimeo) {
    stage.innerHTML = `<iframe src="https://player.vimeo.com/video/${esc(it.vimeo)}?autoplay=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(it.title)}"></iframe>`;
  } else {
    stage.innerHTML = `<video src="${esc(it.src)}" controls autoplay playsinline></video>`;
  }
  $('#lb-count').textContent = `${idx + 1} / ${list.length}`;
  const many = list.length > 1;
  $('#lb-prev').hidden = $('#lb-next').hidden = !many;
}
function open(i) { idx = i; render(); lb.showModal(); document.documentElement.style.overflow = 'hidden'; }
function close() { lb.close(); }
function step(d) { idx = (idx + d + list.length) % list.length; render(); }
lb.addEventListener('close', () => { stage.innerHTML = ''; document.documentElement.style.overflow = ''; });
$('#lb-close').onclick = close;
$('#lb-prev').onclick = () => step(-1);
$('#lb-next').onclick = () => step(1);
lb.addEventListener('click', (e) => { if (e.target === lb || e.target === stage) close(); });
lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
let x0 = null;
stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
stage.addEventListener('touchend', (e) => {
  if (x0 === null) return;
  const dx = e.changedTouches[0].clientX - x0; x0 = null;
  if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
});
$('#brand').addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', location.pathname); route(); window.scrollTo({ top: 0 }); });

init();
