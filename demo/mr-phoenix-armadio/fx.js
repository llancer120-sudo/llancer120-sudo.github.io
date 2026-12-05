/* Mr. Phoenix: effetti d'apertura
   1. fenice di particelle che si disfa al tocco e quando scorri
   2. atelier al buio: col dito (o scorrendo) si accendono le luci, a macchia liquida
   3. volo nell'atelier mentre scorri (con fotogrammi Blender in img/volo/ quando ci sono) */
(() => {
'use strict';
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const FERMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const liscio = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const tel = () => innerWidth / innerHeight < 0.8;

// Fotogrammi del volo renderizzati in Blender: quando ci sono, metti qui quanti sono
// (img/volo/desk/001.webp ... e img/volo/tel/001.webp ...). Con 0 il volo usa la foto dell'atelier.
const VOLO_FOTOGRAMMI = 0;

// punti importanti nelle due inquadrature (frazioni dell'immagine)
const PUNTI = {
  desk: { lampada: [0.164, 0.33], manichino: [0.375, 0.55], petto: [0.375, 0.47] },
  tel:  { lampada: [0.27, 0.40],  manichino: [0.49, 0.55],  petto: [0.49, 0.45] }
};

function carica(src) { return new Promise(r => { const i = new Image(); i.decoding = 'async'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
const FOTO = {};
async function foto(chi) { // chi: 'luci' | 'buio'
  const k = chi + (tel() ? '-tel' : '');
  if (!FOTO[k]) FOTO[k] = carica(`img/atelier-${k}.webp`);
  return FOTO[k];
}
// immagine "a riempire" con un punto di fuoco
function riempi(iw, ih, W, H, fx, fy) {
  const s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s;
  const x = clamp(W / 2 - fx * w, W - w, 0), y = clamp(H / 2 - fy * h, H - h, 0);
  return { x, y, w, h, s };
}
function prepara(c) {
  const W = c.clientWidth, H = c.clientHeight;
  if (c.width !== Math.round(W * DPR) || c.height !== Math.round(H * DPR)) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
  const x = c.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); x.imageSmoothingQuality = 'high'; return { x, W, H };
}
function avanzamento(sez) { // 0 quando la sezione arriva in cima, 1 quando sta per uscire
  const r = sez.getBoundingClientRect(); const corsa = r.height - innerHeight;
  return corsa > 0 ? clamp(-r.top / corsa) : 0;
}
function inVista(el) { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }

/* ---------------- 1. fenice di particelle ---------------- */
const fenice = (() => {
  const c = document.getElementById('fxFenice'); if (!c) return null;
  const sez = c.parentElement;
  let P = [], gruppi = [], W = 0, H = 0, x;
  const dito = { x: -1e4, y: -1e4, t: 0 };
  const COLORI = ['rgba(201,163,92,', 'rgba(244,214,140,', 'rgba(236,160,78,', 'rgba(205,72,50,'];
  carica('img/logo.jpg').then(img => {
    if (!img) return;
    const N = 200, o = document.createElement('canvas'); o.width = o.height = N;
    const ox = o.getContext('2d', { willReadFrequently: true });
    ox.fillStyle = '#fff'; ox.fillRect(0, 0, N, N); ox.drawImage(img, 0, 0, N, N);
    const d = ox.getImageData(0, 0, N, N).data, pts = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (d[(j * N + i) * 4] < 150) pts.push([i / N, j / N]);
    for (let i = pts.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [pts[i], pts[k]] = [pts[k], pts[i]]; }
    const max = innerWidth < 700 ? 1800 : 3400;
    P = pts.slice(0, max).map(([u, v]) => {
      const r = Math.hypot(u - .5, v - .5);
      const col = r > .43 ? 0 : v < .42 ? 1 : v < .62 ? 2 : 3;
      return { u, v, col, x: Math.random() * innerWidth, y: innerHeight * (1 + Math.random() * .6), vx: 0, vy: 0, s: Math.random(), a: Math.random() * 6.283 };
    });
    gruppi = COLORI.map((_, i) => P.filter(p => p.col === i));
    if (FERMO) P.forEach(p => { p.x = p.y = NaN; });
  });
  function posiziona() {
    const S = Math.min(W * .8, H * .54), ox = (W - S) / 2, oy = H * .38 - S / 2;
    for (const p of P) { p.tx = ox + p.u * S; p.ty = oy + p.v * S; if (Number.isNaN(p.x)) { p.x = p.tx; p.y = p.ty; } }
  }
  const muovi = (cx, cy) => { const r = c.getBoundingClientRect(); dito.x = cx - r.left; dito.y = cy - r.top; dito.t = performance.now(); };
  c.addEventListener('pointermove', e => muovi(e.clientX, e.clientY));
  c.addEventListener('pointerdown', e => muovi(e.clientX, e.clientY));
  c.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) muovi(t.clientX, t.clientY); }, { passive: true });
  c.addEventListener('touchstart', e => { const t = e.touches[0]; if (t) muovi(t.clientX, t.clientY); }, { passive: true });
  c.addEventListener('pointerleave', () => { dito.x = dito.y = -1e4; });
  return function disegna(now) {
    if (!P.length || !inVista(sez)) return;
    ({ x, W, H } = prepara(c));
    if (P[0].tx === undefined || disegna.w !== W || disegna.h !== H) { posiziona(); disegna.w = W; disegna.h = H; }
    if (now - dito.t > 900) { dito.x = dito.y = -1e4; }
    const q = clamp(scrollY / (H * .85)); // quanto si è disfatta scorrendo
    const R = Math.max(60, Math.min(W, H) * .11), R2 = R * R;
    x.clearRect(0, 0, W, H);
    // bagliore dietro
    const g = x.createRadialGradient(W / 2, H * .38, 0, W / 2, H * .38, Math.min(W, H) * .45);
    g.addColorStop(0, `rgba(201,140,70,${.13 * (1 - q)})`); g.addColorStop(1, 'rgba(201,140,70,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter';
    const t = now * .001, su = q * q;
    for (let gi = 0; gi < gruppi.length; gi++) {
      x.fillStyle = COLORI[gi] + (gi === 0 ? .55 : .85) * (1 - q * .95) + ')';
      for (const p of gruppi[gi]) {
        if (!FERMO) {
          p.vx += (p.tx - p.x) * .04; p.vy += (p.ty - p.y) * .04;
          const dx = p.x - dito.x, dy = p.y - dito.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) { const d = Math.sqrt(d2) + .1, f = (1 - d / R) * 6; p.vx += dx / d * f; p.vy += dy / d * f - f * .4; }
          p.vx += Math.sin(t * 1.3 + p.a) * .05; p.vy += Math.cos(t * 1.1 + p.a * 1.7) * .05;
          p.vx *= .87; p.vy *= .87; p.x += p.vx; p.y += p.vy;
        }
        // scorrendo la fenice diventa brace che sale
        const ex = Math.cos(p.a) * W * .45 * su * (.4 + p.s), ey = -H * (.35 + .9 * p.s) * su;
        const z = 1.1 + p.s * 1.2 + Math.sin(t * 3 + p.a) * .35;
        x.fillRect(p.x + ex, p.y + ey, z, z);
      }
    }
    x.globalCompositeOperation = 'source-over';
  };
})();

/* ---------------- 2. luci che si accendono ---------------- */
const luci = (() => {
  const c = document.getElementById('fxLuci'); if (!c) return null;
  const sez = document.getElementById('luci'), testo = document.getElementById('luciTxt'), bottone = document.getElementById('accendi');
  const macchie = []; // {u,v,r,nato,seme}
  let tutto = 0, tuttoDa = 0, tuttoT = 0, buio = null, acceso = null, quale = '';
  const maschera = document.createElement('canvas'), mx = maschera.getContext('2d');
  const strato = document.createElement('canvas'), sx = strato.getContext('2d');
  async function immagini() {
    const k = tel() ? 'tel' : 'desk'; if (k === quale) return; quale = k;
    [buio, acceso] = await Promise.all([foto('buio'), foto('luci')]);
  }
  immagini(); addEventListener('resize', immagini);
  let geo = null, ultimo = null;
  function tocca(cx, cy) {
    if (!geo) return;
    const r = c.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
    if (ultimo && Math.hypot(px - ultimo[0], py - ultimo[1]) < 22) return;
    ultimo = [px, py];
    if (macchie.length > 220) macchie.shift();
    macchie.push({ u: (px - geo.x) / geo.w, v: (py - geo.y) / geo.h, r: .055 + Math.random() * .035, nato: performance.now(), seme: Math.random() * 6.283 });
  }
  c.addEventListener('pointermove', e => tocca(e.clientX, e.clientY));
  c.addEventListener('pointerdown', e => { ultimo = null; tocca(e.clientX, e.clientY); });
  c.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) tocca(t.clientX, t.clientY); }, { passive: true });
  c.addEventListener('touchstart', e => { ultimo = null; const t = e.touches[0]; if (t) tocca(t.clientX, t.clientY); }, { passive: true });
  bottone.addEventListener('click', () => { tuttoDa = tutto; tuttoT = performance.now(); bottone.dataset.on = '1'; });
  return function disegna(now) {
    if (!inVista(sez) || !buio || !acceso) return;
    const { x, W, H } = prepara(c);
    const k = quale, pt = PUNTI[k];
    geo = riempi(acceso.width, acceso.height, W, H, pt.manichino[0], .5);
    const q = avanzamento(sez);
    // accensione automatica mentre scorri
    const auto = [[pt.lampada, liscio(q / .3) * .26], [pt.manichino, liscio((q - .18) / .3) * .34]];
    let piena = liscio((q - .5) / .32);
    if (bottone.dataset.on) piena = Math.max(piena, tuttoDa + (1 - tuttoDa) * liscio((now - tuttoT) / 1400));
    tutto = piena;
    // maschera a bassa risoluzione: macchie morbide che si fondono
    const mw = Math.max(1, Math.round(W / 3)), mh = Math.max(1, Math.round(H / 3));
    if (maschera.width !== mw || maschera.height !== mh) { maschera.width = mw; maschera.height = mh; }
    mx.clearRect(0, 0, mw, mh);
    const dim = Math.max(geo.w, geo.h) / 3, t = now * .001;
    const macchia = (u, v, r, a = 1) => {
      if (r <= 0) return;
      const cx = (geo.x / 3) + u * geo.w / 3, cy = (geo.y / 3) + v * geo.h / 3, rr = r * dim;
      const g = mx.createRadialGradient(cx, cy, 0, cx, cy, rr);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.55, `rgba(255,255,255,${a * .9})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      mx.fillStyle = g; mx.beginPath(); mx.arc(cx, cy, rr, 0, 6.283); mx.fill();
    };
    for (const [[u, v], r] of auto) macchia(u, v, r * (1 + .05 * Math.sin(t * 1.7)));
    for (const m of macchie) {
      const cresci = liscio((now - m.nato) / 700);
      macchia(m.u, m.v, m.r * cresci * (1 + .09 * Math.sin(t * 2.2 + m.seme)));
    }
    if (piena > 0) { mx.fillStyle = `rgba(255,255,255,${piena})`; mx.fillRect(0, 0, mw, mh); }
    // foto al buio sotto, foto con le luci dentro la maschera
    x.drawImage(buio, geo.x, geo.y, geo.w, geo.h);
    if (strato.width !== c.width || strato.height !== c.height) { strato.width = c.width; strato.height = c.height; }
    sx.setTransform(DPR, 0, 0, DPR, 0, 0);
    sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, W, H);
    sx.drawImage(acceso, geo.x, geo.y, geo.w, geo.h);
    sx.globalCompositeOperation = 'destination-in'; sx.imageSmoothingEnabled = true;
    sx.drawImage(maschera, 0, 0, W, H);
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(strato, 0, 0); x.setTransform(DPR, 0, 0, DPR, 0, 0);
    // bordo di luce calda sulle macchie appena nate: l'effetto "liquido"
    x.globalCompositeOperation = 'lighter';
    for (const m of macchie) {
      const eta = (now - m.nato) / 1000; if (eta > 1.6) continue;
      const cx = geo.x + m.u * geo.w, cy = geo.y + m.v * geo.h, rr = m.r * Math.max(geo.w, geo.h) * liscio(eta / .7);
      if (rr < 2) continue;
      const g = x.createRadialGradient(cx, cy, rr * .55, cx, cy, rr);
      g.addColorStop(0, 'rgba(255,190,110,0)'); g.addColorStop(.8, `rgba(255,190,110,${.1 * (1 - eta / 1.6)})`); g.addColorStop(1, 'rgba(255,190,110,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, 6.283); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
    const accese = piena > .25 || macchie.length > 30;
    testo.classList.toggle('via', accese || q > .35);
    bottone.classList.toggle('via', piena > .95);
  };
})();

/* ---------------- 3. volo nell'atelier ---------------- */
const volo = (() => {
  const c = document.getElementById('fxVolo'); if (!c) return null;
  const sez = document.getElementById('volo'), fine = document.getElementById('voloFine');
  const didascalie = [...sez.querySelectorAll('.fx-cap')];
  let acceso = null, quale = '', fotogrammi = [];
  async function immagini() {
    const k = tel() ? 'tel' : 'desk'; if (k === quale) return; quale = k;
    acceso = await foto('volo'); // foto in 4K: lo zoom resta nitido
    if (VOLO_FOTOGRAMMI > 0) {
      fotogrammi = new Array(VOLO_FOTOGRAMMI).fill(null);
      for (let i = 0; i < VOLO_FOTOGRAMMI; i++) carica(`img/volo/${k}/${String(i + 1).padStart(3, '0')}.webp`).then(im => { fotogrammi[i] = im; });
    }
  }
  immagini(); addEventListener('resize', immagini);
  return function disegna() {
    if (!inVista(sez) || !acceso) return;
    const { x, W, H } = prepara(c);
    const q = avanzamento(sez), pt = PUNTI[quale];
    x.clearRect(0, 0, W, H);
    let fatto = false;
    if (fotogrammi.length) { // fotogrammi veri di Blender
      let i = Math.round(q * (fotogrammi.length - 1));
      while (i > 0 && !fotogrammi[i]) i--;
      const f = fotogrammi[i];
      if (f) { const g = riempi(f.width, f.height, W, H, .5, .5); x.drawImage(f, g.x, g.y, g.w, g.h); fatto = true; }
    }
    if (!fatto) { // anteprima: la camera avanza verso il manichino
      // zoom fermato dove la foto 4K ha ancora pixel veri (telefono più stretto: meno zoom)
      const e = liscio(q * 1.05), zoom = 1 + (quale === 'tel' ? .45 : .75) * e;
      const base = riempi(acceso.width, acceso.height, W, H, pt.manichino[0], .5);
      const [fu, fv] = pt.petto;
      const da = [base.x + fu * base.w, base.y + fv * base.h], a = [W / 2, H * .42];
      const px = da[0] + (a[0] - da[0]) * e, py = da[1] + (a[1] - da[1]) * e;
      const w = base.w * zoom, h = base.h * zoom;
      x.save();
      x.translate(W / 2, H / 2); x.rotate((1 - e) * -.012); x.translate(-W / 2, -H / 2);
      x.drawImage(acceso, px - fu * w, py - fv * h, w, h);
      x.restore();
    }
    for (const d of didascalie) {
      const a = +d.dataset.a, b = +d.dataset.b, l = b - a;
      const o = Math.min(liscio((q - a) / (l * .25)), 1 - liscio((q - b + l * .25) / (l * .25)));
      d.style.opacity = o; d.style.transform = `translateY(${(1 - o) * 18}px)`;
    }
    fine.style.opacity = liscio((q - .9) / .1);
  };
})();

/* ---------------- un solo ciclo per tutti ---------------- */
function ciclo(now) {
  fenice && fenice(now);
  luci && luci(now);
  volo && volo(now);
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);
})();
