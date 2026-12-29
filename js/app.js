const CATS = [
  { id: 'video', label: 'Video', sub: 'Films, edits and motion work.', cols: [1, 2, 2], subs: [
    ['featured', 'Featured', 'A few of my best.'],
    ['social', 'Social Media/YouTube', 'Edits for social feeds and YouTube, from short vertical clips to full-length videos.'],
    ['interviews', 'Interviews/Podcasts', 'Sit-downs, podcasts and conversations.'],
    ['promotional', 'Ads/Promotionals', 'Ads, commercials and promos.'],
    ['news', 'News', 'News features and broadcast-style edits.'],
    ['corporate', 'Corporate', 'Brand, training and business films.'],
    ['events', 'Events', 'Recaps and highlights from live events.'],
    ['motion', 'Motion Graphics', 'Intros, outros and wipes.'],
  ] },
  { id: 'drone', label: 'Drone', sub: 'Aerial photography and cinematography.', cols: [1, 2, 2], subs: [
    ['video', 'Video', 'Aerial footage.'],
    ['photo', 'Photo', 'Aerial stills.'],
  ] },
  { id: 'photo', label: 'Photo', sub: 'People, spaces and the city.', cols: [2, 2, 3], subs: [
    ['featured', 'Featured', 'A few of my best.'],
    ['real-estate', 'Real Estate', 'Listings shot to sell the space.'],
    ['modeling', 'Modeling', 'Portfolio shoots with people in front of the lens.'],
    ['head-shots', 'Head Shots', 'Clean, professional portraits.'],
    ['engagement', 'Engagement', 'Couples, the story before the big day.'],
    ['wedding', 'Wedding', 'The day, the details and the people.'],
    ['landscape', 'Landscape', 'Open spaces and big skies.'],
    ['city', 'City Photography', 'Streets, skylines and the city after dark.'],
  ] },
  { id: 'graphics', label: 'Graphic Design', short: 'Graphics', sub: 'Social graphics, posters and branding.', cols: [2, 3, 3], subs: [
    ['featured', 'Featured', 'A few of my best.'],
    ['graphics', 'Graphics', 'Posters, stat cards and social graphics.'],
    ['logos', 'Logos', 'Marks and identities.'],
    ['thumbnails', 'Thumbnails', 'Click-worthy covers for video.'],
  ] },
  { id: 'about', label: 'About', page: true },
  { id: 'contact', label: 'Contact', page: true },
];
// The home page is reached from the name in the header, so it has no tab of its own
const HOME = { id: 'home', label: 'Home', page: true };
const $ = (s) => document.querySelector(s);
const grid = $('#grid'), lb = $('#lb'), stage = $('#lb-stage');
let manifest, site = {}, cat, list = [], idx = 0;

const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const srcset = (it) => it.widths.map((w) => `${it.base}-${w}.webp ${w}w`).join(', ');
const biggest = (it) => `${it.base}-${[...it.widths].filter((w) => w <= 1600).pop() || it.widths[0]}.webp`; // fallback/preload size (larger ones come via srcset)
const items = (c) => manifest.categories[c.id] || [];
// Video > Featured also lists featured drone videos
const pool = (c, id) => (id === 'featured' && c.id === 'video' ? [...items(c), ...(manifest.categories.drone || []).filter((i) => i.type === 'video')] : items(c));
const rank = (i) => (typeof i.featured === 'number' ? i.featured : 0);
// "featured" is a flag, so a featured item also stays in its own subsection
const inSub = (i, id) => (id === 'featured' ? !!i.featured : i.sub === id);
const countSub = (c, id) => pool(c, id).filter((i) => inSub(i, id)).length;
const CHEV = '<svg class="chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

async function init() {
  const [m, s] = await Promise.all([
    fetch('media/manifest.json').then((r) => r.json()),
    fetch('content/site.json').then((r) => r.json()).catch(() => ({})),
  ]);
  manifest = m; site = s;
  $('#copy').textContent = `© ${new Date().getFullYear()} ${site.name || ''}`;
  $('#contact').innerHTML = contactLinks().join('');

  $('#tabs').innerHTML = CATS.map((c) => {
    const label = c.short ? `<span class="lg">${c.label}</span><span class="sm">${c.short}</span>` : c.label;
    const count = c.page ? '' : `<small>${items(c).length || ''}</small>`;
    const menu = c.subs ? `<div class="menu" id="menu-${c.id}">` +
      `<a href="#${c.id}" data-cat="${c.id}">All ${c.label}<small>${items(c).length}</small></a><hr>` +
      c.subs.map(([id, name]) => `<a href="#${c.id}/${id}" data-cat="${c.id}" data-sub="${id}">${name}<small>${countSub(c, id)}</small></a>`).join('') + '</div>' : '';
    return `<div class="nav-item"><a class="tab" aria-label="${c.label}" href="#${c.id}" data-id="${c.id}"${c.subs ? ` aria-haspopup="true" aria-controls="menu-${c.id}"` : ''}>${label}${count}${c.subs ? CHEV : ''}</a>${menu}</div>`;
  }).join('');
  // Close a dropdown after choosing from it, and on Escape
  $('#tabs').addEventListener('click', (e) => {
    const item = e.target.closest('.menu a') && e.target.closest('.nav-item');
    if (!item) return;
    document.activeElement.blur();
    item.classList.add('closed');
    item.addEventListener('mouseleave', () => item.classList.remove('closed'), { once: true });
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.open) document.activeElement.blur(); });
  addEventListener('hashchange', route);
  route();
}

function route() {
  const [id, sub] = location.hash.slice(1).split('/');
  const c = CATS.find((x) => x.id === id) || HOME;
  show(c, c.subs && c.subs.find((s) => s[0] === sub) ? sub : '', !!id);
}

/* Home page. Images, stats and intro text come from content/site.json -> home */
function showHome() {
  const home = site.home || {};
  const all = Object.values(manifest.categories).flat();
  const find = (base) => all.find((i) => i.base === base);

  const hero = find(home.hero), heroImg = $('#hero-img');
  if (hero && !heroImg.getAttribute('src')) {
    heroImg.sizes = '100vw';
    heroImg.srcset = srcset(hero);
    heroImg.src = biggest(hero);
    heroImg.alt = home.heroAlt || hero.title;
  }
  $('#hero-role').textContent = site.role || '';

  // Featured work plays right here, in the same viewer as the galleries
  list = all.filter((i) => i.featured && i.type === 'video').sort((a, b) => rank(a) - rank(b)).slice(0, 4);
  const box = $('#home-featured');
  box.innerHTML = list.map((it, i) => tile(it, i, '(min-width:760px) 50vw, 100vw')).join('');
  fadeIn(box);

  $('#home-cats').innerHTML = CATS.filter((c) => !c.page).map((c) => {
    const cover = find((home.covers || {})[c.id]) || items(c).find((i) => i.base);
    // Cards are 4:5 crops (object-fit: cover), so a landscape image is shown at only ~45% of its width.
    // Tell the browser the width it really needs, or it picks a size that gets stretched and looks soft.
    const crop = cover ? Math.max(1, (cover.w / cover.h) / 0.8).toFixed(2) : 1;
    const img = cover ? `<img src="${biggest(cover)}" srcset="${srcset(cover)}" sizes="(min-width:900px) calc(25vw * ${crop}), calc(50vw * ${crop})" alt="" loading="lazy" decoding="async">` : '';
    return `<a class="cat-card" href="#${c.id}">${img}<span>${c.label}</span></a>`;
  }).join('');
  fadeIn($('#home-cats'));

  $('#home-services').innerHTML = (home.services || []).map((g) => {
    const li = g.items.map((x) => `<li>${esc(x)}</li>`).join('');
    return `<section class="svc"><h3>${esc(g.title)}</h3>${g.desc ? `<p class="svc-desc">${esc(g.desc)}</p>` : ''}<ul>${li}</ul>${g.note ? `<p class="svc-note">${esc(g.note)}</p>` : ''}${g.link ? `<a class="svc-link" href="#${esc(g.link)}">See the work</a>` : ''}</section>`;
  }).join('');
  $('#home-stats').innerHTML = (home.stats || []).map(([big, small]) => `<li><strong>${esc(big)}</strong><span>${esc(small)}</span></li>`).join('');
  $('#home-intro').textContent = home.intro || '';
  const face = $('#teaser-img');
  if (!face.getAttribute('src')) face.src = 'media/about/ben-agosta-600.webp';
}

/* Email + social links from content/site.json (instagram may be a handle or a full URL) */
function contactLinks(cls = '') {
  const url = (v, base) => (/^https?:\/\//.test(v) ? v : base + v);
  const c = cls ? ` class="${cls}"` : '';
  const ext = ' rel="noopener" target="_blank"';
  const out = [];
  if (site.email) out.push(`<a${c} href="mailto:${esc(site.email)}">Email</a>`);
  if (site.instagram) out.push(`<a${c} href="${esc(url(site.instagram, 'https://instagram.com/'))}"${ext}>Instagram</a>`);
  if (site.facebook) out.push(`<a${c} href="${esc(url(site.facebook, 'https://facebook.com/'))}"${ext}>Facebook</a>`);
  if (site.youtube) out.push(`<a${c} href="${esc(url(site.youtube, 'https://youtube.com/'))}"${ext}>YouTube</a>`);
  return out;
}

function showAbout() {
  $('#about-role').textContent = site.role || '';
  $('#about-bio').innerHTML = (site.bio || []).map((p) => `<p>${esc(p)}</p>`).join('');
  $('#about-links').innerHTML = ['<a class="btn" href="#contact">Contact me</a>', ...contactLinks('btn ghost')].join('');
}

function showContact() {
  $('#contact-links').innerHTML = contactLinks('btn ghost').join('');
}

/* Contact form: posts JSON to the form service set in content/site.json -> form.endpoint */
const form = $('#form'), statusEl = $('#f-status'), sendBtn = $('#f-send');
const say = (msg, kind = '') => { statusEl.textContent = msg; statusEl.dataset.kind = kind; };
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  if (d.botcheck) return; // honeypot: real people never tick this hidden box
  if (!d.name.trim() || !d.message.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim())) {
    form.querySelectorAll('input[required], textarea[required]').forEach((f) => f.toggleAttribute('aria-invalid', !f.checkValidity() || !f.value.trim()));
    return say('Please fill in your name, a valid email and a message.', 'error');
  }
  const cfg = site.form || {};
  if (!cfg.endpoint) return say('The contact form is not connected yet.', 'error');
  sendBtn.disabled = true; say('Sending…');
  const subject = `Portfolio inquiry: ${d.service} — ${d.name.trim()}`;
  try {
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...(cfg.accessKey ? { access_key: cfg.accessKey } : {}), name: d.name.trim(), email: d.email.trim(), service: d.service, message: d.message.trim(), subject, _subject: subject, from_name: 'Portfolio website', botcheck: '' }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false || body.success === 'false') throw new Error(body.message || res.status);
    form.reset();
    form.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid'));
    say('Thanks! Your message was sent. I\u2019ll reply soon.', 'ok');
  } catch (err) {
    say('Sorry, that didn\u2019t send. Please try again in a moment.', 'error');
  } finally { sendBtn.disabled = false; }
});
form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));

function tile(it, i, sizes) {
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
}

function fadeIn(root) {
  root.querySelectorAll('img, video').forEach((el) => {
    const on = () => el.classList.add('on');
    if (el.complete || el.readyState > 1) on(); else { el.addEventListener('load', on, { once: true }); el.addEventListener('loadeddata', on, { once: true }); el.addEventListener('error', on, { once: true }); }
  });
}

function show(c, sub, scroll) {
  cat = c;
  const subInfo = sub ? c.subs.find((s) => s[0] === sub) : null;
  list = c.page ? [] : pool(c, sub).filter((i) => !sub || inSub(i, sub));
  // Featured images carry their position from the Featured folder; featured videos keep their own order
  if (sub === 'featured') list.sort((a, b) => rank(a) - rank(b));
  document.querySelectorAll('.tab').forEach((t) => t.toggleAttribute('aria-current', t.dataset.id === c.id));
  document.querySelectorAll('.menu a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.cat === c.id && (a.dataset.sub || '') === sub));
  const page = !!c.page;
  document.querySelectorAll('[data-page]').forEach((el) => { el.hidden = el.dataset.page !== c.id; });
  document.querySelector('.intro').hidden = page;
  grid.hidden = page;
  $('#chips').hidden = page || !c.subs;
  const title = subInfo ? `${subInfo[1]} · ${c.label}` : c.label;
  document.title = c.id === 'home' ? `${site.name || 'Portfolio'} — Video, Drone, Photo & Graphic Design` : `${title} — ${site.name || 'Portfolio'}`;
  if (page) {
    $('#empty').hidden = true;
    if (c.id === 'home') showHome();
    if (c.id === 'about') showAbout();
    if (c.id === 'contact') showContact();
    if (scroll) window.scrollTo({ top: 0 });
    return;
  }
  const eyebrow = $('#eyebrow');
  eyebrow.hidden = !subInfo;
  eyebrow.innerHTML = subInfo ? `<a href="#${c.id}">${c.label}</a>` : '';
  $('#heading').textContent = subInfo ? subInfo[1] : c.label;
  $('#sub').textContent = subInfo ? subInfo[2] : c.sub;
  $('#chips').innerHTML = c.subs ? [['', 'All', items(c).length], ...c.subs.map(([id, name]) => [id, name, countSub(c, id)])]
    .map(([id, name, n]) => `<a href="#${c.id}${id ? '/' + id : ''}"${id === sub ? ' aria-current="true"' : ''}>${name}<small>${n}</small></a>`).join('') : '';
  const on = $('#chips [aria-current]');
  if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  grid.style.setProperty('--cols-m', c.cols[0]);
  grid.style.setProperty('--cols-t', c.cols[1]);
  grid.style.setProperty('--cols-d', c.cols[2]);
  const sizes = `(min-width:1100px) ${100 / c.cols[2]}vw, (min-width:760px) ${100 / c.cols[1]}vw, ${100 / c.cols[0]}vw`;

  $('#empty').hidden = list.length > 0;
  $('#empty').textContent = `${subInfo ? subInfo[1] : c.label} work is coming soon.`;
  grid.innerHTML = list.map((it, i) => tile(it, i, sizes)).join('');
  fadeIn(grid);
  if (scroll) window.scrollTo({ top: 0 });
}

[grid, $('#home-featured')].forEach((el) => el.addEventListener('click', (e) => {
  const t = e.target.closest('.tile');
  if (t) open(+t.dataset.i);
}));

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
