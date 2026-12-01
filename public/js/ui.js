// UI helpers: escaping, icons, sheets, toasts, charts, rings, muscle map.
import { fmtDate, parseKey, MON } from './store.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n.toFixed(d).replace(/\.0+$/, '') : '–'; };
export const fmt = n => Math.round(Number(n) || 0).toLocaleString('en-US');

// ------------------------------------------------------------------ icons (24×24, stroke)
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  food: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 3c-1.7 1-3 3.3-3 6.5 0 2 1 3.5 3 3.5v8"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="m7 15 4-4 3 3 5-6"/>',
  menu: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  barcode: '<path d="M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8Z"/><circle cx="12" cy="13" r="3.5"/>',
  flame: '<path d="M12 21c3.9 0 6.5-2.6 6.5-6.3 0-3.7-3-6.2-4.4-9.7-1.7 1.7-2.4 3.6-2.4 5.2C10.4 9 9.6 8 9.3 6.8 7 9 5.5 11.6 5.5 14.7 5.5 18.4 8.1 21 12 21Z"/>',
  drop: '<path d="M12 3s6.5 7 6.5 11.5A6.5 6.5 0 0 1 5.5 14.5C5.5 10 12 3 12 3Z"/>',
  steps: '<path d="M8.5 3C6.5 3 5.5 5.5 5.5 8.5s1 5 3 5 2.5-2.5 2.5-5.5S10.5 3 8.5 3ZM6 16.5c0 2 1 3.5 2.5 3.5s2.5-1.5 2.5-3.5M15.5 7c-2 0-3 2.5-3 5.5s1 5 3 5 2.5-2.5 2.5-5.5-.5-5-2.5-5Z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9a5 5 0 0 1 7 0l-2.2 2.6"/>',
  ruler: '<path d="M3 16 16 3l5 5L8 21l-5-5Z"/><path d="m7 12 2 2M10 9l2 2M13 6l2 2"/>',
  photo: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  play: '<path d="M7 4.5v15l12.5-7.5L7 4.5Z"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5v-15ZM4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.5-4.5M4 13a8 8 0 0 0 14.5 4.5"/><path d="M5 3v4h4M19 21v-4h-4"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  heart: '<path d="M12 20s-7.5-4.5-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.5-7.5 10-7.5 10Z"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8L12 3.5Z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4.5a3.5 3.5 0 0 0 3.7 4M16 6h3.5a3.5 3.5 0 0 1-3.7 4M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z"/>',
  swap: '<path d="M7 4 3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  ball: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9" r=".9"/><circle cx="14" cy="8.5" r=".9"/><circle cx="15.5" cy="13" r=".9"/><circle cx="10" cy="14" r=".9"/><circle cx="12" cy="11.5" r=".9"/>',
  bed: '<path d="M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.8"/>',
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m9 21 2.5-6.5L14 17v4M8 11l3-3.5 3 1.5 2 3.5M11.5 14.5 12.5 9"/>',
  more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>'
};
export const icon = (name, size = 22, cls = '') =>
  `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

// ------------------------------------------------------------------ toast
let toastTimer;
export function toast(msg, ms = 2200) {
  let t = $('#toast');
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// ------------------------------------------------------------------ bottom sheet
export function sheet(html, { onMount, onClose, tall = false } = {}) {
  const root = $('#sheet-root');
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet ${tall ? 'tall' : ''}" role="dialog" aria-modal="true"><div class="sheet-grip"></div><div class="sheet-body">${html}</div></div>`;
  root.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  const close = () => {
    wrap.classList.remove('open');
    setTimeout(() => wrap.remove(), 220);
    onClose && onClose();
  };
  wrap.querySelector('.sheet-backdrop').addEventListener('click', close);
  wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  // swipe down to close
  const sh = wrap.querySelector('.sheet');
  let y0 = null;
  sh.querySelector('.sheet-grip').addEventListener('pointerdown', e => { y0 = e.clientY; sh.setPointerCapture(e.pointerId); });
  sh.addEventListener('pointermove', e => { if (y0 != null) sh.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  sh.addEventListener('pointerup', e => { if (y0 != null) { const dy = e.clientY - y0; y0 = null; sh.style.transform = ''; if (dy > 90) close(); } });
  onMount && onMount(wrap.querySelector('.sheet-body'), close);
  return close;
}

export function confirmSheet(title, text, okLabel = 'Confirm', danger = true) {
  return new Promise(res => {
    let answered = false;
    sheet(`<h3 class="sheet-title">${esc(title)}</h3><p class="muted">${esc(text)}</p>
      <div class="row gap mt"><button class="btn ghost grow" data-close>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'} grow" data-ok>${esc(okLabel)}</button></div>`,
      {
        onMount: (b, close) => b.querySelector('[data-ok]').onclick = () => { answered = true; res(true); close(); },
        onClose: () => { if (!answered) res(false); }
      });
  });
}

// ------------------------------------------------------------------ ring + bars
export function ring(value, max, { size = 132, stroke = 12, color = 'var(--accent)', label = '', sub = '' } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(value / max, 1) : 0;
  const over = max > 0 && value > max * 1.05;
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${over ? 'var(--warn)' : color}" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 ${size / 2} ${size / 2})" style="transition:stroke-dashoffset .6s ease"/>
    </svg>
    <div class="ring-center"><div class="ring-val">${label}</div><div class="ring-sub">${sub}</div></div></div>`;
}

export function bar(value, max, color = 'var(--accent)', h = 8) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return `<div class="bar" style="height:${h}px"><div style="width:${pct}%;background:${color}"></div></div>`;
}

export function macroRow(label, v, target, color, unit = 'g') {
  return `<div class="macro">
    <div class="macro-top"><span><i class="dot" style="background:${color}"></i>${label}</span><span class="tnum"><b>${fmt(v)}</b><span class="muted">/${fmt(target)}${unit}</span></span></div>
    ${bar(v, target, color, 6)}</div>`;
}

// ------------------------------------------------------------------ charts (inline SVG, tap/hover tooltip)
const chartData = new Map();
let chartSeq = 0;

/**
 * lineChart({ series:[{label, color, points:[{k:'YYYY-MM-DD', v}], dots, line, width}], goal, yFmt, height, unit })
 */
export function lineChart({ series, goal = null, height = 180, yFmt = v => num(v, 1), unit = '' }) {
  const all = series.flatMap(s => s.points);
  if (all.length < 1) return `<div class="empty-chart">No data yet</div>`;
  const W = 340, H = height, L = 34, R = 10, T = 12, B = 22;
  const ks = [...new Set(all.map(p => p.k))].sort();
  const t0 = parseKey(ks[0]).getTime(), t1 = parseKey(ks[ks.length - 1]).getTime();
  const span = Math.max(t1 - t0, 86400000 * 6);
  const vals = all.map(p => p.v).concat(goal != null ? [goal] : []);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.15, 0.5);
  lo -= pad; hi += pad;
  const x = k => L + ((parseKey(k).getTime() - t0) / span) * (W - L - R);
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  // grid: 4 lines
  const ticks = [0, 1, 2, 3].map(i => lo + ((hi - lo) * (i + 0.5)) / 4);
  let g = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 3.5}" class="axis" text-anchor="end">${yFmt(v)}</text>`).join('');
  // x labels: first, middle, last
  const xl = [ks[0], ks[Math.floor(ks.length / 2)], ks[ks.length - 1]].filter((v, i, a) => a.indexOf(v) === i);
  g += xl.map((k, i) => { const d = parseKey(k); return `<text x="${x(k)}" y="${H - 6}" class="axis" text-anchor="${i === 0 ? 'start' : i === xl.length - 1 ? 'end' : 'middle'}">${d.getDate()} ${MON[d.getMonth()]}</text>`; }).join('');
  if (goal != null) g += `<line x1="${L}" x2="${W - R}" y1="${y(goal)}" y2="${y(goal)}" class="goal"/><text x="${W - R}" y="${y(goal) - 4}" class="axis goal-t" text-anchor="end">goal ${yFmt(goal)}</text>`;
  let marks = '';
  for (const s of series) {
    const pts = [...s.points].sort((a, b) => a.k.localeCompare(b.k));
    if (s.line !== false && pts.length > 1) marks += `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`).join('')}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (s.dots || pts.length === 1) marks += pts.map(p => `<circle cx="${x(p.k)}" cy="${y(p.v)}" r="${s.r || 3}" fill="${s.color}" stroke="var(--surface)" stroke-width="1.5" opacity="${s.opacity || 1}"/>`).join('');
  }
  const id = 'c' + (++chartSeq);
  chartData.set(id, { ks, x, y, series, yFmt, unit, W, H, T, B });
  const legend = series.length > 1 ? `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('')}</div>` : '';
  return `${legend}<div class="chart" data-chart="${id}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${g}${marks}<line class="xhair" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"/></svg><div class="tip" hidden></div></div>`;
}

export function barChart({ bars, target = null, height = 150, unit = '', color = 'var(--accent)' }) {
  const W = 340, H = height, L = 6, R = 6, T = 14, B = 22;
  const max = Math.max(target || 0, ...bars.map(b => b.v), 1) * 1.1;
  const bw = (W - L - R) / bars.length;
  const y = v => T + (1 - v / max) * (H - T - B);
  let g = '';
  if (target) g += `<line x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}" class="goal"/>`;
  bars.forEach((b, i) => {
    const x0 = L + i * bw + bw * 0.22, w = bw * 0.56;
    const top = y(b.v), h = Math.max(0, H - B - top);
    const c = b.color || color;
    if (b.v > 0) g += `<path d="M${x0},${H - B} V${top + 4} q0,-4 4,-4 h${w - 8} q4,0 4,4 V${H - B} Z" fill="${c}" opacity="${b.dim ? 0.45 : 1}"><title>${esc(b.label)}: ${fmt(b.v)}${unit}</title></path>`;
    g += `<text x="${x0 + w / 2}" y="${H - 6}" class="axis" text-anchor="middle">${esc(b.label)}</text>`;
    if (b.v > 0 && b.showVal) g += `<text x="${x0 + w / 2}" y="${top - 4}" class="axis strong" text-anchor="middle">${fmt(b.v)}</text>`;
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" style="height:${H}px">${g}</svg></div>`;
}

// tooltip interaction for line charts (delegated)
function chartMove(e) {
  const el = e.target.closest('.chart[data-chart]');
  if (!el) return;
  const d = chartData.get(el.dataset.chart);
  if (!d) return;
  const svg = el.querySelector('svg');
  const rect = svg.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * d.W;
  let best = null, bd = Infinity;
  for (const k of d.ks) { const dd = Math.abs(d.x(k) - px); if (dd < bd) { bd = dd; best = k; } }
  if (!best) return;
  const xh = svg.querySelector('.xhair');
  xh.setAttribute('x1', d.x(best)); xh.setAttribute('x2', d.x(best)); xh.style.display = '';
  const tip = el.querySelector('.tip');
  const rows = d.series.map(s => { const p = s.points.find(q => q.k === best); return p ? `<div><i style="background:${s.color}"></i>${esc(s.label)} <b>${d.yFmt(p.v)}${d.unit}</b></div>` : ''; }).join('');
  tip.innerHTML = `<div class="tip-h">${fmtDate(best, { full: true })}</div>${rows}`;
  tip.hidden = false;
  const left = (d.x(best) / d.W) * rect.width;
  tip.style.left = Math.min(Math.max(left, 70), rect.width - 70) + 'px';
}
function chartLeave(e) {
  const el = e.target.closest?.('.chart[data-chart]');
  if (!el) return;
  el.querySelector('.tip').hidden = true;
  el.querySelector('.xhair').style.display = 'none';
}
document.addEventListener('pointermove', chartMove);
document.addEventListener('pointerdown', chartMove);
document.addEventListener('pointerleave', chartLeave, true);

// ------------------------------------------------------------------ muscle map
const FRONT = [
  ['traps', 'path', 'M44 31 L35 38 L45 37 Z M56 31 L65 38 L55 37 Z'],
  ['delt_f', 'ellipse', 31, 42, 6.5, 6.5], ['delt_f', 'ellipse', 69, 42, 6.5, 6.5],
  ['chest', 'ellipse', 42.5, 46.5, 8.5, 6.5], ['chest', 'ellipse', 57.5, 46.5, 8.5, 6.5],
  ['biceps', 'ellipse', 26.5, 57, 4.2, 8.5], ['biceps', 'ellipse', 73.5, 57, 4.2, 8.5],
  ['forearms', 'ellipse', 23, 76, 3.6, 9.5], ['forearms', 'ellipse', 77, 76, 3.6, 9.5],
  ['abs', 'rect', 44, 55, 12, 29, 4],
  ['obliques', 'ellipse', 38.5, 68, 3.6, 11], ['obliques', 'ellipse', 61.5, 68, 3.6, 11],
  ['hip_flexors', 'ellipse', 43, 90, 4, 3.5], ['hip_flexors', 'ellipse', 57, 90, 4, 3.5],
  ['quads', 'ellipse', 42, 113, 7, 18], ['quads', 'ellipse', 58, 113, 7, 18],
  ['adductors', 'ellipse', 47.6, 104, 2.2, 9], ['adductors', 'ellipse', 52.4, 104, 2.2, 9],
  ['calves', 'ellipse', 42, 153, 4.5, 13], ['calves', 'ellipse', 58, 153, 4.5, 13]
];
const BACK = [
  ['traps', 'path', 'M50 28 L36 38 L44 43 L56 43 L64 38 Z'],
  ['delt_b', 'ellipse', 31, 42, 6.5, 6.5], ['delt_b', 'ellipse', 69, 42, 6.5, 6.5],
  ['upper_back', 'rect', 43.5, 43, 13, 13, 3],
  ['lats', 'path', 'M36.5 47 L43 50 L45 72 L39 68 Z M63.5 47 L57 50 L55 72 L61 68 Z'],
  ['triceps', 'ellipse', 26.5, 57, 4.2, 8.5], ['triceps', 'ellipse', 73.5, 57, 4.2, 8.5],
  ['forearms', 'ellipse', 23, 76, 3.6, 9.5], ['forearms', 'ellipse', 77, 76, 3.6, 9.5],
  ['lower_back', 'rect', 44.5, 60, 11, 18, 3],
  ['glutes', 'ellipse', 43.5, 90, 7.5, 7.5], ['glutes', 'ellipse', 56.5, 90, 7.5, 7.5],
  ['hamstrings', 'ellipse', 42.5, 116, 6.5, 16], ['hamstrings', 'ellipse', 57.5, 116, 6.5, 16],
  ['calves', 'ellipse', 42, 151, 5.5, 12], ['calves', 'ellipse', 58, 151, 5.5, 12]
];
function silhouette() {
  return `<g class="sil">
    <circle cx="50" cy="16" r="10"/><rect x="45" y="24" width="10" height="8" rx="3"/>
    <rect x="32" y="34" width="36" height="54" rx="12"/><rect x="34" y="80" width="32" height="18" rx="8"/>
    <rect x="20" y="36" width="12" height="30" rx="6"/><rect x="68" y="36" width="12" height="30" rx="6"/>
    <rect x="18" y="62" width="10" height="28" rx="5"/><rect x="72" y="62" width="10" height="28" rx="5"/>
    <circle cx="22" cy="93" r="3.6"/><circle cx="78" cy="93" r="3.6"/>
    <rect x="34" y="92" width="15" height="44" rx="7"/><rect x="51" y="92" width="15" height="44" rx="7"/>
    <rect x="36" y="134" width="12" height="36" rx="6"/><rect x="52" y="134" width="12" height="36" rx="6"/>
    <ellipse cx="42" cy="173" rx="5.5" ry="3"/><ellipse cx="58" cy="173" rx="5.5" ry="3"/></g>`;
}
function shape(s, cls) {
  const [, t, ...a] = s;
  if (t === 'ellipse') return `<ellipse class="${cls}" cx="${a[0]}" cy="${a[1]}" rx="${a[2]}" ry="${a[3]}"/>`;
  if (t === 'rect') return `<rect class="${cls}" x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="${a[4]}"/>`;
  return `<path class="${cls}" d="${a[0]}"/>`;
}
export function muscleMap(primary = [], secondary = [], size = 120) {
  const map = m => {
    const set = new Set(m);
    if (set.has('front_delt') || set.has('side_delt')) set.add('delt_f');
    if (set.has('rear_delt') || set.has('side_delt')) set.add('delt_b');
    return set;
  };
  const p = map(primary), s = map(secondary);
  const cls = k => (p.has(k) ? 'm p' : s.has(k) ? 'm s' : 'm');
  const fig = (parts, label) => `<figure><svg viewBox="12 2 76 176" width="${size * 0.52}" height="${size}">${silhouette()}${parts.map(x => shape(x, cls(x[0]))).join('')}</svg><figcaption>${label}</figcaption></figure>`;
  return `<div class="musclemap">${fig(FRONT, 'Front')}${fig(BACK, 'Back')}</div>`;
}

// ------------------------------------------------------------------ misc
export function vibrate(p = 30) { try { navigator.vibrate && navigator.vibrate(p); } catch { } }
let actx;
export function beep(times = 3) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = i === times - 1 ? 1175 : 880;
      o.connect(g); g.connect(actx.destination);
      const t = actx.currentTime + i * 0.28;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.start(t); o.stop(t + 0.24);
    }
  } catch { }
}
export function unlockAudio() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { }
}
