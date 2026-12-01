// State, persistence (localStorage, offline-first) and sync with the PC server.
import { DEFAULT_TEMPLATES, DEFAULT_SCHEDULE, DEFAULT_TARGETS, DEFAULT_PROFILE, DAY_TYPES } from './data-plan.js';
import { FOODS } from './data-foods.js';
import { ALL_KEYS, roundNutrient } from './nutrients.js';
import { computePlan } from './energy.js';
import { EX } from './data-exercises.js';

// Hosted mode: the same app published on claude.ai (no PC server). Sync goes to the viewer's private db space.
export const HOSTED = typeof window !== 'undefined' && !!window.RECOMP_HOSTED;

// The free ngrok plan shows a "Visit Site" notice to browsers; this header makes it step aside for the app's own requests.
if (typeof window !== 'undefined' && !HOSTED && window.fetch) {
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    try {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href);
      if (url.origin === location.origin) init = { ...init, headers: { ...(init.headers || {}), 'ngrok-skip-browser-warning': '1' } };
    } catch { }
    return nativeFetch(input, init);
  };
}

// Account: chosen by the personal link (?u=<id>), remembered on this device.
function readUser() {
  let u = new URLSearchParams(location.search).get('u') || '';
  try { u = u || localStorage.getItem('recomp.user') || ''; } catch { }
  return /^[a-z0-9][a-z0-9-]{0,39}$/.test(u.toLowerCase()) ? u.toLowerCase() : '';
}
export const USER = readUser();
function readKey() {
  let k = new URLSearchParams(location.search).get('k') || '';
  try { k = k || localStorage.getItem('recomp.key') || ''; } catch { }
  return k;
}
export const KEY_SECRET = USER ? readKey() : '';
/** API URL for the current account (personal link = ?u=<id>&k=<secret>) */
export const api = path => USER ? `${path}${path.includes('?') ? '&' : '?'}u=${encodeURIComponent(USER)}&k=${encodeURIComponent(KEY_SECRET)}` : path;
const KEY = USER ? `recomp.state.v1:${USER}` : 'recomp.state.v1';
const clone = o => JSON.parse(JSON.stringify(o));

function defaults() {
  return {
    version: 1,
    updatedAt: 0,
    profile: { ...clone(DEFAULT_PROFILE), startDate: todayKey() },
    targets: clone(DEFAULT_TARGETS),
    schedule: clone(DEFAULT_SCHEDULE),
    overrides: {},          // { 'YYYY-MM-DD': dayType }
    templates: clone(DEFAULT_TEMPLATES),
    workouts: [],           // finished sessions
    active: null,           // in-progress session
    food: {},               // { date: [entry] }
    customFoods: [],
    savedMeals: [],         // [{id,name,items:[entry-like]}]
    foodCache: {},          // USDA-database foods you've used: { 'fdc_<id>': food }
    drafts: {},             // meal calculator in progress: { mealId: [{id, food, grams}] }
    days: {},               // { date: {water, steps, sleep, weight, waist, sport, sportMin, habits:{}, mobility:{} } }
    diet: { mode: 'auto', log: [], breaks: [] },   // auto diet (diet.js)
    settings: { rest: 90, restCompound: 120, increment: 2, incBarbell: 2.5, incMachine: 5, theme: HOSTED ? 'system' : 'dark', showOptional: true }
  };
}

function migrate(s) {
  const d = defaults();
  const out = { ...d, ...s };
  out.profile = { ...d.profile, ...(s.profile || {}) };
  out.targets = { ...d.targets, ...(s.targets || {}) };
  out.settings = { ...d.settings, ...(s.settings || {}) };
  out.templates = { ...d.templates, ...(s.templates || {}) };
  out.schedule = { ...d.schedule, ...(s.schedule || {}) };
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) { console.warn('load failed', e); }
  return defaults();
}

export const store = { s: load(), sync: { status: 'idle', last: 0, error: '' } };
const listeners = new Set();
export const onChange = fn => listeners.add(fn);
const emit = why => listeners.forEach(fn => fn(why));

export function save(why = 'local') {
  store.s.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(store.s)); } catch (e) { console.warn(e); }
  queueSync();
  emit(why);
}

export function replaceState(obj, persistOnly = false) {
  store.s = migrate(obj);
  localStorage.setItem(KEY, JSON.stringify(store.s));
  if (!persistOnly) emit('replace');
}

export function resetAll() {
  store.s = defaults();
  save('reset');
}

// ------------------------------------------------------------------ sync
let syncTimer = null;
function queueSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, 1200);
}

export async function syncNow() {
  if (HOSTED) return syncHosted();
  if (!navigator.onLine) { store.sync.status = 'offline'; emit('sync'); return; }
  store.sync.status = 'syncing';
  try {
    const r = await fetch(api('/api/state'), { cache: 'no-store' });
    if (r.status === 403) { store.sync = { ...store.sync, status: 'denied', error: 'This link is missing its key — open your full personal link.' }; emit('sync'); return; }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const remote = await r.json();
    const ru = remote.updatedAt || 0, lu = store.s.updatedAt || 0;
    if (ru > lu) {
      replaceState(remote);
    } else if (lu > ru) {
      const p = await fetch(api('/api/state'), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(store.s) });
      if (p.status === 409) return syncNow();
      if (!p.ok) throw new Error('HTTP ' + p.status);
    }
    store.sync = { status: 'ok', last: Date.now(), error: '' };
  } catch (e) {
    store.sync = { ...store.sync, status: 'error', error: String(e.message || e) };
  }
  emit('sync');
}
window.addEventListener('online', syncNow);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });

// ------------------------------------------------------------------ hosted sync (claude.ai db, private per viewer)
// Layout: data/users/<viewer>/core  (profile, targets, plan, templates, settings)
//         data/users/<viewer>/m-YYYY-MM  (that month's food, day metrics and workouts; stays far below 256 KiB)
let hdb = null, hcol = null, hinit = null, hsyncing = false, hagain = false;
const hpushed = {};
function hostedInit() {
  if (!hinit) hinit = (async () => {
    if (!window.claude?.use) return false;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const id = user ? await user.id() : null;
    if (!db || !id) return false;
    hdb = db; hcol = db.collection('data/users/' + id);
    return true;
  })().catch(() => false);
  return hinit;
}
function splitState(s) {
  const core = JSON.parse(JSON.stringify(s));
  delete core.food; delete core.days; delete core.workouts;
  const months = {};
  const m = k => (months['m-' + k.slice(0, 7)] = months['m-' + k.slice(0, 7)] || { food: {}, days: {}, workouts: [] });
  for (const [k, v] of Object.entries(s.food || {})) if (v && v.length) m(k).food[k] = v;
  for (const [k, v] of Object.entries(s.days || {})) m(k).days[k] = v;
  for (const w of s.workouts || []) m(w.date).workouts.push(w);
  return { core, months };
}
async function hostedPull() {
  const snap = await hcol.get();
  const docs = {};
  snap.docs.forEach(d => { if (d.exists) docs[d.id] = d.data(); });
  for (const [id, body] of Object.entries(docs)) hpushed[id] = JSON.stringify(body);
  const core = docs.core;
  if (core && (core.updatedAt || 0) > (store.s.updatedAt || 0)) {
    const st = { ...JSON.parse(JSON.stringify(core)), food: {}, days: {}, workouts: [] };
    for (const [id, d] of Object.entries(docs)) if (id.startsWith('m-')) {
      Object.assign(st.food, d.food || {}); Object.assign(st.days, d.days || {}); st.workouts.push(...(d.workouts || []));
    }
    replaceState(st);
    const parts = splitState(store.s);
    hpushed.core = JSON.stringify(parts.core);
    for (const [id, body] of Object.entries(parts.months)) hpushed[id] = JSON.stringify(body);
  }
}
let hpulled = false;
async function syncHosted() {
  if (hsyncing) { hagain = true; return; }
  hsyncing = true;
  try {
    if (!(await hostedInit())) { store.sync = { status: 'local', last: 0, error: '' }; emit('sync'); return; }
    store.sync.status = 'syncing'; emit('sync');
    // pull when first opened, or when another device saved something newer
    const c = await hcol.doc('core').get();
    if (!hpulled || (c.exists && (c.data().updatedAt || 0) > (store.s.updatedAt || 0))) { await hostedPull(); hpulled = true; }
    if (store.s.updatedAt) {
      const parts = splitState(store.s);
      const writes = [['core', parts.core], ...Object.entries(parts.months)];
      for (const id of Object.keys(hpushed)) if (id.startsWith('m-') && !parts.months[id]) writes.push([id, { food: {}, days: {}, workouts: [] }]);
      for (const [id, body] of writes) {
        const j = JSON.stringify(body);
        if (hpushed[id] === j) continue;
        await hcol.doc(id).set(JSON.parse(j));   // one write at a time per document
        hpushed[id] = j;
      }
    }
    store.sync = { status: 'ok', last: Date.now(), error: '' };
  } catch (e) {
    store.sync = { ...store.sync, status: 'error', error: e?.code === 'quota_exceeded' ? 'Storage is full — export a backup and clear old data.' : String(e?.message || e) };
  } finally {
    hsyncing = false;
    emit('sync');
    if (hagain) { hagain = false; setTimeout(syncHosted, 500); }
  }
}

// ------------------------------------------------------------------ dates
export function pad(n) { return String(n).padStart(2, '0'); }
export function keyOf(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function todayKey() { return keyOf(new Date()); }
export function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
export function daysBetween(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
export function weekStart(k) { const d = parseKey(k); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return keyOf(d); } // Monday
export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtDate(k, opts = {}) {
  const d = parseKey(k);
  const t = todayKey();
  if (!opts.full) {
    if (k === t) return 'Today';
    if (k === addDays(t, -1)) return 'Yesterday';
    if (k === addDays(t, 1)) return 'Tomorrow';
  }
  return `${DOW[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}`;
}

// ------------------------------------------------------------------ day / plan helpers
export function day(k, create = false) {
  let d = store.s.days[k];
  if (!d && create) d = store.s.days[k] = {};
  return d || {};
}
export function dayType(k) {
  const o = store.s.overrides[k];
  if (o) return o;
  return store.s.schedule[parseKey(k).getDay()] || 'REST';
}
export function dayTypeInfo(t) {
  const tpl = store.s.templates[t];
  const base = DAY_TYPES[t] || { label: tpl?.name || t, kind: tpl ? 'lift' : 'rest' };
  return { ...base, label: tpl?.name || base.label, color: tpl?.color || base.color || '#888', tpl };
}
export function workoutsOn(k) { return store.s.workouts.filter(w => w.date === k); }

// ------------------------------------------------------------------ food helpers
export function allFoods() { return [...store.s.customFoods, ...FOODS]; }
export function findFood(id) {
  return store.s.customFoods.find(f => f.id === id) || FOODS.find(f => f.id === id) || store.s.foodCache?.[id];
}
/** Nutrients for `grams` of a food (values are per 100 g). Keys the food has no data for are left out. */
export function scaleFood(food, grams) {
  const k = grams / 100, out = {};
  for (const key of ALL_KEYS) if (food[key] != null && food[key] !== '') out[key] = roundNutrient(key, Number(food[key]) * k);
  for (const key of ['kcal', 'p', 'c', 'f', 'fib', 'sug', 'na']) if (out[key] == null) out[key] = 0;
  return out;
}
export function entryFrom(food, grams, meal) {
  return { id: uid(), meal, foodId: food.id, name: food.name, grams, ...scaleFood(food, grams) };
}
/** Sum nutrients. `missing[key]` counts items that have no data for that key (so totals can be flagged as partial). */
export function totals(entries) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, sug: 0, na: 0 };
  const extra = ALL_KEYS.filter(k => !(k in t));
  for (const k of extra) t[k] = 0;
  const missing = {};
  for (const e of entries || []) for (const k of ALL_KEYS) {
    if (e[k] == null) { if (extra.includes(k)) missing[k] = (missing[k] || 0) + 1; continue; }
    t[k] += Number(e[k]) || 0;
  }
  for (const k in t) t[k] = roundNutrient(k === 'kcal' ? 'kcal' : 'x', t[k]);
  Object.defineProperty(t, 'missing', { value: missing, enumerable: false });
  return t;
}
export function foodOn(k) { return store.s.food[k] || []; }
export function recentFoods(limit = 20) {
  const seen = new Map();
  const keys = Object.keys(store.s.food).sort().reverse();
  for (const k of keys) {
    for (const e of [...store.s.food[k]].reverse()) {
      if (e.foodId && !seen.has(e.foodId) && findFood(e.foodId)) seen.set(e.foodId, e.grams);
      if (seen.size >= limit) break;
    }
    if (seen.size >= limit) break;
  }
  return [...seen.entries()].map(([id, grams]) => ({ food: findFood(id), grams }));
}

// ------------------------------------------------------------------ training helpers
/** kg × reps of a set, including its drop-set continuations (lighter weight, no rest). */
export const setVolume = s => (Number(s.w) || 0) * (Number(s.r) || 0) + (s.drops || []).reduce((a, d) => a + (Number(d.w) || 0) * (Number(d.r) || 0), 0);
export const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 15) / 30) : 0);

/** history for an exercise: [{date, sets:[{w,r}], best e1rm, volume, topW, reps}] chronological */
export function exerciseHistory(exId) {
  const out = [];
  const ws = [...store.s.workouts].sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  for (const w of ws) {
    for (const x of w.exercises) {
      if (x.exId !== exId) continue;
      const sets = x.sets.filter(s => s.done && (Number(s.r) > 0));
      if (!sets.length) continue;
      const best = Math.max(0, ...sets.map(s => e1rm(Number(s.w) || 0, Number(s.r))));
      out.push({
        date: w.date, workoutId: w.id, sets,
        e1rm: Math.round(best * 10) / 10,
        topW: Math.max(...sets.map(s => Number(s.w) || 0)),
        reps: sets.reduce((a, s) => a + Number(s.r), 0),
        volume: sets.reduce((a, s) => a + setVolume(s), 0),
        target: x.target
      });
    }
  }
  return out;
}

export function lastPerformance(exId) {
  const h = exerciseHistory(exId);
  return h[h.length - 1] || null;
}

/** Double-progression suggestion */
export function suggestion(exId, target) {
  const ex = EX[exId];
  const last = lastPerformance(exId);
  if (!ex || !target) return null;
  const unit = ex.type === 'time' ? 's' : ' reps';
  if (!last) return { text: `First time — pick a load you can do for ${target.min}–${target.max}${unit} with 1–3 in reserve.`, w: null };
  const sets = last.sets;
  const allTop = sets.length >= Math.min(target.sets, sets.length) && sets.every(s => Number(s.r) >= target.max);
  const w = last.topW;
  const inc = incrementFor(ex);
  if (allTop) {
    if (isWeighted(ex)) return { text: `You hit ${target.max}${unit} on every set. Go up to ${fmtKg(w + inc)} kg${ex.load === 'bb' ? ' (total bar weight)' : ''} and aim for ${target.min}+.`, w: w + inc, up: true };
    if (ex.type === 'time') return { text: `All sets hit ${target.max}s — add 10 s or use a harder variation.`, w, up: true };
    if (ex.load === 'bw') return { text: `Top of the range on every set — add weight (dumbbell between feet, weight belt or backpack) or slow the lowering to 3 s.`, w: w + inc, up: true };
    return { text: 'Top of the range — use a stronger band or slower tempo.', w, up: true };
  }
  const minR = Math.min(...sets.map(s => Number(s.r)));
  return { text: `Last: ${sets.map(s => (Number(s.w) ? fmtKg(s.w) + '×' : '') + s.r).join(', ')}. Beat it — aim for ${Math.min(minR + 1, target.max)}+${unit} on each set.`, w };
}

/** Exercises loaded with external weight (dumbbell, barbell, machine/cable). */
export const isWeighted = ex => ['db', 'bb', 'machine'].includes(ex?.load);
/** Load jump for progression: dumbbells use the setting; barbells add 2.5 kg (1.25 a side); machines one plate/pin. */
export function incrementFor(ex) {
  const st = store.s.settings;
  if (ex?.load === 'bb') return st.incBarbell || 2.5;
  if (ex?.load === 'machine') return st.incMachine || 5;
  return st.increment || 2;
}
export const fmtKg = v => { const n = Number(v); return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ''); };

// ------------------------------------------------------------------ body metrics
export function weightSeries() {
  return Object.entries(store.s.days).filter(([, d]) => d.weight > 0).map(([k, d]) => ({ k, v: Number(d.weight) })).sort((a, b) => a.k.localeCompare(b.k));
}
export function waistSeries() {
  return Object.entries(store.s.days).filter(([, d]) => d.waist > 0).map(([k, d]) => ({ k, v: Number(d.waist) })).sort((a, b) => a.k.localeCompare(b.k));
}
/** rolling 7-day average of weight ending at each logged day */
export function weightAvg(series = weightSeries()) {
  return series.map((p, i) => {
    const win = series.filter(q => daysBetween(q.k, p.k) >= 0 && daysBetween(q.k, p.k) < 7);
    return { k: p.k, v: Math.round(win.reduce((a, q) => a + q.v, 0) / win.length * 100) / 100 };
  });
}
export function avgWeightAround(endKey, days = 7) {
  const s = weightSeries().filter(p => daysBetween(p.k, endKey) >= 0 && daysBetween(p.k, endKey) < days);
  if (!s.length) return null;
  return s.reduce((a, p) => a + p.v, 0) / s.length;
}
/** least-squares slope in kg/week over the last N days */
export function weightTrend(days = 21) {
  const t = todayKey();
  const s = weightSeries().filter(p => daysBetween(p.k, t) < days);
  if (s.length < 4) return null;
  const xs = s.map(p => daysBetween(s[0].k, p.k)), ys = s.map(p => p.v);
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  if (!den) return null;
  return { perWeek: (num / den) * 7, span: xs[n - 1], n };
}

/** Current body weight: 7-day average of logged weights, else the profile's start weight. */
export function currentWeight() { return avgWeightAround(todayKey(), 7) || store.s.profile.startWeight; }
/** Energy plan from the profile (see energy.js). `over` overrides profile fields. */
export function energyPlan(over = {}) { return computePlan({ ...store.s.profile, weight: currentWeight(), ...over }); }
/** Has the user logged anything yet? (decides whether to show first-run setup) */
export function isFreshAccount() {
  const s = store.s;
  return !s.workouts.length && !Object.values(s.food).some(a => a?.length) && !Object.values(s.days).some(d => d && (d.weight || d.water || d.steps));
}

export function bmr() {
  const p = store.s.profile;
  if (p.job) return energyPlan().bmr;
  const w = currentWeight();
  return Math.round(10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'female' ? -161 : 5));
}
export function tdee() { return store.s.profile.job ? energyPlan().tdee : Math.round(bmr() * (store.s.profile.activity || 1.55)); }

export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
