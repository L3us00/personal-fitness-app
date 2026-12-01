// Ranked strength score — every logged set is compared with real strength standards.
//
// 1. Each set → estimated 1RM (Epley, reps counted up to 10 only — Reynolds 2006: ≤10 reps for linear 1RM estimates),
//    or max reps for bodyweight moves (added weight converted to extra reps with the same formula).
// 2. That value is placed on Strength Level's standards for the SAME exercise, sex, bodyweight (on the day) and age:
//    Beginner / Novice / Intermediate / Advanced / Elite = stronger than 5 / 20 / 50 / 80 / 95 % of their lifters.
//    Those levels sit at 500 / 1000 / 1500 / 2000 / 2500 rating points (RP), linear in between.
// 3. Lifts older than 21 days lose 2.5 % credit per extra week, down to 70 % (detraining: Bosquet 2013).
// 4. Muscle group = its best exercise (Arms = average of best biceps and best triceps lift).
//    Overall = average of all six groups; a group with no scored lift counts as 0.
import { STANDARDS } from './data-standards.js';
import { EX } from './data-exercises.js';
import { store, avgWeightAround, daysBetween, todayKey, addDays, weekStart } from './store.js';

export const GROUPS = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'arms', label: 'Arms' },
  { id: 'legs', label: 'Legs' },
  { id: 'glutes', label: 'Glutes & hams' }
];

// exercise → { s: Strength Level standard, g: group, part (arms), bw: share of bodyweight lifted (bodyweight moves), proxy }
const M = (s, g, o = {}) => ({ s, g, ...o });
export const SCORED = {
  db_bench: M('dumbbell-bench-press', 'chest'), incline_db_press: M('incline-dumbbell-bench-press', 'chest'),
  db_floor_press: M('dumbbell-floor-press', 'chest'), db_fly: M('dumbbell-fly', 'chest'),
  pushup: M('push-ups', 'chest', { bw: 0.64 }), pushup_feet_elevated: M('decline-push-up', 'chest', { bw: 0.70 }),
  bb_bench: M('bench-press', 'chest'), machine_chest_press: M('chest-press', 'chest'), cable_fly: M('cable-fly', 'chest'),

  one_arm_row: M('dumbbell-row', 'back'), cs_db_row: M('chest-supported-dumbbell-row', 'back'),
  pullup: M('pull-ups', 'back', { bw: 1 }), chinup: M('chin-ups', 'back', { bw: 1 }),
  db_pullover: M('dumbbell-pullover', 'back'), db_shrug: M('dumbbell-shrug', 'back'),
  lat_pulldown: M('lat-pulldown', 'back'), cable_row: M('seated-cable-row', 'back'), tbar_row: M('t-bar-row', 'back'),

  db_shoulder_press: M('dumbbell-shoulder-press', 'shoulders'), arnold_press: M('arnold-press', 'shoulders'),
  lateral_raise: M('dumbbell-lateral-raise', 'shoulders'), rear_delt_fly: M('dumbbell-reverse-fly', 'shoulders'),
  pike_pushup: M('pike-push-up', 'shoulders', { bw: 0.70 }), machine_shoulder_press: M('machine-shoulder-press', 'shoulders'),
  cable_lateral_raise: M('cable-lateral-raise', 'shoulders'), cable_face_pull: M('face-pull', 'shoulders'),

  db_curl: M('dumbbell-curl', 'arms', { part: 'biceps' }), hammer_curl: M('hammer-curl', 'arms', { part: 'biceps' }),
  incline_curl: M('incline-dumbbell-curl', 'arms', { part: 'biceps' }), bb_curl: M('barbell-curl', 'arms', { part: 'biceps' }),
  oh_tri_ext: M('dumbbell-tricep-extension', 'arms', { part: 'triceps' }), skull_crusher: M('lying-dumbbell-tricep-extension', 'arms', { part: 'triceps' }),
  diamond_pushup: M('diamond-push-ups', 'arms', { part: 'triceps', bw: 0.64 }), cable_pushdown: M('tricep-pushdown', 'arms', { part: 'triceps' }),
  cable_oh_ext: M('cable-overhead-tricep-extension', 'arms', { part: 'triceps' }),

  goblet_squat: M('goblet-squat', 'legs'), bulgarian_split_squat: M('dumbbell-bulgarian-split-squat', 'legs'),
  reverse_lunge: M('dumbbell-lunge', 'legs'), db_step_up: M('dumbbell-lunge', 'legs', { proxy: 'Dumbbell Lunge' }),
  bb_squat: M('squat', 'legs'), leg_press: M('leg-press', 'legs'), leg_extension: M('leg-extension', 'legs'),

  db_rdl: M('dumbbell-romanian-deadlift', 'glutes'), single_leg_rdl: M('single-leg-romanian-deadlift', 'glutes'),
  bb_rdl: M('romanian-deadlift', 'glutes'), db_hip_thrust: M('hip-thrust', 'glutes'), bb_hip_thrust: M('hip-thrust', 'glutes'),
  glute_bridge: M('glute-bridge', 'glutes', { bw: 0.5, loaded: 'hip-thrust' }), leg_curl: M('seated-leg-curl', 'glutes'),
  hip_abduction: M('hip-abduction', 'glutes'), cable_kickback: M('cable-kickback', 'glutes')
};

export const LEVELS = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite'];
const LEVEL_PTS = [500, 1000, 1500, 2000, 2500];
const PCT = [[0, 0], [500, 5], [1000, 20], [1500, 50], [2000, 80], [2500, 95], [3000, 99]];
export const TIERS = [
  { id: 'iron', name: 'Iron', min: 0, color: '#8a8f98', means: 'below Beginner' },
  { id: 'bronze', name: 'Bronze', min: 500, color: '#c47f45', means: 'Beginner · stronger than 5%' },
  { id: 'silver', name: 'Silver', min: 1000, color: '#b8c4d0', means: 'Novice · stronger than 20%' },
  { id: 'gold', name: 'Gold', min: 1500, color: '#f0c23b', means: 'Intermediate · stronger than 50%' },
  { id: 'platinum', name: 'Platinum', min: 2000, color: '#3fd0c0', means: 'Advanced · stronger than 80%' },
  { id: 'diamond', name: 'Diamond', min: 2500, color: '#6ea8ff', means: 'Elite · stronger than 95%' },
  { id: 'champion', name: 'Champion', min: 3000, color: '#d08bff', means: 'well beyond Elite' }
];
export const REP_CAP = 10, GRACE_DAYS = 21, DECAY_WEEK = 0.025, DECAY_FLOOR = 0.7, MAX_RP = 3500;

const lerp = (x, x0, x1, y0, y1) => y0 + (y1 - y0) * (x1 === x0 ? 0 : (x - x0) / (x1 - x0));
function interp(rows, x, col) {           // rows sorted by rows[i][0]; clamped at the ends
  if (x <= rows[0][0]) return rows[0][col];
  const last = rows[rows.length - 1];
  if (x >= last[0]) return last[col];
  for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) return lerp(x, rows[i - 1][0], rows[i][0], rows[i - 1][col], rows[i][col]);
  return last[col];
}

/** The five standards (1RM kg or reps) for an exercise, sex, bodyweight and age. */
export function standardsFor(slug, sex, bw, age) {
  const S = STANDARDS[slug]?.[sex === 'female' ? 'f' : 'm'];
  if (!S) return null;
  const ageF = age ? interp(S.age, age, 1) : 1;
  return [1, 2, 3, 4, 5].map(c => interp(S.bw, bw, c) * ageF);
}

/** Rating points for a lift value against its standards. */
export function pointsFor(value, L) {
  if (!(value > 0) || !L) return 0;
  let p;
  if (value < L[0]) p = 500 * value / L[0];
  else if (value >= L[4]) p = 2500 + 500 * (value - L[4]) / Math.max(L[4] - L[3], 1e-9);
  else { let i = 0; while (value >= L[i + 1]) i++; p = lerp(value, L[i], L[i + 1], LEVEL_PTS[i], LEVEL_PTS[i + 1]); }
  return Math.min(MAX_RP, Math.round(p));
}
/** Lift value needed to reach `pts` (inverse of pointsFor). */
export function valueFor(pts, L) {
  if (pts <= 500) return L[0] * pts / 500;
  if (pts >= 2500) return L[4] + (pts - 2500) / 500 * (L[4] - L[3]);
  let i = 0; while (pts > LEVEL_PTS[i + 1]) i++;
  return lerp(pts, LEVEL_PTS[i], LEVEL_PTS[i + 1], L[i], L[i + 1]);
}

export const est1RM = (w, r) => (w > 0 && r > 0 ? (r <= 1 ? w : w * (1 + Math.min(r, REP_CAP) / 30)) : 0);

/** What a set is worth for an exercise: {slug, unit, value} or null when it can't be scored. */
export function setValue(exId, set, bw) {
  const m = SCORED[exId], ex = EX[exId];
  if (!m || !ex || ex.type !== 'reps') return null;
  const w = Number(set.w) || 0, r = Number(set.r) || 0;
  if (r <= 0) return null;
  if (m.loaded && w > 0) return { slug: m.loaded, unit: 'kg', value: est1RM(w, r) };
  if (m.bw) {   // bodyweight standard in reps; added load → extra reps of equal estimated effort
    const base = m.bw * bw;
    const eq = w > 0 ? 30 * ((base + w) / base * (1 + Math.min(r, REP_CAP) / 30) - 1) : 0;
    return { slug: m.s, unit: 'reps', value: Math.max(r, eq) };
  }
  if (w <= 0) return null;
  return { slug: m.s, unit: 'kg', value: est1RM(w, r) };
}

export const decayFactor = days => days <= GRACE_DAYS ? 1 : Math.max(DECAY_FLOOR, 1 - DECAY_WEEK * (days - GRACE_DAYS) / 7);

export function tierOf(rp) {
  let t = TIERS[0];
  for (const x of TIERS) if (rp >= x.min) t = x;
  if (t.id === 'champion') return { ...t, div: '', label: t.name, next: null, toNext: 0, frac: 1 };
  const step = 125, d = Math.min(3, Math.floor((rp - t.min) / step));   // 0 → IV … 3 → I
  const nextMin = t.min + (d + 1) * step;
  const ti = TIERS.indexOf(t);
  const nextLabel = d === 3 ? (TIERS[ti + 1].id === 'champion' ? 'Champion' : TIERS[ti + 1].name + ' IV') : `${t.name} ${['IV', 'III', 'II', 'I'][d + 1]}`;
  return { ...t, div: ['IV', 'III', 'II', 'I'][d], label: `${t.name} ${['IV', 'III', 'II', 'I'][d]}`, next: nextLabel, nextMin, toNext: nextMin - rp, frac: (rp - (nextMin - step)) / step };
}
export function percentileOf(rp) {
  for (let i = 1; i < PCT.length; i++) if (rp <= PCT[i][0]) return Math.round(lerp(rp, PCT[i - 1][0], PCT[i][0], PCT[i - 1][1], PCT[i][1]));
  return 99;
}
export function levelOf(rp) {
  if (rp < 500) return 'Below Beginner';
  if (rp >= 2500) return 'Elite';
  return LEVELS[Math.floor(rp / 500) - 1];
}

const bwCache = new Map();
function bodyweightOn(k) {
  if (bwCache.has(k)) return bwCache.get(k);
  const v = avgWeightAround(k, 14) || store.s.profile.startWeight || 70;
  bwCache.set(k, v);
  return v;
}

/**
 * Full rank as of a date. opts.exclude = workout id to leave out (to show what a session changed).
 * → { overall, groups: {id: {rp, placed, best:{exId,...}, exercises:[...], lastDate, daysSince, biceps?, triceps?}}, placed }
 */
export function computeRank(asOf = todayKey(), opts = {}) {
  bwCache.clear();
  const p = store.s.profile, sex = p.sex === 'female' ? 'female' : 'male', age = Number(p.age) || 30;
  const per = {}, lastOf = {};   // exId → best {rp, value, set, date, unit, slug, bw} · exId → last trained
  for (const w of store.s.workouts) {
    if (w.date > asOf || w.id === opts.exclude) continue;
    const days = daysBetween(w.date, asOf), f = decayFactor(days);
    const bw = bodyweightOn(w.date);
    for (const x of w.exercises) {
      if (!SCORED[x.exId]) continue;
      for (const st of x.sets) {
        if (st.done === false) continue;
        const v = setValue(x.exId, st, bw);
        if (!v) continue;
        const L = standardsFor(v.slug, sex, bw, age);
        const raw = pointsFor(v.value, L), rp = pointsFor(v.value * f, L);
        const cur = per[x.exId];
        if (!cur || rp > cur.rp) per[x.exId] = { exId: x.exId, workoutId: w.id, rp, raw, decay: f, value: v.value, unit: v.unit, slug: v.slug, set: { w: Number(st.w) || 0, r: Number(st.r) }, date: w.date, bw, L };
        if (!lastOf[x.exId] || w.date > lastOf[x.exId]) lastOf[x.exId] = w.date;
      }
    }
  }
  for (const e of Object.values(per)) e.lastDate = lastOf[e.exId];
  const groups = {};
  for (const g of GROUPS) {
    const list = Object.values(per).filter(e => SCORED[e.exId].g === g.id).sort((a, b) => b.rp - a.rp);
    const lastDate = list.reduce((m, e) => (!m || e.lastDate > m ? e.lastDate : m), null);
    let rp, best = list[0] || null, extra = {};
    if (g.id === 'arms') {
      const bi = list.find(e => SCORED[e.exId].part === 'biceps') || null, tri = list.find(e => SCORED[e.exId].part === 'triceps') || null;
      rp = Math.round(((bi?.rp || 0) + (tri?.rp || 0)) / 2);
      extra = { biceps: bi, triceps: tri };
    } else rp = best ? best.rp : 0;
    groups[g.id] = { ...g, rp, placed: list.length > 0, best, exercises: list, lastDate, daysSince: lastDate ? daysBetween(lastDate, asOf) : null, ...extra };
  }
  const vals = GROUPS.map(g => groups[g.id].rp);
  const overall = Math.round(vals.reduce((a, b) => a + b, 0) / GROUPS.length);
  return { asOf, overall, groups, placed: GROUPS.filter(g => groups[g.id].placed).length, sex, age };
}

/** Best score among `sets` of one exercise done on `date` (no decay) — for live previews while editing. */
export function scoreSets(exId, sets, date = todayKey()) {
  if (!SCORED[exId]) return null;
  const p = store.s.profile, sex = p.sex === 'female' ? 'female' : 'male', age = Number(p.age) || 30;
  const bw = avgWeightAround(date, 14) || p.startWeight || 70;
  let best = null;
  for (const st of sets) {
    const v = setValue(exId, st, bw);
    if (!v) continue;
    const L = standardsFor(v.slug, sex, bw, age), rp = pointsFor(v.value, L);
    if (!best || rp > best.rp) best = { ...v, rp, L, set: { w: Number(st.w) || 0, r: Number(st.r) } };
  }
  return best || { rp: 0, none: true };
}

/** Weekly overall rating (end of each week) for the last n weeks that have any training. */
export function rankHistory(weeks = 16) {
  if (!store.s.workouts.length) return [];
  const first = store.s.workouts.reduce((m, w) => (w.date < m ? w.date : m), todayKey());
  const t = todayKey(), out = [];
  let k = addDays(weekStart(t), 6);
  for (let i = 0; i < weeks; i++) {
    const end = k > t ? t : k;
    if (end < first) break;
    out.unshift({ k: end, v: computeRank(end).overall });
    k = addDays(k, -7);
  }
  return out;
}

/** Load (or reps) that would lift an exercise to the next division, at the same rep count. */
export function nextStep(e, sex, age) {
  if (!e) return null;
  const now = tierOf(e.raw);
  if (!now.nextMin) return null;
  const need = valueFor(now.nextMin, e.L);
  const ex = EX[e.exId];
  if (e.unit === 'reps') {
    const m = SCORED[e.exId];
    if (e.set.w > 0 && m.bw) return { text: `${Math.ceil(need)} reps (bodyweight) or more weight`, label: now.next };
    return { text: `${Math.ceil(need)} reps`, label: now.next };
  }
  const r = Math.min(Math.max(e.set.r, 1), REP_CAP);
  const inc = ex.load === 'bb' ? (store.s.settings.incBarbell || 2.5) : ex.load === 'machine' ? (store.s.settings.incMachine || 5) : (store.s.settings.increment || 2);
  const w = Math.ceil((r <= 1 ? need : need / (1 + r / 30)) / inc) * inc;
  return { text: `${fmtNum(w)} kg × ${r}`, w, r, label: now.next };
}
const fmtNum = n => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ''));

export const RANK_SOURCES = [
  ['Strength standards', 'Strength Level — 1RM and rep standards by sex, bodyweight and age from millions of logged lifts', 'https://strengthlevel.com/strength-standards'],
  ['1RM estimate', 'Reynolds, Gordon & Robergs 2006, J Strength Cond Res — use ≤10 reps for linear 1RM prediction', 'https://pubmed.ncbi.nlm.nih.gov/16937972/'],
  ['Push-up load', '"Kinetic analysis of several variations of push-ups" (ISBS) — push-up = 64% of body mass, feet elevated ≈ 70%', 'https://ojs.ub.uni-konstanz.de/cpa/article/view/4457'],
  ['Rank decay', 'Bosquet et al. 2013 meta-analysis — strength falls with longer training breaks', 'https://pubmed.ncbi.nlm.nih.gov/23347054/']
];
