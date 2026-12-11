/* =========================================================
   Navidad en Nueva York · minijuego
   Todo el arte es SVG generado aquí mismo (sin imágenes externas).
   ========================================================= */
'use strict';

/* ---------------------------------------------------------
   CONFIG y TEXTOS se cargan desde textos.js (fácil de editar)
   --------------------------------------------------------- */
const CONFIG = window.CONFIG;
const TXT = window.TEXTOS;
const DIB = window.DIBUJOS;
const fmt = (str, vars = {}) =>
  String(str).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));

/* ---------------------------------------------------------
   Utilidades
   --------------------------------------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------
   Progreso guardado (0 = nada, 1..3 = niveles completados)
   --------------------------------------------------------- */
const Progress = {
  value: 0,
  load() {
    try {
      this.value = Math.min(3, Math.max(0, parseInt(localStorage.getItem(CONFIG.storageKey), 10) || 0));
    } catch (e) { this.value = 0; }
    // Atajo para probar: ?nivel=2 desbloquea hasta ahí
    const m = /[?&]nivel=(\d)/.exec(location.search);
    if (m) this.value = Math.min(3, Math.max(0, parseInt(m[1], 10) - 1 || 0));
    return this.value;
  },
  set(v) {
    this.value = Math.max(this.value, v);
    try { localStorage.setItem(CONFIG.storageKey, String(this.value)); } catch (e) { /* modo privado */ }
  },
  reset() {
    this.value = 0;
    try { localStorage.removeItem(CONFIG.storageKey); } catch (e) { /* nada */ }
  }
};

/* ---------------------------------------------------------
   Sonido: música opcional + campanitas con Web Audio
   --------------------------------------------------------- */
const Sound = (() => {
  let ctx = null, master = null, muted = false, music = null, musicBroken = false, started = false;

  const ICON_ON = '<svg viewBox="0 0 32 32" fill="none" stroke="#1a1a1a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#F2B632"/><path d="M21 11c2 2.5 2 7.500 0 10M25 7c4 4.500 4 13.500 0 18"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 32 32" fill="none" stroke="#1a1a1a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#ddd"/><path d="M22 12l7 8M29 12l-7 8"/></svg>';

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // Una campanita suave: fundamental + armónicos con caída rápida
  function bell(freq, delay = 0, dur = 1.3, vol = 0.16) {
    if (muted) return;
    const c = ensureCtx(); if (!c) return;
    const t = c.currentTime + delay;
    [[1, 1], [2.01, 0.32], [3.98, 0.1]].forEach(([mult, g]) => {
      const o = c.createOscillator(), e = c.createGain();
      o.type = 'sine';
      o.frequency.value = freq * mult;
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(vol * g, t + 0.012);
      e.gain.exponentialRampToValueAtTime(0.0001, t + dur / (mult * 0.7 + 0.3));
      o.connect(e); e.connect(master);
      o.start(t); o.stop(t + dur + 0.1);
    });
  }
  function tone(freq, delay = 0, dur = 0.2, vol = 0.06, type = 'sine') {
    if (muted) return;
    const c = ensureCtx(); if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), e = c.createGain();
    o.type = type; o.frequency.value = freq;
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(e); e.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function setupMusic() {
    if (music || !CONFIG.music) return;
    music = new Audio();
    music.loop = true;
    music.preload = 'none';
    music.volume = CONFIG.musicVolume;
    music.addEventListener('error', () => { musicBroken = true; });
    music.src = CONFIG.music;
  }
  function playMusic() {
    if (!music || musicBroken || muted) return;
    const p = music.play();
    if (p && p.catch) p.catch(() => { /* sin archivo o bloqueado: seguimos con campanitas */ });
  }

  function refreshButton() {
    const b = $('#soundBtn');
    b.innerHTML = muted ? ICON_OFF : ICON_ON;
    b.classList.toggle('off', muted);
    b.setAttribute('aria-pressed', String(!muted));
    b.title = muted ? 'Activar sonido' : 'Silenciar';
  }

  return {
    init() {
      refreshButton();
      $('#soundBtn').addEventListener('click', () => {
        if (!started) this.start();
        else this.toggle();
      });
    },
    // Debe llamarse desde un toque del usuario (requisito de iPhone)
    start() {
      if (started) return;
      started = true;
      ensureCtx();
      setupMusic();
      playMusic();
      refreshButton();
    },
    toggle() {
      muted = !muted;
      if (muted) { if (music) music.pause(); }
      else { ensureCtx(); playMusic(); bell(880, 0, .6, .08); }
      refreshButton();
    },
    correct() { [784, 988, 1175].forEach((f, i) => bell(f, i * 0.11, 1.2, 0.15)); },
    pick() { bell(1047, 0, 0.5, 0.06); },
    flip() { tone(620, 0, 0.07, 0.04, 'triangle'); },
    match() { [880, 1319].forEach((f, i) => bell(f, i * 0.1, 1, 0.14)); },
    wrong() { tone(330, 0, 0.22, 0.05); tone(277, 0.13, 0.3, 0.05); },
    levelUp() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, i * 0.13, 1.6, 0.15)); },
    tick() { tone(900, 0, 0.04, 0.025, 'triangle'); }
  };
})();

/* ---------------------------------------------------------
   Nieve de fondo
   --------------------------------------------------------- */
function initSnow() {
  const box = $('#snow');
  const n = reducedMotion ? 0 : (window.innerWidth < 600 ? 22 : 38);
  for (let i = 0; i < n; i++) {
    const f = document.createElement('i');
    f.className = 'flake';
    const s = rand(5, 13);
    f.style.cssText = `left:${rand(0, 100)}%;width:${s}px;height:${s}px;` +
      `animation-duration:${rand(9, 20)}s;animation-delay:${-rand(0, 20)}s;--sway:${rand(-40, 40)}px;opacity:${rand(.55, .95)}`;
    box.appendChild(f);
  }
}

/* ---------------------------------------------------------
   Confeti
   --------------------------------------------------------- */
const Confetti = (() => {
  const cv = $('#confetti');
  const cx = cv.getContext('2d');
  let parts = [], running = false, W = 0, H = 0, dpr = 1;
  const COLORS = ['#D2504B', '#3F7D58', '#F2B632', '#8DBBD9', '#ffffff', '#F4A6B8'];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function heart(x, y, s) {
    cx.beginPath();
    cx.moveTo(x, y + s * .3);
    cx.bezierCurveTo(x, y - s * .2, x - s, y - s * .2, x - s, y + s * .35);
    cx.bezierCurveTo(x - s, y + s * .8, x, y + s * 1.1, x, y + s * 1.3);
    cx.bezierCurveTo(x, y + s * 1.1, x + s, y + s * .8, x + s, y + s * .35);
    cx.bezierCurveTo(x + s, y - s * .2, x, y - s * .2, x, y + s * .3);
    cx.fill();
  }

  function loop() {
    cx.clearRect(0, 0, W, H);
    parts.forEach(p => {
      p.vy += 0.12; p.vx *= 0.992; p.vy *= 0.995;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
      cx.save();
      cx.translate(p.x, p.y); cx.rotate(p.rot);
      cx.globalAlpha = Math.min(1, p.life / 40);
      cx.fillStyle = p.color;
      if (p.heart) { heart(0, -p.size / 2, p.size * .5); }
      else { cx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); cx.lineWidth = 1; cx.strokeStyle = 'rgba(26,26,26,.5)'; cx.strokeRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
      cx.restore();
    });
    parts = parts.filter(p => p.life > 0 && p.y < H + 30);
    if (parts.length) requestAnimationFrame(loop);
    else { running = false; cx.clearRect(0, 0, W, H); }
  }

  return {
    burst(count = 120, origin) {
      if (reducedMotion) count = Math.round(count / 3);
      const ox = origin ? origin.x : W / 2;
      const oy = origin ? origin.y : H * 0.35;
      for (let i = 0; i < count; i++) {
        const a = rand(-Math.PI, 0);
        const sp = rand(4, 13);
        parts.push({
          x: ox, y: oy, vx: Math.cos(a) * sp * rand(.5, 1.3), vy: Math.sin(a) * sp - 2,
          size: rand(7, 14), rot: rand(0, 6), vr: rand(-.25, .25),
          color: pick(COLORS), heart: Math.random() < .22, life: rand(110, 200)
        });
      }
      if (!running) { running = true; requestAnimationFrame(loop); }
    },
    rain(seconds = 3) {
      const end = performance.now() + seconds * 1000;
      const drop = () => {
        const n = reducedMotion ? 2 : 6;
        for (let i = 0; i < n; i++) {
          parts.push({
            x: rand(0, W), y: -10, vx: rand(-1.5, 1.5), vy: rand(1, 4),
            size: rand(7, 13), rot: rand(0, 6), vr: rand(-.2, .2),
            color: pick(COLORS), heart: Math.random() < .25, life: 260
          });
        }
        if (!running) { running = true; requestAnimationFrame(loop); }
        if (performance.now() < end) setTimeout(drop, 120);
      };
      drop();
    }
  };
})();

/* ---------------------------------------------------------
   Woodstock celebrando con corazoncitos y notas musicales
   --------------------------------------------------------- */
const Buddy = {
  timer: null,
  cheer() {
    const el = $('#buddy');
    el.classList.add('show');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => el.classList.remove('show'), 2000);
    if (reducedMotion) return;
    const r = el.getBoundingClientRect();
    const symbols = ['❤️', '🎵', '💕', '🎶', '❤️', '✨'];
    for (let i = 0; i < 7; i++) {
      setTimeout(() => {
        const s = document.createElement('span');
        s.className = 'float-emoji';
        s.textContent = pick(symbols);
        s.style.left = (r.left + r.width / 2 + rand(-34, 34)) + 'px';
        s.style.top = (Math.max(r.top, window.innerHeight - 110) + rand(-10, 20)) + 'px';
        s.style.setProperty('--dx', rand(-50, 50) + 'px');
        document.body.appendChild(s);
        setTimeout(() => s.remove(), 1700);
      }, i * 110);
    }
  }
};

/* ---------------------------------------------------------
   Ventana emergente
   --------------------------------------------------------- */
const Modal = {
  show({ title, text, button = '¡Vamos!', art = '' }) {
    return new Promise(resolve => {
      $('#modalTitle').textContent = title;
      $('#modalText').textContent = text;
      $('#modalArt').innerHTML = art;
      const btn = $('#modalBtn');
      btn.textContent = button;
      $('#modal').hidden = false;
      btn.focus({ preventScroll: true });
      btn.onclick = () => { $('#modal').hidden = true; resolve(); };
    });
  }
};

/* ---------------------------------------------------------
   Pop-up grande y visible (respuestas del quiz, avisos)
   - con botón: bloquea y espera a que lo toque
   - con auto: aparece al centro unos segundos y se quita solo
   --------------------------------------------------------- */
const Pop = {
  timer: null,
  show({ kind = 'info', title = '', text = '', button = null, auto = 0, art = null }) {
    return new Promise(resolve => {
      clearTimeout(this.timer);
      const el = $('#pop');
      el.className = `pop ${kind} ${button ? 'blocking' : 'toast'}`;
      $('#popArt').innerHTML = art || (kind === 'good' || kind === 'party' ? woodstock({ hat: true }) : snoopyHead());
      $('#popTitle').textContent = title;
      $('#popText').textContent = text;
      const btn = $('#popBtn');
      btn.hidden = !button;
      if (button) btn.textContent = button;
      el.hidden = false;
      const card = $('.pop-card', el);
      card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
      const close = () => { clearTimeout(this.timer); el.hidden = true; resolve(); };
      btn.onclick = close;
      if (!button) {
        el.onclick = close;
        this.timer = setTimeout(close, auto || 2200);
      } else {
        el.onclick = null;
        btn.focus({ preventScroll: true });
      }
    });
  },
  hide() { clearTimeout(this.timer); $('#pop').hidden = true; }
};

/* ---------------------------------------------------------
   Globo de diálogo
   --------------------------------------------------------- */
function say(el, text, mood) {
  if (typeof el === 'string') el = $(el);
  if (!el) return;
  el.textContent = text;
  el.classList.remove('bpop', 'warn', 'good');
  void el.offsetWidth;
  el.classList.add('bpop');
  if (mood) el.classList.add(mood);
}


/* =========================================================
   ARTE Y ESCENARIOS
   Todos los dibujos individuales se cargan desde dibujos/*.svg
   (rutas configurables en textos.js -> window.DIBUJOS).
   Solo los pasteles armables se dibujan dinámicamente aquí.
   ========================================================= */
const C = {
  ink: '#1a1a1a', red: '#D2504B', green: '#3F7D58', greenL: '#5FA37A', blue: '#8DBBD9',
  blueD: '#5A8FB5', mustard: '#F2B632', paper: '#FDF8EE', brown: '#9a6a43', snow: '#F7FAFB'
};
const O = `stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
const T = `stroke="${C.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
const svg = (vb, inner, cls = '') =>
  `<svg class="art ${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;
const artImg = (src, cls = '') =>
  `<img class="art ${cls}" src="${src}" alt="" draggable="false">`;
const svgImg = (src, x, y, w, h) =>
  `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;

const starPath = (cx, cy, R, r, n = 5, rot = -90) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const rad = (rot + i * 180 / n) * Math.PI / 180;
    const rr = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (cx + rr * Math.cos(rad)).toFixed(1) + ' ' + (cy + rr * Math.sin(rad)).toFixed(1);
  }
  return d + 'Z';
};

/* ---------- Atajos a los dibujos externos (dibujos/*.svg) ---------- */
const snoopyHead  = ({ hat = true } = {}) => artImg(hat ? DIB.snoopyCabeza : DIB.snoopyBufanda);
const snoopyFull  = () => artImg(DIB.snoopy);
const woodstock   = () => artImg(DIB.emilio);
const candyHead   = () => artImg(DIB.candyCara);
const candyFull   = () => artImg(DIB.candy);
const spiderHang  = () => artImg(DIB.spidermanColgado);
const raptor      = () => artImg(DIB.velociraptor);
const grogu       = () => artImg(DIB.grogu);
const deathStar   = () => artImg(DIB.estrellaMuerte);
const ginger      = () => artImg(DIB.jengibre);
const grinch      = () => artImg(DIB.grinch);
const taxi        = () => artImg(DIB.taxi);
const mug         = () => artImg(DIB.cafe);
const tree        = () => artImg(DIB.arbol);
const photoPlaceholderSVG = () => artImg(DIB.fotoPlaceholder);

const STATION_ART = { 1: DIB.estacionPasteleria, 2: DIB.estacionRockefeller, 3: DIB.estacionCentralPerk };
const sceneSVG = n => artImg(STATION_ART[n]);

const BK_ICON_MAP = {
  shape: DIB.iconoForma, tiers: DIB.iconoPisos, baked: DIB.iconoHorno,
  frosting: DIB.iconoBetun, deco: DIB.iconoDecorar, detail: DIB.iconoDetalle,
  deliver: DIB.iconoEntrega, reset: DIB.iconoReiniciar
};
const bkSlotIcon = key => (BK_ICON_MAP[key] ? artImg(BK_ICON_MAP[key]) : '');
const bkStarSVG  = () => artImg(DIB.iconoEstrella);

/* Spider-Man balanceándose con el pastel dinámico recién terminado */
function spiderSwingCakeSVG(cakeMarkup) {
  return svg('0 0 280 230', `
    ${svgImg(DIB.spidermanBalanceo, 0, 0, 280, 230)}
    <svg x="150" y="48" width="110" height="104" viewBox="0 0 200 172">${cakeMarkup}</svg>`, 'ink');
}

/* =========================================================
   PASTELES DINÁMICOS (nivel 1: cientos de combinaciones)
   ========================================================= */
const FROSTINGS = {
  vanilla:    { name: 'Vainilla',  top: '#FFF3CF', side: '#F6DFA0' },
  chocolate:  { name: 'Chocolate', top: '#8F5E40', side: '#6E452C' },
  strawberry: { name: 'Fresa',     top: '#F9BCCB', side: '#EE93AA' }
};
const SPONGE = { top: '#F3D9A0', side: '#DDB067' };
const RAW    = { top: '#F8F0D6', side: '#EBDDB0' };
const TIER_H = 30;
const TIER_SCALE = [1, 0.74, 0.52];

function decoInner(id) {
  switch (id) {
    case 'berries': {
      const one = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
        <path d="M0 -12 C9 -12 13 -4 9 4 C6 10 2 13 0 13 C-2 13 -6 10 -9 4 C-13 -4 -9 -12 0 -12Z" fill="${C.red}" ${T}/>
        <path d="M-6 -12 L0 -7 L6 -12 L3 -16 L0 -12 L-3 -16Z" fill="${C.green}" ${T}/>
        <circle cx="-3" cy="-2" r="1" fill="#FFE9A8"/><circle cx="3" cy="1" r="1" fill="#FFE9A8"/><circle cx="-2" cy="6" r="1" fill="#FFE9A8"/>
      </g>`;
      return one(-30, -6, 1) + one(0, 0, 1.1) + one(30, -6, 1);
    }
    case 'sprinkles': {
      const pts = [[-36,-2,20,0],[-24,5,-30,1],[-12,-6,60,2],[-2,4,10,3],[10,-4,-45,4],[22,5,35,0],[34,-1,-20,1],[-30,-9,-60,3],[-18,2,80,4],[4,-9,25,0],[16,-1,-70,2],[28,-7,50,3],[-6,8,-10,1],[38,5,70,2],[-40,6,-15,4]];
      const cols = [C.red, C.green, '#ffffff', C.mustard, C.blue];
      return pts.map(([x, y, r, c]) =>
        `<rect x="-4.5" y="-1.4" width="9" height="2.8" rx="1.4" transform="translate(${x} ${y}) rotate(${r})" fill="${cols[c]}" stroke="${C.ink}" stroke-width=".8"/>`).join('');
    }
    case 'ginger':
      return svgImg(DIB.jengibre, -22, -40, 46, 44.2);
    case 'star':
      return `<path d="${starPath(0, -12, 22, 9)}" fill="${C.mustard}" ${O}/>
              <path d="M-5 -16 l3 -3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M-34 -22 l0 8 M-38 -18 l8 0 M36 -26 l0 6 M33 -23 l6 0" stroke="${C.mustard}" stroke-width="2.5" stroke-linecap="round"/>`;
    default: return '';
  }
}

function frontPoint(shape, cx, top, s, t, dy) {
  if (shape === 'square') {
    const w = 64 * s, d = 22 * s;
    return [cx - w + 2 * w * t, top + d * (1 - Math.abs(2 * t - 1)) + dy];
  }
  const rx = (shape === 'star' ? 52 : 58) * s, ry = (shape === 'star' ? 17 : 19) * s;
  const a = Math.PI * t;
  return [cx - rx * Math.cos(a), top + ry * Math.sin(a) + dy];
}

function tierSVG(shape, cx, top, s, f) {
  const h = TIER_H, fx = n => n.toFixed(1);
  if (shape === 'round') {
    const rx = 58 * s, ry = 19 * s;
    return `<path d="M${fx(cx - rx)} ${top} L${fx(cx - rx)} ${top + h} A${fx(rx)} ${fx(ry)} 0 0 0 ${fx(cx + rx)} ${top + h} L${fx(cx + rx)} ${top}Z" fill="${f.side}" ${O}/>
      <ellipse cx="${cx}" cy="${top}" rx="${fx(rx)}" ry="${fx(ry)}" fill="${f.top}" ${O}/>`;
  }
  if (shape === 'square') {
    const w = 64 * s, d = 22 * s;
    const L = `M${fx(cx - w)} ${top} L${cx} ${fx(top + d)} L${cx} ${fx(top + d + h)} L${fx(cx - w)} ${top + h}Z`;
    const R = `M${cx} ${fx(top + d)} L${fx(cx + w)} ${top} L${fx(cx + w)} ${top + h} L${cx} ${fx(top + d + h)}Z`;
    return `<path d="${L}" fill="${f.side}" ${O}/><path d="${R}" fill="${f.side}" ${O}/><path d="${R}" fill="#000" opacity=".12"/>
      <path d="M${fx(cx - w)} ${top} L${cx} ${fx(top - d)} L${fx(cx + w)} ${top} L${cx} ${fx(top + d)}Z" fill="${f.top}" ${O}/>`;
  }
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = (-90 + i * 36) * Math.PI / 180, r = (i % 2 ? 36 : 66) * s;
    pts.push([cx + r * Math.cos(rad), top + 0.42 * r * Math.sin(rad)]);
  }
  const faces = [];
  for (let i = 0; i < 10; i++) {
    const a = pts[i], b = pts[(i + 1) % 10];
    if (b[0] - a[0] < -0.01) faces.push({ a, b, my: (a[1] + b[1]) / 2, lit: (b[1] - a[1]) > 0 });
  }
  faces.sort((p, q) => p.my - q.my);
  const fp = p => fx(p[0]) + ' ' + fx(p[1]);
  let body = '';
  faces.forEach(fc => {
    const d = `M${fp(fc.a)} L${fp(fc.b)} L${fx(fc.b[0])} ${fx(fc.b[1] + h)} L${fx(fc.a[0])} ${fx(fc.a[1] + h)}Z`;
    body += `<path d="${d}" fill="${f.side}" ${O}/>` + (fc.lit ? '' : `<path d="${d}" fill="#000" opacity=".12"/>`);
  });
  return body + `<path d="M${pts.map(fp).join(' L')}Z" fill="${f.top}" ${O}/>`;
}

function detailSVG(id, shape, cx, top, s) {
  const h = TIER_H, N = 14;
  const fp = (t, dy) => frontPoint(shape, cx, top, s, t, dy);
  const cols = [C.red, C.mustard, C.green, C.blue];
  if (id === 'lights') {
    let wire = '', bulbs = '';
    for (let k = 0; k <= 20; k++) { const p = fp(k / 20, h * 0.42); wire += (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    for (let k = 0; k < 7; k++) {
      const p = fp((k + 0.5) / 7, h * 0.42 + 3);
      bulbs += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${Math.max(2.8, 4 * s).toFixed(1)}" fill="${cols[k % 4]}" ${T}/>`;
    }
    return `<path d="${wire}" fill="none" ${T}/>${bulbs}`;
  }
  if (id === 'ribbon') {
    let a = '', b = '';
    for (let k = 0; k <= N; k++) { const p = fp(k / N, h * 0.3); a += (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    for (let k = N; k >= 0; k--) { const p = fp(k / N, h * 0.64); b += 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    return `<path d="${a}${b}Z" fill="${C.red}" ${T}/>`;
  }
  if (id === 'snow') {
    const seeds = [[.08, .3], [.2, .7], [.3, .35], [.42, .8], [.5, .3], [.6, .75], [.7, .4], [.82, .8], [.92, .32], [.14, .5], [.76, .58], [.36, .58]];
    return seeds.map(([t, d], i) => {
      const p = fp(t, h * d);
      return i % 3 === 0
        ? `<path d="${starPath(p[0], p[1], 5 * Math.max(.7, s), 1.6, 6)}" fill="#fff" ${T} stroke-width="1.2"/>`
        : `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" fill="#fff" stroke="${C.ink}" stroke-width="1"/>`;
    }).join('');
  }
  return '';
}

function cakeInner(shape, frosting, deco, opts = {}) {
  const { tiers = 1, detail = null, baked = true, plate: showPlate = true } = opts;
  const f = frosting ? FROSTINGS[frosting] : (baked ? SPONGE : RAW);
  const cx = 100, baseTop = 108;
  const plate = showPlate ? `<ellipse cx="100" cy="140" rx="90" ry="24" fill="#fff" ${O}/><ellipse cx="100" cy="138" rx="70" ry="17" fill="#EAF3F9" stroke="${C.ink}" stroke-width="1.5"/>` : '';
  const n = shape ? Math.max(1, Math.min(3, tiers)) : 1;
  const topY = baseTop - (n - 1) * TIER_H;
  let body = '';
  if (!shape) {
    body = `<ellipse cx="100" cy="124" rx="58" ry="19" fill="none" stroke="${C.ink}" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>
            <text x="100" y="136" text-anchor="middle" font-size="40" font-family="Architects Daughter, cursive" fill="${C.ink}" opacity=".35">?</text>`;
  } else {
    for (let i = 0; i < n; i++) {
      const s = TIER_SCALE[i], top = baseTop - i * TIER_H;
      body += tierSVG(shape, cx, top, s, f);
      if (detail) body += detailSVG(detail, shape, cx, top, s);
    }
  }
  const sTop = TIER_SCALE[n - 1];
  const dec = shape && deco ? `<g transform="translate(${cx} ${topY + 4}) scale(${Math.max(sTop, 0.74).toFixed(2)})" class="deco">${decoInner(deco)}</g>` : '';
  return { inner: plate + body + dec, topY };
}

function cakeSVG(shape, frosting, deco, opts = {}) {
  const { inner, topY } = cakeInner(shape, frosting, deco, opts);
  const y0 = topY - 58;
  const vb = opts.vb || `0 ${y0} 200 ${172 - y0}`;
  return svg(vb, inner, 'cake');
}

const decoIcon = id => svg('-48 -48 96 64', `<ellipse cx="0" cy="6" rx="46" ry="10" fill="${FROSTINGS.vanilla.top}" ${T}/>${decoInner(id)}`);
const frostingIcon = id => {
  const f = FROSTINGS[id];
  return svg('0 0 80 60', `
    <ellipse cx="40" cy="48" rx="30" ry="8" fill="${f.side}" ${O}/>
    <path d="M12 46 C12 34 24 32 28 30 C20 20 36 14 40 12 C44 14 60 20 52 30 C56 32 68 34 68 46 C58 54 22 54 12 46Z" fill="${f.top}" ${O}/>
    <path d="M24 40 Q40 46 56 38 M30 29 Q40 33 50 28" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`);
};
const shapeIcon  = id => cakeSVG(id, null, null);
const tiersIcon  = n  => cakeSVG('round', 'vanilla', null, { tiers: +n });
const detailIcon = id => cakeSVG('round', 'vanilla', null, { detail: id });

/* =========================================================
   ESCENAS COMPUESTAS (combinan fondos + archivos dibujos/*.svg)
   ========================================================= */
function perkBannerSVG() {
  let bricks = '';
  for (let r = 0; r < 7; r++) bricks += `<path d="M0 ${r * 18 + 6} H400" stroke="#6E4B38" stroke-width="1.5" opacity=".5"/>`;
  for (let r = 0; r < 7; r++) for (let c = 0; c < 14; c++) bricks += `<path d="M${(c * 30 + (r % 2) * 15)} ${r * 18 + 6} v18" stroke="#6E4B38" stroke-width="1.2" opacity=".35"/>`;
  let garlandBulbs = '';
  const bcols = [C.red, C.mustard, C.green, C.blue];
  for (let i = 0; i < 9; i++) {
    const bx = 114 + i * 21.5, by = 56 + (i % 2 ? 4 : 0);
    garlandBulbs += `<circle cx="${bx}" cy="${by}" r="3.2" fill="${bcols[i % 4]}" ${T} stroke-width="1.4"/>`;
  }
  return svg('0 0 400 155', `
  <defs><clipPath id="perkWinClip"><rect x="308" y="54" width="76" height="62" rx="3"/></clipPath></defs>
  <rect width="400" height="155" fill="#9B6A4E"/>
  ${bricks}
  <rect y="128" width="400" height="27" fill="#C99A62"/><path d="M0 128 H400" ${O}/>
  <path d="M24 0 V24 M376 0 V24" ${T}/>
  <circle cx="24" cy="32" r="8.5" fill="#FFE9A8" ${O}/><circle cx="376" cy="32" r="8.5" fill="#FFE9A8" ${O}/>
  <rect x="14" y="56" width="60" height="5" rx="2" fill="${C.brown}" ${T}/>
  <path d="M20 56 v-10 h10 v10 M35 56 v-10 h10 v10 M50 56 v-10 h10 v10" fill="#fff" ${T}/>
  <rect x="114" y="12" width="172" height="38" rx="8" fill="${C.green}" ${O}/>
  <rect x="120" y="17" width="160" height="28" rx="5" fill="none" stroke="${C.mustard}" stroke-width="2"/>
  <text x="200" y="39" text-anchor="middle" font-family="Architects Daughter, Comic Sans MS, cursive" font-size="24" fill="${C.mustard}" stroke="${C.ink}" stroke-width=".6">Central Perk</text>
  <rect x="308" y="54" width="76" height="62" rx="4" fill="#2F4F73" ${O}/>
  <g clip-path="url(#perkWinClip)">
    <g fill="#fff" opacity=".8"><circle cx="322" cy="64" r="1.4"/><circle cx="358" cy="62" r="1.4"/><circle cx="372" cy="74" r="1.2"/><circle cx="326" cy="96" r="1.4"/></g>
    <g class="bar-add" data-stage="5">${svgImg(DIB.estrellaMuerte, 310, 55, 25.2, 25.2)}</g>
    <g class="bar-add" data-stage="6">${svgImg(DIB.velociraptorVentana, 334.4, 67, 54.7, 57.8)}</g>
    <path d="M308 110 q18 -6 38 0 t38 0 V118 H308Z" fill="#fff"/>
  </g>
  <rect x="308" y="54" width="76" height="62" rx="4" fill="none" ${O}/>
  <path d="M346 54 V116 M308 85 H384" ${T}/>

  <g class="bar-add" data-stage="4">
    <rect x="83" y="22" width="22" height="28" rx="3" fill="#6F4C9E" ${T}/>
    <rect x="86" y="25" width="16" height="22" rx="2" fill="none" stroke="${C.mustard}" stroke-width="3.2"/>
    <circle cx="94" cy="36" r="2.2" fill="${C.mustard}"/>
  </g>

  <g class="bar-add" data-stage="2">
    <path d="M108 50 Q154 64 200 54 Q246 64 292 50" fill="none" stroke="#2D6A46" stroke-width="7" stroke-linecap="round"/>
    <path d="M108 50 Q154 64 200 54 Q246 64 292 50" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-dasharray="3 4"/>
    ${garlandBulbs}
    <circle cx="200" cy="13" r="5" fill="${C.red}" ${T}/>
    <path d="M196 13 L184 7 L187 18Z M204 13 L216 7 L213 18Z" fill="${C.red}" ${T}/>
  </g>

  <g class="bar-add" data-stage="1">
    ${svgImg(DIB.arbol, 18, 65, 78, 78)}
    ${svgImg(DIB.candy, 319.6, 99.6, 39.8, 52.3)}
  </g>

  <rect x="116" y="84" width="128" height="30" rx="14" fill="#E8812A" ${O}/>
  <rect x="106" y="102" width="148" height="30" rx="12" fill="#F29A3F" ${O}/>
  <rect x="98" y="94" width="22" height="42" rx="10" fill="#E8812A" ${O}/>
  <rect x="240" y="94" width="22" height="42" rx="10" fill="#E8812A" ${O}/>
  <path d="M180 106 V130" ${T}/>
  <path d="M114 136 V146 M246 136 V146" ${O}/>

  <g class="bar-add" data-stage="3">
    ${svgImg(DIB.snoopy, 116, 54, 63, 72.2)}
    ${svgImg(DIB.emilio, 174, 80.4, 32, 34.4)}
    <path d="M276 104 q-3 -7 0 -11 M289 104 q-3 -7 0 -11" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="297" cy="115" rx="8" ry="3" fill="#fff" ${T} stroke-width="1.4"/>
    <circle cx="295" cy="113" r="2.2" fill="#B9733D"/><circle cx="299" cy="113" r="2.2" fill="#B9733D"/>
  </g>

  <g class="bar-add" data-stage="5">
    ${svgImg(DIB.grogu, 206.6, 76.4, 37.8, 37.1)}
  </g>

  <g class="bar-add" data-stage="4">
    <g transform="translate(94 94) rotate(-14)">
      <rect x="-2.5" y="-22" width="5" height="24" rx="1.5" fill="#7A4A28" ${T} stroke-width="1.6"/>
      <ellipse cx="0" cy="10" rx="8.5" ry="7.5" fill="#D98F45" ${T}/>
      <ellipse cx="0" cy="22" rx="11.5" ry="10.5" fill="#D98F45" ${T}/>
      <circle cx="0" cy="12" r="3" fill="#472814"/>
      <path d="M-3 24 H3" stroke="#472814" stroke-width="2"/>
    </g>
  </g>

  <rect x="266" y="116" width="38" height="6" rx="2" fill="${C.brown}" ${T}/><path d="M272 122 V143 M298 122 V143" ${T}/>
  <path d="M271 116 v-9 h10 v9 M284 116 v-9 h10 v9" fill="#fff" ${T}/>

  <g class="bar-add" data-stage="6">
    ${svgImg(DIB.spidermanColgado, 262, 0, 50.6, 81)}
  </g>

  <g class="bar-add" data-stage="7">
    <rect x="16" y="130" width="18" height="16" rx="2" fill="${C.red}" ${T}/>
    <path d="M25 130 V146 M16 138 H34" stroke="${C.mustard}" stroke-width="3"/>
    <rect x="64" y="132" width="20" height="15" rx="2" fill="${C.blue}" ${T}/>
    <path d="M74 132 V147 M64 139 H84" stroke="${C.red}" stroke-width="3"/>
    <rect x="38" y="135" width="16" height="12" rx="2" fill="${C.mustard}" ${T}/>
    <path d="M46 135 V147" stroke="${C.green}" stroke-width="3"/>
    <g fill="${C.red}" stroke="${C.ink}" stroke-width="1.5">
      <path d="M168 62 c-3 -4 -8 -1 -5 3.5 c2 2.8 5 4.8 5 4.8 s3 -2 5 -4.8 c3 -4.5 -2 -7.5 -5 -3.5Z"/>
      <path d="M222 68 c-2.5 -3.5 -7 -1 -4.5 3 c1.8 2.4 4.5 4 4.5 4 s2.7 -1.6 4.5 -4 c2.5 -4 -2 -6.5 -4.5 -3Z" fill="#F4A6B8"/>
    </g>
    <path d="M138 66 l0 8 M134 70 l8 0 M250 64 l0 7 M246.5 67.5 l7 0 M38 78 l0 6 M35 81 l6 0" stroke="${C.mustard}" stroke-width="2.2" stroke-linecap="round"/>
  </g>`, 'perk');
}

/* ---------- Mapa de Nueva York ---------- */
const MAP_STATIONS = [
  { n: 1, name: TXT.map.estaciones[0].name, place: TXT.map.estaciones[0].place, ix: 306, iy: 578, ax: 288, ay: 650 },
  { n: 2, name: TXT.map.estaciones[1].name, place: TXT.map.estaciones[1].place, ix: 64, iy: 432, ax: 192, ay: 506 },
  { n: 3, name: TXT.map.estaciones[2].name, place: TXT.map.estaciones[2].place, ix: 306, iy: 290, ax: 288, ay: 364 }
];
const MAP_PATH = 'M160 718 C160 690 288 704 288 650 C288 580 192 576 192 506 C192 436 288 434 288 364';
const MAP_HOME = { x: 160, y: 718 };
const ICON = 112;

function pine(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-4" y="-6" width="8" height="10" fill="${C.brown}" ${T}/>
    <path d="M0 -50 L14 -26 L7 -26 L18 -10 L-18 -10 L-7 -26 L-14 -26Z" fill="${C.green}" ${T}/>
    <path d="M-6 -36 q6 -4 12 0 M-10 -20 q10 -6 20 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}

function mapHouse() {
  let bulbs = '';
  const cols = [C.red, C.mustard, C.green, C.blue];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    bulbs += `<circle cx="${10 + 64 * t}" cy="${662 - 56 * t + 3}" r="3.8" fill="${cols[i % 4]}" ${T}/>`;
    bulbs += `<circle cx="${74 + 64 * t}" cy="${606 + 56 * t + 3}" r="3.8" fill="${cols[(i + 2) % 4]}" ${T}/>`;
  }
  return `<g>
    <path d="M102 640 q-6 -14 4 -22 q-8 -12 2 -20" fill="none" stroke="#c9d3da" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <rect x="22" y="660" width="104" height="62" fill="${C.red}" ${O}/>
    <path d="M10 662 L74 606 L138 662Z" fill="#fff" ${O}/>
    <path d="M24 662 L74 618 L124 662" fill="none" stroke="#B9CFE0" stroke-width="3"/>
    <rect x="98" y="616" width="16" height="30" fill="#A0553F" ${O}/>
    <rect x="95" y="610" width="22" height="8" rx="3" fill="#fff" ${O}/>
    <rect x="34" y="676" width="22" height="22" fill="#FFE9A8" ${O}/><path d="M45 676 V698 M34 687 H56" ${T}/>
    <rect x="96" y="676" width="22" height="22" fill="#FFE9A8" ${O}/><path d="M107 676 V698 M96 687 H118" ${T}/>
    <rect x="62" y="684" width="26" height="38" rx="3" fill="${C.green}" ${O}/>
    <circle cx="75" cy="697" r="7" fill="none" stroke="#2f6b3f" stroke-width="4"/><circle cx="75" cy="690" r="2.5" fill="${C.red}"/>
    <circle cx="83" cy="706" r="1.8" fill="${C.mustard}"/>
    ${bulbs}
    <path d="M14 722 H134" ${O}/>
  </g>`;
}

function mapSnowman(x, y) {
  return `<g transform="translate(${x} ${y})">
    <circle cx="0" cy="-12" r="16" fill="#fff" ${O}/><circle cx="0" cy="-36" r="12" fill="#fff" ${O}/><circle cx="0" cy="-54" r="9" fill="#fff" ${O}/>
    <path d="M-14 -40 L-30 -50 M14 -40 L30 -52" fill="none" ${O}/>
    <path d="M-9 -60 L9 -60 L6 -72 L-6 -72Z" fill="${C.ink}" ${T}/><path d="M-11 -60 H11" ${O}/>
    <path d="M-9 -45 Q0 -40 9 -45 L12 -38 Q0 -33 -10 -38Z" fill="${C.red}" ${T}/>
    <circle cx="-3" cy="-55" r="1.3" fill="${C.ink}"/><circle cx="3" cy="-55" r="1.3" fill="${C.ink}"/>
    <path d="M0 -52 L9 -50 L0 -49Z" fill="#F28C28" ${T}/>
    <circle cx="0" cy="-30" r="1.5" fill="${C.ink}"/><circle cx="0" cy="-22" r="1.5" fill="${C.ink}"/>
  </g>`;
}

function empireState() {
  const cx = 240, base = 216;
  const lit = (x, y, w, h, col) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}" ${O}/>`;
  const glow = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity=".22"/>`;
  return `<g>
    ${glow(cx, 70, 46, C.red)}${glow(cx, 110, 52, C.green)}
    ${lit(cx - 44, 160, 88, base - 160, '#7C93A8')}
    ${lit(cx - 32, 130, 64, 32, C.green)}
    ${lit(cx - 22, 104, 44, 28, C.red)}
    ${lit(cx - 15, 82, 30, 24, C.green)}
    ${lit(cx - 9, 64, 18, 20, C.red)}
    <path d="M${cx - 5} 64 L${cx} 40 L${cx + 5} 64Z" fill="${C.green}" ${O}/>
    <path d="M${cx} 40 V14" ${O}/>
    <circle cx="${cx}" cy="14" r="3" fill="${C.mustard}" ${T}/>
    <g stroke="#FFE9A8" stroke-width="3" stroke-linecap="round">
      <path d="M${cx - 26} 140 h0 M${cx - 12} 140 h0 M${cx + 2} 140 h0 M${cx + 16} 140 h0 M${cx + 26} 140 h0"/>
      <path d="M${cx - 14} 114 h0 M${cx} 114 h0 M${cx + 14} 114 h0"/>
      <path d="M${cx - 6} 92 h0 M${cx + 6} 92 h0"/>
      <path d="M${cx - 34} 176 h0 M${cx - 18} 176 h0 M${cx - 2} 176 h0 M${cx + 14} 176 h0 M${cx + 30} 176 h0 M${cx - 26} 196 h0 M${cx - 8} 196 h0 M${cx + 10} 196 h0 M${cx + 28} 196 h0"/>
    </g>
  </g>`;
}

function mapSkyline() {
  const b = [[0, 40, 78], [36, 36, 112], [70, 46, 86], [112, 30, 128], [138, 40, 100], [178, 34, 134], [290, 38, 126], [324, 44, 92], [364, 34, 140], [396, 44, 104], [436, 44, 120]];
  const cols = ['#6D8BA6', '#8FA9BE', '#7A95AB'];
  let s = '';
  b.forEach(([x, w, h], i) => {
    s += `<rect x="${x}" y="${216 - h}" width="${w}" height="${h}" fill="${cols[i % 3]}" ${O}/>`;
    for (let yy = 216 - h + 10; yy < 206; yy += 14) for (let xx = x + 6; xx < x + w - 6; xx += 11) {
      if (((xx * 7 + yy * 3) % 5) < 3) s += `<rect x="${xx}" y="${yy}" width="4" height="6" fill="#FFE9A8"/>`;
    }
  });
  s += `<g transform="translate(52 ${216 - 86})"><rect x="-10" y="-22" width="20" height="18" fill="${C.brown}" ${T}/><path d="M-12 -22 L0 -32 L12 -22Z" fill="#6E4B38" ${T}/><path d="M-8 -4 V4 M8 -4 V4" ${T}/></g>`;
  return s;
}

function mapSVG() {
  const stationSVG = MAP_STATIONS.map(s => {
    const x = s.ix, y = s.iy, cx = s.ix + ICON / 2;
    return `<g class="station locked" data-n="${s.n}" tabindex="0" role="button" aria-label="Estación ${s.n}: ${s.name}">
      <g class="st-art">${svgImg(STATION_ART[s.n], x, y, ICON, ICON)}</g>
      <rect class="lockmask" x="${x}" y="${y}" width="${ICON}" height="${ICON}" fill="#F7FAFB" opacity=".62"/>
      <g class="lockicon" transform="translate(${cx} ${y + ICON / 2})">
        <path d="M-12 -4 V-12 a12 12 0 0 1 24 0 V-4" fill="none" ${O}/><rect x="-17" y="-4" width="34" height="26" rx="5" fill="${C.mustard}" ${O}/><circle cx="0" cy="8" r="3.5" fill="${C.ink}"/>
      </g>
      <g transform="translate(${cx} ${y - 16})">
        <rect x="-62" y="-13" width="124" height="26" rx="8" fill="#fff" ${O}/>
        <circle cx="-46" cy="0" r="11" fill="${C.mustard}" ${O}/>
        <text x="-46" y="5" text-anchor="middle" font-family="Architects Daughter, Comic Sans MS, cursive" font-size="14" fill="${C.ink}">${s.n}</text>
        <text x="8" y="5" text-anchor="middle" font-family="Architects Daughter, Comic Sans MS, cursive" font-size="13.5" fill="${C.ink}">${s.name}</text>
      </g>
      <g class="donebadge" transform="translate(${x + ICON - 4} ${y + 6})"><circle r="14" fill="${C.green}" ${O}/><path d="M-6 0 L-2 5 L7 -5" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g class="pin" transform="translate(${cx} ${y - 40})"><path d="M-10 -10 L10 -10 L0 4Z" fill="${C.red}" ${O}/></g>
      <rect class="hit" x="${x - 8}" y="${y - 34}" width="${ICON + 16}" height="${ICON + 40}"/>
    </g>`;
  }).join('');

  return svg('0 0 480 760', `
  <defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8DB6D6"/><stop offset="1" stop-color="#DCEBF5"/></linearGradient></defs>
  <rect width="480" height="760" fill="${C.snow}"/>
  <rect width="480" height="218" fill="url(#skyG)"/>
  <g fill="#fff" opacity=".85">
    <circle cx="40" cy="30" r="2"/><circle cx="120" cy="18" r="2.5"/><circle cx="170" cy="52" r="1.8"/><circle cx="420" cy="28" r="2.5"/><circle cx="380" cy="60" r="1.8"/><circle cx="80" cy="64" r="1.8"/>
  </g>
  ${svgImg(DIB.estrellaMuerte, 70, 34, 60, 60)}
  <path d="M360 36 q10 -12 24 -4 q8 -10 24 0 q12 -2 14 8Z" fill="#fff" ${T}/>
  ${mapSkyline()}
  ${empireState()}
  ${svgImg(DIB.spidermanColgado, 382, 0, 59.4, 95)}
  <rect x="-4" y="216" width="488" height="28" fill="#8A97A3" ${O}/>
  <path d="M0 230 H480" stroke="#FDF8EE" stroke-width="3" stroke-dasharray="14 10"/>
  <path d="M-4 244 q30 -6 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" fill="#fff" stroke="none"/>
  ${svgImg(DIB.taxi, 40, 190, 92, 60)}
  <g fill="#E3EEF5" stroke="#B9CFE0" stroke-width="2">
    <ellipse cx="240" cy="470" rx="46" ry="9"/><ellipse cx="60" cy="620" rx="42" ry="8"/><ellipse cx="440" cy="590" rx="30" ry="7"/><ellipse cx="240" cy="600" rx="34" ry="7"/><ellipse cx="50" cy="360" rx="36" ry="7"/>
  </g>
  ${pine(36, 330, 1.1)}${pine(70, 318, .8)}${pine(444, 476, 1.1)}${pine(418, 462, .75)}${pine(40, 590, .9)}${pine(446, 330, .9)}${pine(196, 640, .8)}
  <path id="mapPath" d="${MAP_PATH}" fill="none" stroke="${C.red}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 15" opacity=".95"/>
  ${mapHouse()}
  ${svgImg(DIB.candy, 123.4, 685.4, 34.7, 45.6)}
  ${svgImg(DIB.velociraptor, 306, 692, 91.8, 64.8)}
  ${svgImg(DIB.grogu, 424.5, 365.5, 41, 40.3)}
  ${mapSnowman(440, 740)}
  ${stationSVG}
  <g id="mapDog" pointer-events="none"><g class="dog-flip">${svgImg(DIB.snoopy, -30, -74, 60, 68)}</g></g>`, 'ink');
}

/* ---------- Iconos del memorama (9 pares) ---------- */
const MEMORY_ICONS = [
  { id: 'tree',   name: TXT.memory.cartas.tree,   art: () => tree() },
  { id: 'cake',   name: TXT.memory.cartas.cake,   art: () => cakeSVG('round', 'chocolate', 'berries', { vb: '14 54 172 112' }) },
  { id: 'ginger', name: TXT.memory.cartas.ginger, art: () => ginger() },
  { id: 'grinch', name: TXT.memory.cartas.grinch, art: () => grinch() },
  { id: 'snoopy', name: TXT.memory.cartas.snoopy, art: () => snoopyHead({ hat: false }) },
  { id: 'wood',   name: TXT.memory.cartas.wood,   art: () => woodstock() },
  { id: 'candy',  name: TXT.memory.cartas.candy,  art: () => candyHead() },
  { id: 'taxi',   name: TXT.memory.cartas.taxi,   art: () => taxi() },
  { id: 'coffee', name: TXT.memory.cartas.coffee, art: () => mug() }
];

/* ---------- Escena de la portada y postal final ---------- */
function postcardSceneSVG() {
  const b = [[0, 36, 70], [32, 30, 100], [60, 40, 80], [98, 28, 110], [304, 34, 96], [336, 40, 118], [372, 30, 84], [398, 40, 100]];
  let sk = '';
  b.forEach(([x, w, h], i) => {
    sk += `<rect x="${x}" y="${190 - h}" width="${w}" height="${h}" fill="${i % 2 ? '#34567A' : '#3E6389'}" ${O}/>`;
    for (let yy = 190 - h + 8; yy < 182; yy += 13) for (let xx = x + 6; xx < x + w - 5; xx += 10)
      if (((xx * 5 + yy) % 4) < 2) sk += `<rect x="${xx}" y="${yy}" width="4" height="6" fill="#FFE9A8"/>`;
  });
  const cx = 200;
  const emp = `
    <circle cx="${cx}" cy="60" r="40" fill="${C.red}" opacity=".18"/><circle cx="${cx}" cy="100" r="46" fill="${C.green}" opacity=".18"/>
    <rect x="${cx - 40}" y="140" width="80" height="50" fill="#5C7691" ${O}/>
    <rect x="${cx - 30}" y="112" width="60" height="30" fill="${C.green}" ${O}/>
    <rect x="${cx - 21}" y="88" width="42" height="26" fill="${C.red}" ${O}/>
    <rect x="${cx - 14}" y="68" width="28" height="22" fill="${C.green}" ${O}/>
    <rect x="${cx - 8}" y="52" width="16" height="18" fill="${C.red}" ${O}/>
    <path d="M${cx - 5} 52 L${cx} 30 L${cx + 5} 52Z" fill="${C.green}" ${O}/><path d="M${cx} 30 V10" ${O}/>
    <circle cx="${cx}" cy="10" r="3" fill="${C.mustard}" ${T}/>`;
  const stars = [[30, 20], [90, 14], [150, 34], [270, 18], [330, 30], [380, 12], [250, 46], [60, 46]]
    .map(([x, y]) => `<path d="${starPath(x, y, 4, 1.6)}" fill="#fff"/>`).join('');
  return svg('0 0 420 220', `
    <rect width="420" height="220" fill="#2F4F73"/>${stars}
    ${svgImg(DIB.estrellaMuerte, 324, 10, 45.6, 45.6)}
    ${sk}${emp}
    ${svgImg(DIB.spidermanColgado, 18, 0, 50.6, 81)}
    <rect y="188" width="420" height="32" fill="#F7FAFB" ${O}/>
    <path d="M0 192 q30 -10 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" fill="#fff" ${T}/>
    <g transform="translate(52 204) scale(.46)">${pine(0, 0, 1.2)}</g>
    <g transform="translate(308 202)">${pine(0, 0, .65)}</g>
    ${svgImg(DIB.grogu, 12.5, 165.5, 41, 40.3)}
    ${svgImg(DIB.candy, 63.5, 165.5, 37.7, 49.6)}
    <g transform="translate(414 150) scale(-1 1)">${svgImg(DIB.velociraptor, 0, 0, 88.4, 62.4)}</g>
    ${svgImg(DIB.snoopy, 106, 146, 114, 130.7)}
    ${svgImg(DIB.emilio, 242, 146, 68.8, 74)}
    <g fill="${C.red}">
      <path d="M226 118 c-4 -6 -12 -2 -8 5 c3 4 8 7 8 7 s5 -3 8 -7 c4 -7 -4 -11 -8 -5Z" stroke="${C.ink}" stroke-width="2"/>
    </g>`, 'ink');
}

/* =========================================================
   NAVEGACIÓN ENTRE PANTALLAS
   ========================================================= */
const LEVEL_SCREEN = { 1: 'bakery', 2: 'memory', 3: 'quiz' };
const App = {
  current: null,
  screens: {},
  go(name) {
    $$('.screen').forEach(s => { s.hidden = s.dataset.screen !== name; });
    this.current = name;
    window.scrollTo(0, 0);
    const sc = this.screens[name];
    if (sc && sc.enter) sc.enter();
  }
};

const guideHTML = (id, headOpts) =>
  `<div class="guide-dog">${snoopyHead(headOpts)}</div><div class="bubble" id="${id}"></div>`;
const topbarHTML = (title, n) =>
  `<div class="topbar"><button class="btn btn-small btn-light" type="button" data-back>🗺️ Mapa</button>
   <h2>${title}</h2><div class="scene-icon">${sceneSVG(n)}</div></div>`;

/* =========================================================
   ANIMACIÓN DE SPIDER-MAN BALANCEÁNDOSE CON EL PASTEL
   ========================================================= */
const SpideySwing = {
  fly(order) {
    const el = $('#spideySwing');
    if (!el) return Promise.resolve();
    const { inner } = cakeInner(order.shape, order.frosting, order.deco, {
      tiers: order.tiers, detail: order.detail, baked: true, plate: false
    });
    el.innerHTML = `<div class="spidey-swing-actor">${spiderSwingCakeSVG(inner)}</div>`;
    el.hidden = false;
    el.classList.remove('fly');
    void el.offsetWidth;
    el.classList.add('fly');
    const dur = reducedMotion ? 900 : 2150;
    return sleep(dur).then(() => {
      el.classList.remove('fly');
      el.hidden = true;
      el.innerHTML = '';
    });
  }
};

/* =========================================================
   INTRO
   ========================================================= */
App.screens.intro = {
  init() {
    const t = TXT.intro;
    const vars = { herName: CONFIG.herName, fromName: CONFIG.fromName };
    $('#screen-intro').innerHTML = `
      <div class="panel intro-card">
        <h1>${t.tituloHTML}</h1>
        <p class="dedic">${fmt(t.dedicatoria, vars)}</p>
        <p class="sub">${t.subtitulo}</p>
        <div class="intro-scene panel cream" style="padding:0;overflow:hidden">${postcardSceneSVG()}</div>
        <div class="bubble" id="introSay"></div>
        <button id="introStart" class="btn btn-red btn-big pulse" type="button"></button>
        <div style="margin-top:14px"><button id="introReset" class="btn btn-small btn-light" type="button" hidden>${t.botonReiniciar}</button></div>
        <p class="from">${fmt(t.firma, vars)}</p>
      </div>`;
    $('#introStart').addEventListener('click', () => {
      Sound.start();
      Sound.correct();
      App.go('map');
    });
    $('#introReset').addEventListener('click', () => {
      Progress.reset();
      App.screens.map.resetDog();
      this.enter();
    });
  },
  enter() {
    const t = TXT.intro;
    const vars = { herName: CONFIG.herName, fromName: CONFIG.fromName };
    const started = Progress.value > 0;
    say('#introSay', fmt(started ? t.saludoRegreso : t.saludoNuevo, vars));
    $('#introStart').textContent = started ? t.botonContinuar : t.botonEmpezar;
    $('#introReset').hidden = !started;
  }
};

/* =========================================================
   MAPA
   ========================================================= */
App.screens.map = {
  dogAt: 0, lens: null, total: 0, busy: false,
  init() {
    const t = TXT.map;
    $('.title-sm', $('#screen-map')).textContent = t.titulo;
    $('#btnPrize').textContent = t.botonRegalo;
    $('#mapPanel').innerHTML = mapSVG();
    $('#mapGuide').innerHTML = guideHTML('mapSay');
    this.path = $('#mapPath');
    this.dog = $('#mapDog');
    this.flip = $('.dog-flip', this.dog);
    this.dogAt = Progress.value;
    $$('.station', $('#mapPanel')).forEach(g => {
      const n = +g.dataset.n;
      g.addEventListener('click', () => this.tap(n));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.tap(n); } });
    });
    $('#stationList').innerHTML = MAP_STATIONS.map(s => `
      <li><button class="station-btn" type="button" data-n="${s.n}">
        <span class="num">${s.n}</span><span class="thumb">${sceneSVG(s.n)}</span>
        <span><b>${s.name}</b><small>${s.place}</small></span></button></li>`).join('');
    $$('.station-btn').forEach(b => b.addEventListener('click', () => this.tap(+b.dataset.n)));
    $('#btnPrize').addEventListener('click', () => { Sound.correct(); App.go('final'); });
  },
  ensureLens() {
    if (this.lens) return;
    this.total = this.path.getTotalLength();
    const anchors = [MAP_HOME, ...MAP_STATIONS.map(s => ({ x: s.ax, y: s.ay }))];
    this.lens = anchors.map(a => {
      let best = 0, bd = Infinity;
      for (let l = 0; l <= this.total; l += 1) {
        const p = this.path.getPointAtLength(l);
        const d = (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
        if (d < bd) { bd = d; best = l; }
      }
      return best;
    });
  },
  placeDog(len, hop = 0) {
    const p = this.path.getPointAtLength(len);
    this.dog.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y - hop).toFixed(1)})`);
  },
  resetDog() { this.dogAt = 0; },
  moveDog(to) {
    this.ensureLens();
    const from = this.dogAt;
    if (from === to) return Promise.resolve();
    const a = this.lens[from], b = this.lens[to];
    if (reducedMotion) { this.placeDog(b); this.dogAt = to; return Promise.resolve(); }
    const dur = Math.max(700, Math.abs(b - a) * 5);
    return new Promise(resolve => {
      const t0 = performance.now();
      const step = now => {
        const t = Math.min(1, (now - t0) / dur);
        const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const len = a + (b - a) * e;
        const p1 = this.path.getPointAtLength(len);
        const p2 = this.path.getPointAtLength(Math.min(this.total, Math.max(0, len + (b > a ? 3 : -3))));
        this.flip.setAttribute('transform', p2.x < p1.x - 0.2 ? 'scale(-1 1)' : (p2.x > p1.x + 0.2 ? '' : this.flip.getAttribute('transform') || ''));
        this.placeDog(len, Math.abs(Math.sin(t * dur / 130)) * 7);
        if (t < 1) requestAnimationFrame(step);
        else { this.dogAt = to; this.placeDog(b); this.flip.setAttribute('transform', ''); resolve(); }
      };
      requestAnimationFrame(step);
    });
  },
  refresh() {
    const done = Progress.value;
    $$('.station', $('#mapPanel')).forEach(g => {
      const n = +g.dataset.n;
      g.classList.toggle('locked', n > done + 1);
      g.classList.toggle('done', n <= done);
      g.classList.toggle('next', n === done + 1);
    });
    $$('.station-btn').forEach(b => {
      const n = +b.dataset.n;
      b.classList.toggle('locked', n > done + 1);
      b.classList.toggle('done', n <= done);
      $('.num', b).textContent = n <= done ? '✓' : (n > done + 1 ? '🔒' : n);
    });
    $('#btnPrize').hidden = done < 3;
    const msgs = TXT.map.mensajesPorAvance;
    say('#mapSay', msgs[Math.min(done, msgs.length - 1)]);
  },
  async enter() {
    this.busy = false;
    this.ensureLens();
    this.refresh();
    this.flip.setAttribute('transform', '');
    this.placeDog(this.lens[this.dogAt]);
    const target = Math.min(3, Progress.value + 1);
    if (this.dogAt !== target) {
      this.busy = true;
      await sleep(500);
      await this.moveDog(target);
      this.busy = false;
    }
  },
  async tap(n) {
    if (this.busy) return;
    const done = Progress.value;
    if (n > done + 1) {
      Sound.wrong();
      say('#mapSay', n === done + 2 ? TXT.map.estacionBloqueadaAnterior : TXT.map.estacionBloqueadaLejana, 'warn');
      const g = $(`.station[data-n="${n}"]`, $('#mapPanel'));
      g.classList.remove('shake'); void g.getBoundingClientRect(); g.classList.add('shake');
      return;
    }
    this.busy = true;
    Sound.pick();
    say('#mapSay', TXT.map.caminando);
    await this.moveDog(n);
    this.busy = false;
    App.go(LEVEL_SCREEN[n]);
  }
};

/* =========================================================
   NIVEL 1 · PASTELERÍA (banda transportadora estilo Comfy Cakes)
   ========================================================= */
const BK_STEPS = [
  { key: 'shape', label: TXT.bakery.estaciones.shape.label, title: TXT.bakery.estaciones.shape.title, list: [
    { id: 'round', name: TXT.bakery.opciones.shape.round },
    { id: 'square', name: TXT.bakery.opciones.shape.square },
    { id: 'star', name: TXT.bakery.opciones.shape.star }], icon: shapeIcon },
  { key: 'tiers', label: TXT.bakery.estaciones.tiers.label, title: TXT.bakery.estaciones.tiers.title, list: [
    { id: 1, name: TXT.bakery.opciones.tiers[1] },
    { id: 2, name: TXT.bakery.opciones.tiers[2] },
    { id: 3, name: TXT.bakery.opciones.tiers[3] }], icon: tiersIcon },
  { key: 'baked', label: TXT.bakery.estaciones.baked.label, title: TXT.bakery.estaciones.baked.title, bake: true },
  { key: 'frosting', label: TXT.bakery.estaciones.frosting.label, title: TXT.bakery.estaciones.frosting.title, list: [
    { id: 'vanilla', name: TXT.bakery.opciones.frosting.vanilla },
    { id: 'chocolate', name: TXT.bakery.opciones.frosting.chocolate },
    { id: 'strawberry', name: TXT.bakery.opciones.frosting.strawberry }], icon: frostingIcon },
  { key: 'deco', label: TXT.bakery.estaciones.deco.label, title: TXT.bakery.estaciones.deco.title, list: [
    { id: 'berries', name: TXT.bakery.opciones.deco.berries },
    { id: 'sprinkles', name: TXT.bakery.opciones.deco.sprinkles },
    { id: 'ginger', name: TXT.bakery.opciones.deco.ginger },
    { id: 'star', name: TXT.bakery.opciones.deco.star }], icon: decoIcon },
  { key: 'detail', label: TXT.bakery.estaciones.detail.label, title: TXT.bakery.estaciones.detail.title, list: [
    { id: 'lights', name: TXT.bakery.opciones.detail.lights },
    { id: 'ribbon', name: TXT.bakery.opciones.detail.ribbon },
    { id: 'snow', name: TXT.bakery.opciones.detail.snow }], icon: detailIcon }
];
const BK_END = BK_STEPS.length;            // posición 6 = caja de entrega
const BK_SLOTS = BK_STEPS.length + 1;
const bkName = (key, id) => BK_STEPS.find(s => s.key === key).list.find(o => String(o.id) === String(id)).name;
const bkLeft = i => ((i + 0.5) / BK_SLOTS * 100) + '%';

function randomCakeOrders(count = 3) {
  const pool = k => BK_STEPS.find(s => s.key === k).list.map(o => o.id);
  const shapes = pool('shape'), tiers = pool('tiers'), frostings = pool('frosting'), decos = pool('deco'), details = pool('detail');
  const seen = new Set();
  const orders = [];
  while (orders.length < count) {
    const o = {
      shape: pick(shapes),
      tiers: pick(tiers),
      frosting: pick(frostings),
      deco: pick(decos),
      detail: pick(details)
    };
    const sig = `${o.shape}|${o.tiers}|${o.frosting}|${o.deco}|${o.detail}`;
    if (!seen.has(sig)) { seen.add(sig); orders.push(o); }
  }
  return orders;
}

App.screens.bakery = {
  order: null, picks: {}, step: 0, done: 0, orders: [], locked: false,
  init() {
    const t = TXT.bakery;
    $('#screen-bakery').innerHTML = `<div class="level-wrap">
      ${topbarHTML(t.titulo, 1)}
      <div class="guide">${guideHTML('bkSay')}</div>
      <div class="bakery-grid">
        <div class="panel order-card">
          <span class="tag">${t.etiquetaPedido}<span id="bkNum">1</span></span>
          <div class="order-cake" id="bkOrder"></div>
          <ul id="bkList"></ul>
          <div class="stars" id="bkStars"><span>${bkStarSVG()}</span><span>${bkStarSVG()}</span><span>${bkStarSVG()}</span></div>
          <div class="cameo raptor" aria-hidden="true">${raptor()}</div>
        </div>
        <div class="panel build-card">
          <div class="belt-zone">
            <div class="belt-lights"></div>
            <div class="slots" id="bkSlots"></div>
            <div class="belt-stage">
              <div class="cameo spidey" aria-hidden="true">${spiderHang()}</div>
              <div class="rider" id="bkPreview"></div>
              <div class="belt" id="bkBelt"></div>
            </div>
          </div>
          <div class="step-title" id="bkStepTitle"></div>
          <div class="options" id="bkOpts"></div>
          <div class="build-actions">
            <button class="btn btn-light btn-small" id="bkReset" type="button"><span class="btn-ico">${bkSlotIcon('reset')}</span>${t.botonReiniciar}</button>
            <button class="btn btn-green btn-big" id="bkDeliver" type="button" disabled><span class="btn-ico">${bkSlotIcon('deliver')}</span>${t.botonEntregar}</button>
          </div>
        </div>
      </div></div>`;
    $('#bkSlots').addEventListener('click', e => {
      const slot = e.target.closest('.slot'); if (!slot || this.locked) return;
      const i = +slot.dataset.i;
      if (i > this.reach()) return;
      this.goTo(i);
    });
    $('#bkOpts').addEventListener('click', e => {
      if (this.locked) return;
      const o = e.target.closest('.opt');
      if (o) return this.choose(o.dataset.key, o.dataset.id);
      if (e.target.closest('#bkBake')) return this.bake();
    });
    $('#bkReset').addEventListener('click', () => {
      if (this.locked) return;
      this.picks = {}; this.goTo(0);
      say('#bkSay', TXT.bakery.mensajeReinicio);
    });
    $('#bkDeliver').addEventListener('click', () => this.deliver());
  },
  enter() {
    this.done = 0; this.locked = false;
    this.orders = randomCakeOrders(3);
    this.nextOrder();
    say('#bkSay', TXT.bakery.saludo);
  },
  nextOrder() {
    this.order = this.orders[this.done];
    this.picks = {}; this.locked = false;
    $('#bkNum').textContent = this.done + 1;
    $('#bkOrder').innerHTML = cakeSVG(this.order.shape, this.order.frosting, this.order.deco, { tiers: this.order.tiers, detail: this.order.detail });
    const o = this.order;
    const item = (k, label, val) => `<li><span class="li-ico">${bkSlotIcon(k)}</span><b>${label}:</b> ${val}</li>`;
    $('#bkList').innerHTML =
      item('shape', TXT.bakery.estaciones.shape.label, bkName('shape', o.shape)) +
      item('tiers', TXT.bakery.estaciones.tiers.label, bkName('tiers', o.tiers)) +
      item('frosting', TXT.bakery.estaciones.frosting.label, bkName('frosting', o.frosting)) +
      item('deco', 'Decoración', bkName('deco', o.deco)) +
      item('detail', TXT.bakery.estaciones.detail.label, bkName('detail', o.detail));
    $$('#bkStars span').forEach((s, i) => s.classList.toggle('on', i < this.done));
    // el pastel entra rodando por la banda
    this.step = 0;
    const r = $('#bkPreview');
    r.style.transition = 'none'; r.style.left = '-14%';
    this.renderBuild();
    void r.offsetWidth;
    r.style.transition = '';
    this.moveCake(0);
  },
  reach() {
    const i = BK_STEPS.findIndex(s => !this.picks[s.key]);
    return i === -1 ? BK_END : i;
  },
  moveCake(i) {
    const r = $('#bkPreview'), belt = $('#bkBelt');
    r.style.left = bkLeft(i);
    belt.classList.add('moving');
    Sound.tick();
    clearTimeout(this.beltTimer);
    this.beltTimer = setTimeout(() => belt.classList.remove('moving'), 900);
  },
  goTo(i) {
    this.step = i;
    this.moveCake(i);
    this.renderBuild();
  },
  cakeOpts() {
    return { tiers: this.picks.tiers || 1, detail: this.picks.detail || null, baked: !!this.picks.baked };
  },
  renderBuild(bump) {
    const p = this.picks;
    const t = TXT.bakery;
    const pv = $('#bkPreview');
    pv.innerHTML = cakeSVG(p.shape || null, p.frosting || null, p.deco || null, this.cakeOpts());
    if (bump) { pv.classList.remove('bump'); void pv.offsetWidth; pv.classList.add('bump'); }
    const reach = this.reach();
    $('#bkSlots').innerHTML = BK_STEPS.map((s, i) =>
      `<button type="button" class="slot ${i === this.step ? 'active' : ''} ${p[s.key] ? 'ok' : ''} ${i > reach ? 'off' : ''}" data-i="${i}">
         <span class="s-ico">${bkSlotIcon(s.key)}</span><small>${s.label}</small></button>`).join('') +
      `<button type="button" class="slot ${this.step === BK_END ? 'active' : ''} ${reach < BK_END ? 'off' : ''}" data-i="${BK_END}">
         <span class="s-ico">${bkSlotIcon('deliver')}</span><small>${t.estaciones.deliver.label}</small></button>`;
    const box = $('#bkOpts'), ttl = $('#bkStepTitle');
    if (this.step === BK_END) {
      ttl.textContent = t.estacionFinalTitulo;
      box.className = 'options end';
      box.innerHTML = `<p>${t.estacionFinalTexto}</p>`;
    } else {
      const st = BK_STEPS[this.step];
      ttl.textContent = `Estación ${this.step + 1} de ${BK_END}: ${st.title}`;
      if (st.bake) {
        box.className = 'options oven-wrap';
        box.innerHTML = p.baked
          ? `<p>${t.yaHorneadoTexto}</p>`
          : `<div class="oven" id="bkOven"><div class="oven-door"><div class="oven-glass"></div></div></div>
             <button type="button" class="btn btn-red btn-big" id="bkBake"><span class="btn-ico">${bkSlotIcon('baked')}</span>${t.botonHornear}</button>`;
      } else {
        box.className = 'options' + (st.list.length === 4 ? ' four' : '');
        box.innerHTML = st.list.map(o =>
          `<button type="button" class="opt ${String(p[st.key]) === String(o.id) ? 'selected' : ''}" data-key="${st.key}" data-id="${o.id}">
             <div class="opt-art">${st.icon(o.id)}</div><span>${o.name}</span></button>`).join('');
      }
    }
    const ready = this.reach() === BK_END;
    const d = $('#bkDeliver');
    d.disabled = !ready || this.locked;
    d.classList.toggle('pulse', ready && !this.locked);
  },
  advance() {
    this.step = this.reach();
    this.moveCake(this.step);
    this.renderBuild(true);
    if (this.step === BK_END) say('#bkSay', TXT.bakery.listoParaEntregar);
  },
  choose(key, id) {
    this.picks[key] = key === 'tiers' ? +id : id;
    Sound.pick();
    this.advance();
  },
  async bake() {
    if (this.locked) return;
    this.locked = true;
    const oven = $('#bkOven'), pv = $('#bkPreview');
    if (oven) oven.classList.add('hot');
    pv.classList.add('baking');
    say('#bkSay', TXT.bakery.horneando);
    [0, 0.35, 0.7, 1.05].forEach(d => setTimeout(() => Sound.tick(), d * 1000));
    await sleep(1600);
    pv.classList.remove('baking');
    this.picks.baked = true;
    Sound.correct(); Buddy.cheer();
    this.locked = false;
    say('#bkSay', TXT.bakery.horneadoListo, 'good');
    this.advance();
  },
  async deliver() {
    if (this.locked) return;
    const t = TXT.bakery;
    const keys = ['shape', 'tiers', 'frosting', 'deco', 'detail'];
    const wrongKey = keys.find(k => this.picks[k] !== this.order[k]);
    if (wrongKey) {
      const o = this.order;
      const val = wrongKey === 'tiers' ? bkName(wrongKey, o[wrongKey]) : bkName(wrongKey, o[wrongKey]).toLowerCase();
      const tip = fmt(t.errores[wrongKey], { valor: val });
      Sound.wrong();
      say('#bkSay', '¡Casi! ' + tip + ' ¡Inténtalo otra vez, tú puedes!', 'warn');
      Pop.show({ kind: 'warn', title: t.popupErrorTitulo, text: tip, auto: 2800 });
      delete this.picks[wrongKey];
      this.step = BK_STEPS.findIndex(s => s.key === wrongKey);
      this.moveCake(this.step);
      this.renderBuild();
      const pv = $('#bkPreview'); pv.classList.remove('wobble'); void pv.offsetWidth; pv.classList.add('wobble');
      return;
    }
    // ¡Correcto!
    this.locked = true;
    const finishedOrder = { ...this.order };
    this.done++;
    Sound.correct(); Buddy.cheer();
    Confetti.burst(this.done === 3 ? 160 : 70);
    $$('#bkStars span').forEach((s, i) => s.classList.toggle('on', i < this.done));
    say('#bkSay', t.festejos[this.done - 1] || t.festejos[0], 'good');
    $('#bkDeliver').disabled = true;
    $('#bkDeliver').classList.remove('pulse');
    // el pastel sale rodando hacia la caja y Spider-Man cuerpo completo se balancea llevándoselo
    $('#bkPreview').style.left = '118%';
    $('#bkBelt').classList.add('moving');
    await sleep(450);
    await SpideySwing.fly(finishedOrder);
    $('#bkBelt').classList.remove('moving');
    if (this.done < 3) {
      this.nextOrder();
      say('#bkSay', fmt(t.siguientePedido, { n: this.done + 1 }));
    } else {
      Sound.levelUp();
      Progress.set(1);
      await Modal.show({
        title: t.modalTitulo,
        text: t.modalTexto,
        button: t.modalBoton,
        art: cakeSVG(finishedOrder.shape, finishedOrder.frosting, finishedOrder.deco, { tiers: finishedOrder.tiers, detail: finishedOrder.detail })
      });
      App.go('map');
    }
  }
};

/* =========================================================
   NIVEL 2 · MEMORAMA
   ========================================================= */
App.screens.memory = {
  first: null, lock: false, pairs: 0,
  init() {
    const t = TXT.memory;
    $('#screen-memory').innerHTML = `<div class="level-wrap">
      ${topbarHTML(t.titulo, 2)}
      <div class="guide">${guideHTML('memSay')}</div>
      <div class="memory-top"><span class="badge-pill">${t.etiquetaParejas} <b id="memCount">0</b> / ${MEMORY_ICONS.length}</span><span class="badge-pill">${t.etiquetaSinPrisa}</span></div>
      <div class="memory-grid" id="memGrid"></div></div>`;
    $('#memGrid').addEventListener('click', e => {
      const c = e.target.closest('.mcard'); if (c) this.flip(c);
    });
  },
  enter() {
    this.first = null; this.lock = false; this.pairs = 0;
    $('#memCount').textContent = '0';
    const deck = shuffle([...MEMORY_ICONS, ...MEMORY_ICONS]);
    $('#memGrid').innerHTML = deck.map((ic, i) => `
      <button type="button" class="mcard" data-id="${ic.id}" aria-label="Carta ${i + 1}">
        <div class="mcard-inner">
          <div class="face back"><span>❄</span></div>
          <div class="face front">${ic.art()}<small>${ic.name}</small></div>
        </div></button>`).join('');
    say('#memSay', TXT.memory.saludo);
  },
  flip(card) {
    if (this.lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
    card.classList.add('flipped');
    Sound.flip();
    if (!this.first) { this.first = card; return; }
    const a = this.first, b = card;
    this.first = null; this.lock = true;
    if (a.dataset.id === b.dataset.id) {
      setTimeout(() => {
        a.classList.add('matched'); b.classList.add('matched');
        this.pairs++;
        $('#memCount').textContent = this.pairs;
        const name = MEMORY_ICONS.find(i => i.id === a.dataset.id).name;
        Sound.match(); Buddy.cheer();
        if (this.pairs < MEMORY_ICONS.length) {
          say('#memSay', fmt(pick(TXT.memory.aciertos), { nombre: name }), 'good');
          this.lock = false;
        } else this.win();
      }, 450);
    } else {
      say('#memSay', pick(TXT.memory.fallos), 'warn');
      setTimeout(() => {
        a.classList.remove('flipped'); b.classList.remove('flipped');
        Sound.tick();
        this.lock = false;
      }, 1100);
    }
  },
  async win() {
    const t = TXT.memory;
    say('#memSay', t.victoria, 'good');
    Sound.levelUp();
    Confetti.burst(170);
    await sleep(1400);
    Progress.set(2);
    await Modal.show({
      title: t.modalTitulo,
      text: t.modalTexto,
      button: t.modalBoton,
      art: grinch()
    });
    App.go('map');
  }
};

/* =========================================================
   NIVEL 3 · QUIZ EN CENTRAL PERK (con bar evolutivo)
   ========================================================= */
const QUESTIONS = TXT.quiz.preguntas;
const KB_ROWS = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'];

App.screens.quiz = {
  idx: 0, solved: 0, state: null,
  init() {
    $('#screen-quiz').innerHTML = `<div class="level-wrap">
      ${topbarHTML(TXT.quiz.titulo, 3)}
      <div class="panel perk-banner ink" id="perkBanner">${perkBannerSVG()}</div>
      <div class="guide">${guideHTML('qSay')}</div>
      <div class="panel quiz-card" id="qCard"></div></div>`;
    $('#qCard').addEventListener('click', e => {
      const opt = e.target.closest('.q-opt');
      if (opt && !opt.disabled) return this.onOption(opt);
      const key = e.target.closest('.key');
      if (key && !key.disabled) return this.guess(key.dataset.k);
      if (e.target.closest('#qNext')) return this.next();
      if (e.target.closest('#qPrize')) return this.prize();
    });
    document.addEventListener('keydown', e => {
      if (App.current !== 'quiz' || !this.state || this.state.type !== 'hangman' || this.state.done) return;
      if (!$('#pop').hidden && $('#pop').classList.contains('blocking')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (/^[A-ZÑ]$/.test(k)) this.guess(k);
    });
  },
  enter() {
    this.idx = 0;
    this.solved = 0;
    this.updateBar(0);
    this.render();
    say('#qSay', TXT.quiz.saludo);
  },
  updateBar(stage) {
    const banner = $('#perkBanner');
    if (!banner) return;
    $$('.bar-add', banner).forEach(g => {
      const st = +g.dataset.stage;
      const shouldShow = st <= stage;
      const wasShown = g.classList.contains('show');
      g.classList.toggle('show', shouldShow);
      if (shouldShow && !wasShown) {
        g.classList.remove('fresh');
        void g.getBoundingClientRect();
        g.classList.add('fresh');
      }
    });
    if (stage > 0) {
      banner.classList.remove('glow');
      void banner.offsetWidth;
      banner.classList.add('glow');
    }
  },
  progressHTML() {
    return `<div class="quiz-progress">${QUESTIONS.map((_, i) =>
      `<i class="${i < this.idx ? 'done' : (i === this.idx ? 'now' : '')}"></i>`).join('')}</div>`;
  },
  headHTML(q) {
    return `${this.progressHTML()}
      ${q.tag ? `<span class="q-tag">${q.tag}</span><br>` : ''}
      <span class="q-count">Pregunta ${this.idx + 1} de ${QUESTIONS.length}</span>
      <div class="q-text">${q.q}</div>`;
  },
  render() {
    const q = QUESTIONS[this.idx];
    const card = $('#qCard');
    this.state = { type: q.type, done: false };
    if (q.type === 'mc' || q.type === 'final') {
      this.state.chosen = new Set();
      card.innerHTML = `${this.headHTML(q)}
        <div class="q-options ${q.options.some(o => o.length > 34) ? '' : 'two'}">${q.options.map((o, i) =>
          `<button type="button" class="q-opt" data-i="${i}"><span class="letter">${'ABCD'[i]}</span><span>${o}</span></button>`).join('')}</div>
        <div id="qExtra"></div>`;
    } else {
      const words = q.word.split(' ');
      this.state.guessed = new Set(); this.state.misses = 0;
      card.innerHTML = `${this.headHTML(q)}
        <div class="hint" id="hint">${q.hint}</div>
        <div class="word" id="hmWord">${words.map(w => `<div class="hw">${[...w].map(ch => `<span class="hl" data-ch="${ch}"></span>`).join('')}</div>`).join('')}</div>
        <div class="keyboard">${KB_ROWS.map(r => `<div class="krow">${[...r].map(k => `<button type="button" class="key" data-k="${k}">${k}</button>`).join('')}</div>`).join('')}</div>
        <p class="kb-note">${TXT.quiz.notaAhorcado}</p>
        <div id="qExtra"></div>`;
    }
  },
  async onOption(btn) {
    const q = QUESTIONS[this.idx];
    const t = TXT.quiz;
    const i = +btn.dataset.i;
    if (q.type === 'final') return this.finalPick(btn, i);
    if (i === q.answer) {
      this.state.done = true;
      btn.classList.add('good');
      $$('.q-opt', $('#qCard')).forEach(b => { b.disabled = true; });
      Sound.correct(); Buddy.cheer();
      this.solved = Math.max(this.solved, this.idx + 1);
      this.updateBar(this.solved);
      await sleep(420);
      await Pop.show({ kind: 'good', title: t.popupCorrectoTitulo, text: q.ok || pick(t.aciertos), button: t.botonSiguiente });
      this.next();
    } else {
      btn.classList.add('bad'); btn.disabled = true;
      Sound.wrong();
      Pop.show({ kind: 'warn', title: t.popupFalloTitulo, text: pick(t.fallos), auto: 2400 });
    }
  },
  async finalPick(btn, i) {
    const t = TXT.quiz;
    const st = this.state;
    if (st.chosen.has(i) || st.done) return;
    st.chosen.add(i);
    const opts = $$('.q-opt', $('#qCard'));
    if (st.chosen.size < opts.length) {
      btn.classList.add('bad'); btn.disabled = true;
      Sound.wrong();
      Pop.show({ kind: 'warn', title: t.popupTrampaTitulo, text: pick(t.trampasFinal), auto: 1900 });
      return;
    }
    // ¡La cuarta! Todas eran correctas
    st.done = true;
    opts.forEach(b => { b.classList.remove('bad'); b.classList.add('good'); b.disabled = true; });
    this.solved = QUESTIONS.length;
    this.updateBar(this.solved);
    Sound.levelUp(); Buddy.cheer();
    Confetti.burst(200); Confetti.rain(3.5);
    say('#qSay', t.mensajeTrampaFinal, 'good');
    $('#qExtra').innerHTML = `
      <div class="reveal-banner">${t.mensajeSorpresaFinal}</div>
      <div class="q-next"><button type="button" class="btn btn-red btn-big pulse" id="qPrize">${t.botonPremio}</button></div>`;
    await sleep(450);
    await Pop.show({ kind: 'party', title: t.popupSorpresaTitulo, text: t.mensajeSorpresaFinal, button: t.botonPremio });
    this.prize();
  },
  async guess(k) {
    const q = QUESTIONS[this.idx], st = this.state, t = TXT.quiz;
    if (!st || st.done || st.guessed.has(k)) return;
    st.guessed.add(k);
    const key = $(`.key[data-k="${k}"]`, $('#qCard'));
    if (q.word.includes(k)) {
      if (key) { key.classList.add('hit'); key.disabled = true; }
      $$('.hl', $('#qCard')).forEach(h => { if (h.dataset.ch === k) { h.textContent = k; h.classList.add('show'); } });
      Sound.correct();
      const all = [...q.word.replace(/ /g, '')].every(ch => st.guessed.has(ch));
      if (all) {
        st.done = true;
        $$('.key', $('#qCard')).forEach(b => { b.disabled = true; });
        Buddy.cheer();
        this.solved = Math.max(this.solved, this.idx + 1);
        this.updateBar(this.solved);
        await sleep(420);
        await Pop.show({ kind: 'good', title: t.popupAhorcadoTitulo, text: q.ok, button: t.botonSiguiente });
        this.next();
      } else say('#qSay', pick(t.ahorcadoAcierto), 'good');
    } else {
      if (key) { key.classList.add('miss'); key.disabled = true; }
      st.misses++;
      Sound.wrong();
      Pop.show({ kind: 'warn', title: t.popupLetraFalloTitulo, text: pick(t.ahorcadoFallo), auto: 1200 });
      if (st.misses === 4) {
        const h = $('#hint');
        h.innerHTML = `${q.hint}<br>${q.hint2}`;
        h.classList.add('bpop');
      }
    }
  },
  showNext() {
    $('#qExtra').innerHTML = `<div class="q-next"><button type="button" class="btn btn-green btn-big pulse" id="qNext">${TXT.quiz.botonSiguiente}</button></div>`;
  },
  next() {
    this.idx++;
    this.render();
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    say('#qSay', this.idx === QUESTIONS.length - 1
      ? TXT.quiz.ultimaPregunta
      : fmt(TXT.quiz.siguientePregunta, { n: this.idx + 1 }));
  },
  prize() {
    Progress.set(3);
    App.go('final');
  }
};

/* =========================================================
   PANTALLA FINAL
   ========================================================= */
App.screens.final = {
  photoStarted: false,
  init() {
    const t = TXT.final;
    $('#screen-final').innerHTML = `
      <div class="panel postcard">
        <span class="stamp">${t.sello}</span>
        <div class="postcard-scene">${postcardSceneSVG()}</div>
        <div class="polaroid">
          <div class="photo">
            <div class="ph" id="photoPh">${photoPlaceholderSVG()}</div>
            <img id="photoImg" alt="Nosotros" hidden>
          </div>
          <div class="caption">${t.piePolaroid}</div>
        </div>
        <p class="final-msg"><b>${t.titulo}</b>${t.mensaje}</p>
      </div>
      <div class="final-actions">
        <button class="btn btn-light btn-small" id="finalMap" type="button">${t.botonMapa}</button>
        <button class="btn btn-light btn-small" id="finalReplay" type="button">${t.botonRepetir}</button>
      </div>`;
    $('#finalMap').addEventListener('click', () => App.go('map'));
    $('#finalReplay').addEventListener('click', () => {
      Progress.reset();
      App.screens.map.resetDog();
      App.go('intro');
    });
  },
  enter() {
    if (!this.photoStarted) {
      this.photoStarted = true;
      const img = $('#photoImg');
      img.addEventListener('load', () => { img.hidden = false; $('#photoPh').hidden = true; });
      img.addEventListener('error', () => { img.remove(); });   // se queda el placeholder bonito
      img.src = CONFIG.photo;
    }
    Sound.levelUp();
    setTimeout(() => { Confetti.burst(180); Confetti.rain(4); Buddy.cheer(); }, 350);
  }
};

/* =========================================================
   ARRANQUE
   ========================================================= */
(function boot() {
  Progress.load();
  initSnow();
  Sound.init();
  $('#buddy').innerHTML = woodstock({ hat: true });
  Object.values(App.screens).forEach(s => s.init());
  document.addEventListener('click', e => {
    if (e.target.closest('[data-back]')) App.go('map');
  });
  App.go('intro');
})();
