document.documentElement.classList.add('js');
let createViewer = null;
try { ({ createViewer } = await import('./viewer.js')); }
catch (e) { console.warn('3D viewer unavailable:', e); }

/* ================= EDIT ME: your CAD models =================
   Put .glb / .obj files in assets/models/ and list them here.
   Models that fail to load fall back to a demo shape. */
const MODELS = [
  { name: 'JET1 | 6DOF Robotic Arm',                    tag: 'SOMTECH',                  file: 'assets/models/Jet1_v2_URDFOptimized.glb' },
  { name: 'REVONIC-EVA2 | Second Rover Prototype',      tag: 'SOMTECH',                  file: 'assets/models/REVONIC_EVA2.glb' },
  { name: 'REVONIC-EVA1 | First Rover Prototype',       tag: 'SOMTECH',                  file: 'assets/models/REVONIC_EVA1.glb' },
  { name: 'REVONIC-EVA2 MSS Module Rev2',               tag: 'SOMTECH',                  file: 'assets/models/DualLinkedMSS_assy_rev2_v1.glb' },
  { name: 'Zeus1 Welding platform',                     tag: 'Rainier',                  file: 'assets/models/Zeus1_FrameAssy_v1.glb' },
  { name: 'MaroonBird',                                 tag: 'TAMU',                     file: 'assets/models/MaroonBird.glb' },
  { name: 'TPU Filament Overhead Mount for PrusaXL2T',  tag: 'Prusa 3D Printer Mod',     file: 'assets/models/TPUFilamentMount_PrusaXL2T.glb' },
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- background video / image per section (data-video / data-image) ---- */
$$('.section').forEach(sec => {
  const v = sec.dataset.video, i = sec.dataset.image;
  let el;
  if (v) { el = document.createElement('video'); Object.assign(el, { src: v, muted: true, loop: true, autoplay: true, playsInline: true }); el.setAttribute('muted', ''); }
  else if (i) { el = document.createElement('img'); el.src = i; el.alt = ''; }
  if (!el) return;
  el.className = 'bg-media'; el.onerror = () => el.remove();
  const shade = document.createElement('div'); shade.className = 'bg-shade';
  sec.prepend(shade); sec.prepend(el);
});

/* ---- nav: scroll state, progress bar, section dots, scroll-spy, mobile menu ---- */
const topnav = $('#topnav'), progress = $('#progress'), links = $$('.nav-link');
const sections = $$('.section');
const dots = $('#dots');
sections.forEach(s => { const a = document.createElement('a'); a.href = '#' + s.id; a.dataset.id = s.id; dots.appendChild(a); });
addEventListener('scroll', () => {
  topnav.classList.toggle('scrolled', scrollY > 30);
  progress.style.width = (scrollY / (document.body.scrollHeight - innerHeight) * 100) + '%';
}, { passive: true });
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const id = e.target.id;
  const navId = ['nasa'].includes(id) ? 'projects' : id;
  links.forEach(l => l.classList.toggle('active', l.dataset.section === navId));
  $$('a', dots).forEach(d => d.classList.toggle('active', d.dataset.id === id));
}), { rootMargin: '-45% 0px -45% 0px' });
sections.forEach(s => spy.observe(s));
$('#navToggle').addEventListener('click', e => {
  const open = $('#navLinks').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', open);
});
links.forEach(l => l.addEventListener('click', () => $('#navLinks').classList.remove('open')));

/* ---- reveal on scroll ---- */
const rev = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } }), { threshold: .15 });
$$('.reveal').forEach(el => rev.observe(el));

/* ---- count-up metrics ---- */
const cnt = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cnt.unobserve(e.target);
  const el = e.target, end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
  const fmt = n => n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
  if (reduce) return;
  const t0 = performance.now();
  (function tick(t) { const p = Math.min((t - t0) / 1400, 1); el.textContent = fmt(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(t0);
}), { threshold: .6 });
$$('[data-count]').forEach(el => cnt.observe(el));

/* ---- experience tabs (with arrow-key support) ---- */
const tabs = $$('.tab');
function selectTab(t) {
  tabs.forEach(x => x.setAttribute('aria-selected', x === t));
  $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === t.dataset.tab));
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', e => {
    const n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!n) return;
    const nx = tabs[(i + n + tabs.length) % tabs.length]; nx.focus(); selectTab(nx);
  });
});

/* ---- skills filter ---- */
$('#chips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  $$('.chip').forEach(c => c.classList.toggle('on', c === b));
  $$('.skill').forEach(s => s.classList.toggle('dim', b.dataset.f !== 'all' && s.dataset.g !== b.dataset.f));
});

/* ---- CAD viewer + model picker ---- */
const list = $('#modelList');
const viewer = createViewer
  ? createViewer($('#mainViewer'), MODELS[0]?.file, MODELS[0]?.name)
  : { load: () => {} };
if (!createViewer) $('#mainViewer').textContent = 'The 3D viewer could not load. Check your internet connection.';
MODELS.forEach((m, i) => {
  const b = document.createElement('button');
  b.className = 'model-btn' + (i ? '' : ' active');
  b.innerHTML = `<span>${m.tag}</span>${m.name}`;
  b.onclick = () => { $$('.model-btn').forEach(x => x.classList.toggle('active', x === b)); viewer.load(m.file, m.name); };
  list.appendChild(b);
});

/* ---- hero: articulated "snake robot" chain that follows the cursor ---- */
const cv = $('#chain'), ctx = cv.getContext('2d');
const N = 38, L = 24, pts = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
let W, H, mx = null, my = null, stars = [];
function size() {
  const r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
  stars = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.2 + .2 }));
  pts.forEach((p, i) => { p.x = W * .62 + i * 2; p.y = H * .7; });
}
size(); addEventListener('resize', size);
const hero = $('#overview');
hero.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; });
hero.addEventListener('pointerleave', () => { mx = my = null; });
let heroVisible = true;
new IntersectionObserver(([e]) => heroVisible = e.isIntersecting).observe(hero);
function frame(t) {
  requestAnimationFrame(frame);
  if (!heroVisible) return;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#555';
  stars.forEach(s => { ctx.globalAlpha = .35 + .35 * Math.sin(t / 900 + s.x); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;
  // head target: cursor, or an idle Lissajous path
  const tx = mx ?? W * .62 + Math.cos(t / 1300) * W * .22;
  const ty = my ?? H * .62 + Math.sin(t / 900) * H * .18;
  const h = pts[0]; h.x += (tx - h.x) * .08; h.y += (ty - h.y) * .08;
  for (let i = 1; i < N; i++) { // follow-the-leader, fixed link length
    const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    b.x = a.x + dx / d * L; b.y = a.y + dy / d * L;
  }
  ctx.lineCap = 'round';
  for (let i = N - 1; i > 0; i--) {
    const a = pts[i - 1], b = pts[i], k = 1 - i / N;
    ctx.strokeStyle = `rgba(255,74,28,${.12 + k * .7})`; ctx.lineWidth = 1 + k * 5;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (i % 2 === 0) { ctx.fillStyle = '#000'; ctx.strokeStyle = `rgba(255,255,255,${.2 + k * .7})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, 2 + k * 4, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  ctx.fillStyle = '#ff4a1c'; ctx.beginPath(); ctx.arc(h.x, h.y, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,74,28,.4)'; ctx.beginPath(); ctx.arc(h.x, h.y, 16 + 3 * Math.sin(t / 250), 0, 7); ctx.stroke();
}
if (!reduce) requestAnimationFrame(frame);
