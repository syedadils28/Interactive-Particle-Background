const canvas = document.getElementById('particles');
const ctx = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STORAGE_KEY = 'sacoder-particles-cfg';
const DEFAULTS = {
  count: 120, size: 2, radius: 120, speed: 1.2, link: 130,
  glow: 8, lineAlpha: 0.5, lineWidth: 1,
  shape: 'circle', mode: 'lines', flow: 'float',
  attract: false, trails: false, showRing: true, hideText: false,
  theme: 'aurora', customColor: '#4f8cff', bg: 'midnight', bgImage: 'none',
  brand: 'SACODER', author: 'SYED ADIL S', tagline: 'Make your site alive'
};

const BG_IMAGES = {
  none: '',
  nebula: 'assets/bg-nebula.jpg',
  aurora: 'assets/bg-aurora.jpg',
  cyber: 'assets/bg-cyber.jpg',
  peaks: 'assets/bg-peaks.jpg'
};

const THEMES = {
  aurora: { colors: ['#ff8a3d', '#ff5a7a', '#a770ff', '#4f8cff', '#35d4ff'], lineRgb: '130,160,255' },
  cyber: { colors: ['#ff2a85', '#ff6bcb', '#9d4edd', '#00bbf9', '#00f5d4'], lineRgb: '0,220,255' },
  emerald: { colors: ['#a3e635', '#34d399', '#10b981', '#06b6d4', '#38bdf8'], lineRgb: '52,211,153' },
  ember: { colors: ['#fde047', '#fb923c', '#f97316', '#ef4444', '#f43f5e'], lineRgb: '251,146,60' },
  mono: { colors: ['#94a3b8', '#cbd5e1', '#e2e8f0', '#f8fafc', '#ffffff'], lineRgb: '203,213,225' }
};

const BG_THEMES = {
  midnight: { hex: '#0d1117', rgb: '13,17,23' },
  black: { hex: '#000000', rgb: '0,0,0' },
  navy: { hex: '#070d1f', rgb: '7,13,31' },
  void: { hex: '#140b24', rgb: '20,11,36' }
};

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function buildCustomTheme(hex) {
  const [r, g, b] = hexToRgb(hex);
  const mix = (f) => `rgb(${Math.min(255, Math.round(r + (255 - r) * f))},${Math.min(255, Math.round(g + (255 - g) * f))},${Math.min(255, Math.round(b + (255 - b) * f))})`;
  const shade = (f) => `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`;
  return { colors: [shade(0.75), hex, mix(0.25), mix(0.45), mix(0.65)], lineRgb: `${r},${g},${b}` };
}

function loadCfg() {
  const base = { ...DEFAULTS, ...(reduce ? { speed: 0.3 } : {}) };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') Object.assign(base, saved);
  } catch { }
  if (base.theme !== 'custom' && !THEMES[base.theme]) base.theme = DEFAULTS.theme;
  if (!BG_THEMES[base.bg]) base.bg = DEFAULTS.bg;
  if (!Object.prototype.hasOwnProperty.call(BG_IMAGES, base.bgImage)) base.bgImage = DEFAULTS.bgImage;
  return base;
}

function saveCfg() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch { }
}

const cfg = loadCfg();
const mouse = { x: -9999, y: -9999 };
let particles = [], ripples = [], w = 0, h = 0, dpr = 1, paused = false, rafId = 0;

const activeTheme = () => cfg.theme === 'custom' ? buildCustomTheme(cfg.customColor) : (THEMES[cfg.theme] || THEMES.aurora);
const activeBg = () => BG_THEMES[cfg.bg] || BG_THEMES.midnight;

// colour follows x position across the active palette
const colorAt = x => {
  const palette = activeTheme().colors;
  return palette[Math.max(0, Math.min(palette.length - 1, Math.floor((x / w) * palette.length)))];
};

function tracePolygon(sides, radius) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function traceStar(points, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

class Particle {
  constructor() {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.vx = (Math.random() - .5);
    this.vy = (Math.random() - .5);
    this.r = .6 + Math.random() * .9;      // size multiplier
    this.rot = Math.random() * Math.PI * 2;
    this.vrot = (Math.random() - .5) * .03;
    this.color = colorAt(this.x);
  }
  update() {
    // mouse interaction
    const dx = this.x - mouse.x, dy = this.y - mouse.y;
    const d = Math.hypot(dx, dy);
    if (d < cfg.radius && d > 0.01) {
      const f = (1 - d / cfg.radius) * 2.2 * (cfg.attract ? -1 : 1);
      this.vx += (dx / d) * f * .12;
      this.vy += (dy / d) * f * .12;
    }
    // directional flow bias
    if (cfg.flow === 'rise') this.vy -= .02;
    else if (cfg.flow === 'fall') this.vy += .02;
    // gentle damping keeps motion smooth
    this.vx *= .985; this.vy *= .985;
    // keep a minimum drift
    const sp = Math.hypot(this.vx, this.vy);
    if (sp < .15) { this.vx += (Math.random() - .5) * .05; this.vy += (Math.random() - .5) * .05; }
    this.x += this.vx * cfg.speed;
    this.y += this.vy * cfg.speed;
    this.rot += this.vrot * cfg.speed;
    // wrap around edges
    if (this.x < -10) this.x = w + 10; else if (this.x > w + 10) this.x = -10;
    if (this.y < -10) this.y = h + 10; else if (this.y > h + 10) this.y = -10;
    this.color = colorAt(this.x);
  }
  draw() {
    const rad = cfg.size * this.r;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (cfg.shape !== 'circle' && cfg.shape !== 'ring') ctx.rotate(this.rot);
    ctx.shadowColor = this.color;
    ctx.shadowBlur = cfg.glow;

    if (cfg.shape === 'ring') {
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.strokeStyle = this.color;
      ctx.lineWidth = Math.max(1, rad * 0.35);
      ctx.stroke();
    } else {
      if (cfg.shape === 'diamond') tracePolygon(4, rad * 1.25);
      else if (cfg.shape === 'triangle') tracePolygon(3, rad * 1.3);
      else if (cfg.shape === 'hexagon') tracePolygon(6, rad * 1.15);
      else if (cfg.shape === 'star') traceStar(4, rad * 1.45, rad * 0.45);
      else { ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); }
      ctx.fillStyle = this.color;
      ctx.fill();
    }
    ctx.restore();
  }
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  w = innerWidth; h = innerHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function syncCount() {
  while (particles.length < cfg.count) particles.push(new Particle());
  particles.length = cfg.count;
}

function connect() {
  if (cfg.mode === 'dots') return;
  const L = cfg.link, L2 = L * L;
  ctx.shadowBlur = 0;
  const rgb = activeTheme().lineRgb;
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i], near = [];
    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j];
      const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < L2) {
        const alpha = (1 - Math.sqrt(d2) / L) * cfg.lineAlpha;
        ctx.strokeStyle = `rgba(${rgb},${alpha})`;
        ctx.lineWidth = cfg.lineWidth;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        if (cfg.mode === 'triangles') near.push(b);
      }
    }
    if (cfg.mode === 'triangles') {
      for (let m = 0; m < near.length; m++) for (let n = m + 1; n < near.length; n++) {
        const p = near[m], q = near[n];
        const dx = p.x - q.x, dy = p.y - q.y;
        if (dx * dx + dy * dy < L2) {
          ctx.fillStyle = `rgba(${rgb},${(cfg.lineAlpha * 0.12).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.fill();
        }
      }
    }
  }
}

function spawnRipple(x, y) {
  ripples.push({ x, y, r: 8, maxR: Math.max(140, cfg.radius * 1.4), alpha: 0.7 });
  for (const p of particles) {
    const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
    if (d < cfg.radius && d > 0.01) {
      const push = (1 - d / cfg.radius) * 3.2 * (cfg.attract ? -1 : 1);
      p.vx += (dx / d) * push;
      p.vy += (dy / d) * push;
    }
  }
}

function stepPhysics() {
  for (const p of particles) p.update();
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += 5.5;
    rp.alpha = Math.max(0, 0.7 * (1 - rp.r / rp.maxR));
    if (rp.r >= rp.maxR) ripples.splice(i, 1);
  }
}

function renderFrame() {
  if (cfg.trails) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else {
    ctx.clearRect(0, 0, w, h);
  }
  connect();
  for (const p of particles) p.draw();
  const rgb = activeTheme().lineRgb;
  ctx.shadowBlur = 0;
  for (const rp of ripples) {
    ctx.strokeStyle = `rgba(${rgb},${rp.alpha.toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
  }
  // soft ring around the cursor
  if (cfg.showRing && mouse.x > -999) {
    ctx.strokeStyle = `rgba(${rgb},.18)`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, cfg.radius, 0, Math.PI * 2); ctx.stroke();
  }
}

function animate() {
  if (paused) { rafId = 0; return; }
  stepPhysics();
  renderFrame();
  rafId = requestAnimationFrame(animate);
}

/* ---------- Input ---------- */
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('mouseout', () => { mouse.x = mouse.y = -9999; });
addEventListener('touchmove', e => { const t = e.touches[0]; mouse.x = t.clientX; mouse.y = t.clientY; }, { passive: true });
addEventListener('touchend', () => { mouse.x = mouse.y = -9999; });
addEventListener('resize', resize);

/* ---------- Controls ---------- */
const sliderKeys = ['count', 'size', 'radius', 'speed', 'link', 'glow', 'lineAlpha', 'lineWidth'];
const syncSliders = () => {
  for (const key of sliderKeys) {
    const el = document.getElementById(key);
    el.value = cfg[key];
    el.parentElement.querySelector('output').textContent = cfg[key];
  }
};
sliderKeys.forEach(key => {
  const el = document.getElementById(key);
  el.addEventListener('input', () => {
    cfg[key] = +el.value;
    el.parentElement.querySelector('output').textContent = el.value;
    if (key === 'count') syncCount();
    saveCfg();
    if (paused) renderFrame();
  });
});

const segGroups = [];
function bindSegmented(attr, key, onChange) {
  const btns = document.querySelectorAll(`[${attr}]`);
  const sync = () => btns.forEach(b => b.setAttribute('aria-pressed', b.getAttribute(attr) === cfg[key]));
  btns.forEach(btn => btn.addEventListener('click', () => {
    cfg[key] = btn.getAttribute(attr);
    sync();
    if (onChange) onChange();
    saveCfg();
    if (paused) renderFrame();
  }));
  segGroups.push(sync);
}

bindSegmented('data-shape', 'shape');
bindSegmented('data-mode', 'mode');
bindSegmented('data-flow', 'flow');

const bgLayer = document.getElementById('bg-layer');
let bgImgEl = null;
const applyBg = () => document.documentElement.style.setProperty('--bg', activeBg().hex);
const applyBgImage = () => {
  const src = BG_IMAGES[cfg.bgImage] || '';
  bgLayer.style.backgroundImage = src ? `url("${src}")` : '';
  bgLayer.classList.toggle('active', Boolean(src));
  if (src) {
    bgImgEl = new Image();
    bgImgEl.src = src;
  } else {
    bgImgEl = null;
  }
};
const syncBgImgBtns = () => document.querySelectorAll('[data-bg-img]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bgImg === cfg.bgImage));

bindSegmented('data-bg', 'bg', () => {
  applyBg();
  if (cfg.bgImage !== 'none') {
    cfg.bgImage = 'none';
    syncBgImgBtns();
    applyBgImage();
  }
});
bindSegmented('data-bg-img', 'bgImage', applyBgImage);

const toggleSyncs = [];
function bindToggle(id, key, labelFn, onToggle, activeWhen = true) {
  const el = document.getElementById(id);
  const sync = () => {
    el.setAttribute('aria-pressed', cfg[key] === activeWhen);
    el.textContent = labelFn(cfg[key]);
  };
  const toggle = () => {
    cfg[key] = !cfg[key];
    sync();
    if (onToggle) onToggle();
    saveCfg();
    if (paused) renderFrame();
  };
  el.addEventListener('click', toggle);
  toggleSyncs.push(sync);
  return toggle;
}

const toggleForce = bindToggle('force', 'attract', v => 'Mouse: ' + (v ? 'attract' : 'repel'));
bindToggle('trails', 'trails', v => 'Trails: ' + (v ? 'on' : 'off'), () => {
  if (!cfg.trails) ctx.clearRect(0, 0, w, h);
});
bindToggle('ring', 'showRing', v => 'Cursor ring: ' + (v ? 'on' : 'off'));
const applyHeroVisibility = () => document.body.classList.toggle('hide-hero', cfg.hideText);
bindToggle('hide-text', 'hideText', v => 'Hero text: ' + (v ? 'off' : 'on'), applyHeroVisibility, false);

const customColorInput = document.getElementById('custom-color');
const customColorLabel = customColorInput.parentElement;
const syncThemeUI = () => {
  document.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', b.dataset.theme === cfg.theme));
  customColorInput.value = cfg.customColor;
  customColorLabel.classList.toggle('active', cfg.theme === 'custom');
  if (cfg.theme === 'custom') customColorLabel.style.background = cfg.customColor;
  else customColorLabel.style.background = '';
  for (const p of particles) p.color = colorAt(p.x);
};
document.querySelectorAll('[data-theme]').forEach(btn => btn.addEventListener('click', () => {
  cfg.theme = btn.dataset.theme;
  syncThemeUI();
  saveCfg();
  if (paused) renderFrame();
}));
customColorInput.addEventListener('input', () => {
  cfg.customColor = customColorInput.value;
  cfg.theme = 'custom';
  syncThemeUI();
  saveCfg();
  if (paused) renderFrame();
});

const heroBindings = [
  ['brand-input', '.hero .brand', 'brand'],
  ['author-input', '.hero .full-name', 'author'],
  ['tagline-input', '.hero .tagline', 'tagline']
];
const syncHeroText = () => {
  for (const [inputId, selector, key] of heroBindings) {
    const val = cfg[key];
    document.getElementById(inputId).value = val;
    document.querySelector(selector).textContent = val;
  }
};
heroBindings.forEach(([inputId, selector, key]) => {
  const input = document.getElementById(inputId);
  input.addEventListener('input', () => {
    cfg[key] = input.value;
    document.querySelector(selector).textContent = input.value;
    saveCfg();
  });
});

const playBtn = document.getElementById('play');
const togglePause = () => {
  paused = !paused;
  playBtn.setAttribute('aria-pressed', paused);
  playBtn.textContent = paused ? 'Play' : 'Pause';
  if (!paused && !rafId) animate();
};
playBtn.addEventListener('click', togglePause);

document.getElementById('reset').addEventListener('click', () => {
  Object.assign(cfg, DEFAULTS, reduce ? { speed: 0.3 } : {});
  ripples = [];
  syncAllUI();
  syncCount();
  saveCfg();
  renderFrame();
});

document.getElementById('save').addEventListener('click', () => {
  const snap = document.createElement('canvas');
  snap.width = canvas.width;
  snap.height = canvas.height;
  const sctx = snap.getContext('2d');
  sctx.fillStyle = activeBg().hex;
  sctx.fillRect(0, 0, snap.width, snap.height);
  if (cfg.bgImage !== 'none' && bgImgEl && bgImgEl.complete && bgImgEl.naturalWidth) {
    const scale = Math.max(snap.width / bgImgEl.naturalWidth, snap.height / bgImgEl.naturalHeight);
    const dw = bgImgEl.naturalWidth * scale, dh = bgImgEl.naturalHeight * scale;
    sctx.drawImage(bgImgEl, (snap.width - dw) / 2, (snap.height - dh) / 2, dw, dh);
    sctx.fillStyle = 'rgba(8, 12, 20, 0.42)';
    sctx.fillRect(0, 0, snap.width, snap.height);
  }
  sctx.drawImage(canvas, 0, 0);
  const a = document.createElement('a');
  a.download = 'sacoder-particles.png';
  a.href = snap.toDataURL('image/png');
  a.click();
});

const zenBtn = document.getElementById('zen');
const zenExit = document.getElementById('zen-exit');
const toggleZen = () => {
  const isZen = document.body.classList.toggle('zen');
  zenBtn.setAttribute('aria-pressed', isZen);
  zenExit.hidden = !isZen;
};
zenBtn.addEventListener('click', toggleZen);
zenExit.addEventListener('click', toggleZen);

// clicking anywhere outside the UI toggles repel/attract and spawns a ripple
addEventListener('click', e => {
  if (e.target.closest('.panel, .zen-exit')) return;
  toggleForce();
  spawnRipple(e.clientX, e.clientY);
  if (paused) renderFrame();
});

addEventListener('keydown', e => {
  if (e.target.matches('input, button, summary')) return;
  if (e.key === 'h' || e.key === 'H') toggleZen();
  else if (e.code === 'Space') { e.preventDefault(); togglePause(); }
});

function syncAllUI() {
  syncSliders();
  segGroups.forEach(fn => fn());
  toggleSyncs.forEach(fn => fn());
  applyBg();
  applyBgImage();
  applyHeroVisibility();
  syncThemeUI();
  syncHeroText();
}

/* ---------- Start ---------- */
resize(); // must run first so particles spread across the whole screen
if (innerWidth < 600) document.querySelector('.panel').open = false; // keep the text clear on phones
syncAllUI();
syncCount();
animate();
