// Router, render loop, delegated actions, global timers.
import { store, onChange, syncNow, todayKey } from './store.js';
import { $, esc, icon, toast, vibrate, beep } from './ui.js';

export const ui = {
  foodDate: null, trainTab: 'week', weekOffset: 0, libCat: 'All', libQ: '',
  addTab: 'recent', addQ: '', addCat: 'All', progTab: 'body', rest: null, warmOpen: true, photos: null
};
export const A = {};   // click actions:  data-a="name"
export const C = {};   // input/change:   data-i="name" (input) / data-c="name" (change)
const VIEWS = {};
export const view = (name, fn) => (VIEWS[name] = fn);

export function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  return { name: parts[0] || 'today', id: parts[1] ? decodeURIComponent(parts[1]) : null, params: Object.fromEntries(new URLSearchParams(qs || '')), path: h };
}
export const go = path => { location.hash = '#/' + path; };

let lastPath = null;
export let route = parseHash();

export function render(keepScroll = true) {
  route = parseHash();
  const fn = VIEWS[route.name] || VIEWS.today;
  let out;
  try { out = fn(route); } catch (e) { console.error(e); out = { title: 'Oops', html: `<div class="card"><p>Something went wrong rendering this page.</p><pre class="muted small">${esc(e.stack || e)}</pre></div>` }; }
  const main = $('#view');
  const same = lastPath === route.path;
  const scroll = same && keepScroll ? main.scrollTop : 0;
  lastPath = route.path;

  const hdr = $('#topbar');
  hdr.className = 'topbar' + (out.back ? ' sub' : '');
  hdr.innerHTML = out.back
    ? `<button class="iconbtn" data-a="nav-back" data-to="${esc(out.back)}" aria-label="Back">${icon('left', 24)}</button><h1 class="title-sm">${esc(out.title)}</h1><div class="hdr-right">${out.right || ''}</div>`
    : `<div><div class="eyebrow">${esc(out.eyebrow || '')}</div><h1 class="title-lg">${esc(out.title)}</h1></div><div class="hdr-right">${out.right || ''}${syncDot()}</div>`;

  main.innerHTML = `<div class="page">${out.html}</div>`;
  main.scrollTop = scroll;
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === (out.tab || route.name)));
  document.body.classList.toggle('in-workout', !!store.s.active);
  document.body.classList.toggle('bare', !!out.bare);
  out.mount && out.mount(main);
  renderRestBar();
}

function syncDot() {
  const st = store.sync.status;
  const label = { ok: 'Synced to PC', syncing: 'Syncing…', error: 'PC not reachable — saved on phone', offline: 'Offline — saved on phone', denied: 'Link not valid — open your full personal link', local: 'Saved on this device. Sign in to claude.ai to sync across devices', idle: '' }[st] || '';
  return `<button class="sync-dot ${st}" data-a="sync-now" title="${esc(label)}" aria-label="${esc(label)}">${icon('sync', 16)}</button>`;
}
function updateSyncDot() { const d = $('.sync-dot'); if (d) d.outerHTML = syncDot(); }

onChange(why => {
  if (why === 'replace' || why === 'reset') render();
  if (why === 'sync') updateSyncDot();
});

// ------------------------------------------------------------------ delegation
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
});
document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el && C[el.dataset.i]) C[el.dataset.i](el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && C[el.dataset.c]) C[el.dataset.c](el, e); });

const navStack = [];
A['nav-back'] = d => {
  // go to the previous in-app page if it was the parent, otherwise to the declared parent
  if (navStack.length > 1) { navStack.pop(); const prev = navStack[navStack.length - 1]; navStack.pop(); location.hash = '#/' + prev; }
  else go(d.to || 'today');
};
A.go = d => go(d.to);
A['sync-now'] = async () => {
  await syncNow();
  const st = store.sync.status;
  toast(st === 'ok' ? 'Synced with your PC ✓' : st === 'offline' ? 'Offline — data is safe on this device' : st === 'denied' ? 'This link is missing its key — open your full personal link' : 'Can\'t reach the PC — data is safe on this device');
};
window.addEventListener('hashchange', () => { navStack.push(parseHash().path); if (navStack.length > 30) navStack.shift(); render(false); });
navStack.push(parseHash().path);

// ------------------------------------------------------------------ rest timer
export function startRest(sec) {
  ui.rest = { end: Date.now() + sec * 1000, total: sec, fired: false };
  renderRestBar();
}
A['rest-add'] = d => { if (ui.rest) { ui.rest.end += Number(d.s) * 1000; ui.rest.total += Number(d.s); renderRestBar(); } };
A['rest-skip'] = () => { ui.rest = null; renderRestBar(); };

function renderRestBar() {
  const bar = $('#restbar');
  if (!ui.rest) { bar.hidden = true; return; }
  bar.hidden = false;
  if (!bar.dataset.built) {
    bar.innerHTML = `<div class="rest-prog"><div></div></div>
      <div class="rest-row">${icon('timer', 20)}<div class="rest-time tnum" id="rest-time">0:00</div><span class="muted small">rest</span>
      <div class="grow"></div><button class="chip" data-a="rest-add" data-s="-15">−15</button><button class="chip" data-a="rest-add" data-s="15">+15</button><button class="chip on" data-a="rest-skip">Skip</button></div>`;
    bar.dataset.built = '1';
  }
  tickRest();
}
export const fmtClock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
function tickRest() {
  if (!ui.rest) return;
  const left = (ui.rest.end - Date.now()) / 1000;
  const t = $('#rest-time'); if (t) t.textContent = fmtClock(left);
  const p = $('#restbar .rest-prog div'); if (p) p.style.width = Math.max(0, Math.min(100, (left / ui.rest.total) * 100)) + '%';
  if (left <= 0 && !ui.rest.fired) {
    ui.rest.fired = true;
    beep(3); vibrate([200, 100, 200, 100, 300]);
    toast(`${icon('bolt', 18)} Rest over — next set!`);
    setTimeout(() => { if (ui.rest?.fired) { ui.rest = null; renderRestBar(); } }, 1500);
  }
}
setInterval(() => {
  tickRest();
  // live elapsed clocks
  document.querySelectorAll('[data-elapsed]').forEach(el => { el.textContent = fmtClock((Date.now() - Number(el.dataset.elapsed)) / 1000); });
}, 250);

export function foodDate() { return ui.foodDate || todayKey(); }
