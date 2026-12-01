// Auto diet — the food plan updates itself from your own data.
//  • Weekly: real maintenance learned from food logs + weight trend (energy balance), or from the weight trend
//    alone when logs are thin; calories move toward your chosen pace in steps of at most 150 kcal.
//    Lift progress is checked too: on a cut, falling lifts slow the pace down.
//  • Every 6–12 weeks of cutting: a 1-week diet break at maintenance.
//  • Long term: goal reached → maintenance; a 12-month phase plan and a yearly review.
import {
  store, save, todayKey, addDays, daysBetween, weightSeries, waistSeries, avgWeightAround, foodOn, totals,
  exerciseHistory, isWeighted, energyPlan, currentWeight, dayType, dayTypeInfo
} from './store.js';
import { PACES, KCAL_PER_KG } from './energy.js';
import { EX } from './data-exercises.js';
import { computeRank } from './rank.js';

export const WINDOW = 21;        // days of data per weekly check
export const HOLD_DAYS = 14;     // first 2 weeks: water/glycogen swings, no changes
export const MIN_WEIGHINS = 6, MIN_SPAN = 10, MIN_LOGGED = 10;
export const MAX_STEP = 150, MIN_STEP = 30;   // kcal per weekly change
export const BREAK_DAYS = 7;
export const BREAK_EVERY = { fast: 6, steady: 8, gentle: 12 };   // weeks of continuous cutting before a diet break
export const MAINT_AFTER_GOAL = 8;   // weeks at maintenance after reaching a goal

export const DS = () => {
  const d = (store.s.diet = store.s.diet || {});
  if (!d.mode) d.mode = 'auto';
  if (!Array.isArray(d.log)) d.log = [];
  if (!Array.isArray(d.breaks)) d.breaks = [];
  return d;
};
const MACROS = T => ({ kcal: T.kcal, protein: T.protein, carbs: T.carbs, fat: T.fat, fibre: T.fibre, sugar: T.sugar });
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r10 = v => Math.round(v / 10) * 10;
const r5 = v => Math.round(v / 5) * 5;

/** Least-squares slope (kg/week) of [{k, v}] points. */
function slope(pts) {
  if (pts.length < 2) return null;
  const xs = pts.map(p => daysBetween(pts[0].k, p.k)), ys = pts.map(p => p.v);
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  return den ? { perWeek: (num / den) * 7, span: xs[n - 1], n } : null;
}

/** Best lift of the last 2 weeks vs the 2–6 weeks before, for every exercise trained in both. */
export function liftTrend(t = todayKey()) {
  const ids = new Set();
  for (const w of store.s.workouts) if (daysBetween(w.date, t) >= 0 && daysBetween(w.date, t) <= 42) w.exercises.forEach(x => ids.add(x.exId));
  const out = { up: 0, flat: 0, down: 0, n: 0 };
  const deloadFrom = store.s.deload?.from;
  for (const id of ids) {
    if (!EX[id] || EX[id].type === 'time') continue;
    const h = exerciseHistory(id).filter(x => x.date <= t && !(deloadFrom && x.date >= deloadFrom && x.date < store.s.deload.until));
    const score = x => (isWeighted(EX[id]) ? x.e1rm : 0) || Math.max(...x.sets.map(s => Number(s.r) || 0));
    const recent = h.filter(x => daysBetween(x.date, t) <= 14), before = h.filter(x => daysBetween(x.date, t) > 14 && daysBetween(x.date, t) <= 42);
    if (!recent.length || !before.length) continue;
    const a = Math.max(...recent.map(score)), b = Math.max(...before.map(score));
    out.n++; if (a > b * 1.01) out.up++; else if (a < b * 0.97) out.down++; else out.flat++;
  }
  return out;
}

function sessions(from, t) {
  const p = store.s.profile, start = p.startDate || from;
  let planned = 0;
  for (let k = from; k < t; k = addDays(k, 1)) if (k >= start && dayTypeInfo(dayType(k)).kind === 'lift') planned++;
  const done = store.s.workouts.filter(w => w.date >= from && w.date < t && w.templateId !== 'R').length;
  return { planned, done };
}

/** Last diet break that has ended (or null). */
const lastBreak = () => DS().breaks.filter(b => b.until <= todayKey()).sort((a, b) => a.until.localeCompare(b.until)).pop() || null;
export const breakActive = (t = todayKey()) => { const b = DS().brk; return !!b && t >= b.from && t < b.until; };

/** Weeks of continuous cutting since the phase began or the last break ended. */
export function cutWeeks(t = todayKey()) {
  const ds = DS();
  if (!ds.phase || ds.phase.goal !== 'lose') return 0;
  const lb = lastBreak();
  const from = lb && lb.until > ds.phase.from ? lb.until : ds.phase.from;
  return Math.max(0, daysBetween(from, t) / 7);
}
export const breakEvery = () => BREAK_EVERY[store.s.profile.pace] || 8;

/** Keep track of the current phase (cut / maintain / gain). */
export function syncPhase(t = todayKey()) {
  const ds = DS(), goal = energyPlan().goal;
  if (!ds.phase || ds.phase.goal !== goal) {
    if (ds.phase) ds.phases = [...(ds.phases || []), { ...ds.phase, to: t }].slice(-20);
    ds.phase = { goal, from: ds.phase ? t : (store.s.profile.setupDone || t), prev: ds.phase?.goal || null };
    return true;
  }
  return false;
}

/** Targets for a plan with calories set to `kcal` (protein & fat from the plan, carbs take the difference). */
function retarget(plan, kcal) {
  const P = plan.targets, out = { ...P };
  out.kcal = r10(kcal);
  out.carbs = Math.max(100, r5((out.kcal - P.protein * 4 - P.fat * 9) / 4));
  out.fibre = Math.round(out.kcal / 1000 * 14);
  out.sugar = r5(out.kcal * 0.10 / 4);
  return out;
}

// ====================================================================== weekly analysis
/** Everything the weekly check looks at, and what it would change. Pure — nothing is saved. */
export function analyseDiet(t = todayKey()) {
  const s = store.s, p = s.profile, ds = DS(), T = s.targets;
  const out = { t, reasons: [], notes: [], needs: [] };
  if (!p.setupDone) { out.status = 'nosetup'; return out; }
  if (breakActive(t)) { out.status = 'break'; return out; }

  const plan = energyPlan(), base = energyPlan({ tdeeOffset: 0 });
  const want = plan.goal === 'lose' ? -plan.rate : plan.goal === 'gain' ? plan.rate : 0;
  const tol = Math.max(0.1, Math.abs(want) * 0.5);
  Object.assign(out, { plan, base, want, tol, goal: plan.goal });

  // data window: last 21 days, but never before setup, the current phase or 3 days after a diet break
  const lb = lastBreak();
  const starts = [addDays(t, -WINDOW), p.setupDone, ds.phase?.from, lb ? addDays(lb.until, 3) : null].filter(Boolean).sort();
  const from = starts[starts.length - 1];
  out.from = from;
  const pts = weightSeries().filter(x => x.k >= from && x.k <= t);
  const trend = slope(pts);
  const days = []; for (let k = from; k < t; k = addDays(k, 1)) days.push(k);
  const logged = days.filter(k => foodOn(k).length >= 2 && totals(foodOn(k)).kcal >= 600);
  const avgKcal = logged.length ? logged.reduce((a, k) => a + totals(foodOn(k)).kcal, 0) / logged.length : null;
  const avgProt = logged.length ? logged.reduce((a, k) => a + totals(foodOn(k)).p, 0) / logged.length : null;
  Object.assign(out, { trend, weighIns: pts.length, nDays: days.length, logged: logged.length, avgKcal, avgProt, lifts: liftTrend(t), sess: sessions(from, t) });

  // ---- enough data?
  const sinceSetup = daysBetween(p.setupDone, t);
  if (sinceSetup < HOLD_DAYS) out.needs.push({ k: 'hold', text: `First 2 weeks are a baseline — water and glycogen swing the scale while you settle in (day ${sinceSetup + 1} of ${HOLD_DAYS}).`, ready: addDays(p.setupDone, HOLD_DAYS) });
  if (pts.length < MIN_WEIGHINS) out.needs.push({ k: 'weigh', text: `Weigh-ins: ${pts.length} of ${MIN_WEIGHINS}${from === addDays(t, -WINDOW) ? ' in the last 3 weeks' : lb && from === addDays(lb.until, 3) ? ' since your diet break' : from === p.setupDone ? ' since you set up' : ' since this phase started'} — weigh every morning.` });
  if (!trend || trend.span < MIN_SPAN) out.needs.push({ k: 'span', text: `Weigh-ins need to cover ${MIN_SPAN}+ days (now ${trend ? trend.span : 0}).`, ready: addDays(pts[0]?.k || (from > t ? from : t), MIN_SPAN) });
  if (out.needs.length) { out.status = 'learning'; return out; }

  // ---- 1) maintenance: learned from your logs (energy balance), else from the scale alone
  const oldOff = Math.round(Number(p.tdeeOffset) || 0);
  let newOff = oldOff;
  if (logged.length >= MIN_LOGGED) {
    const obs = Math.round(avgKcal - trend.perWeek * KCAL_PER_KG / 7);
    out.obs = obs;
    const plausible = obs >= plan.bmr * 1.05 && Math.abs(obs - base.tdee) <= base.tdee * 0.35;
    if (plausible) {
      // trust grows with logging completeness and with a longer weight trend; smoothed with last week's estimate
      const conf = clamp(0.5 * (logged.length / days.length) + 0.25 * Math.min(1, trend.span / WINDOW), 0.2, 0.75);
      newOff = Math.round((oldOff + conf * ((obs - base.tdee) - oldOff)) / 10) * 10;
      out.mode = 'logs'; out.conf = conf;
      out.reasons.push(`Real maintenance from your logs: you ate ${fmtK(avgKcal)} kcal/day on average (${logged.length} of ${days.length} days logged) and your weight moved ${signed(trend.perWeek)} kg/week, so you burn ≈ ${fmtK(obs)} kcal/day. The formula says ${fmtK(base.tdee)}; blending ${Math.round(conf * 100)}% toward your data → maintenance ≈ ${fmtK(base.tdee + newOff)}.`);
    } else {
      out.mode = 'weight';
      out.notes.push(`Your logs point to ≈ ${fmtK(obs)} kcal maintenance — too far from the estimate (${fmtK(base.tdee)}) to be real, usually from missed snacks/drinks or partial days. Using the scale trend only this week.`);
    }
  } else out.mode = 'weight';
  if (out.mode === 'weight') {
    const err = trend.perWeek - want;
    if (trend.span >= 14 && Math.abs(err) > tol) {
      newOff = Math.round((oldOff - clamp(err * KCAL_PER_KG / 7 * 0.5, -MAX_STEP, MAX_STEP)) / 10) * 10;
      out.reasons.push(`Weight trend ${signed(trend.perWeek)} kg/week vs your plan ${zone(want, tol)} — ${err < 0 ? (want > 0 ? 'gaining too slowly' : 'losing faster than planned') : (want < 0 ? 'losing too slowly' : 'gaining faster than planned')}. ${out.obs != null ? 'Food logs didn\'t add up' : `Food logs are thin (${logged.length}/${days.length} days)`}, so the update uses the scale alone and goes half-way.`);
    }
    else if (Math.abs(err) > tol) out.reasons.push(`Weight trend ${signed(trend.perWeek)} kg/week vs your plan ${zone(want, tol)} — waiting for 2 full weeks of weigh-ins before acting on the scale alone.`);
    if (logged.length < MIN_LOGGED) out.notes.push(`Log food on ${MIN_LOGGED}+ days in a 3-week window and the update learns your real maintenance instead of guessing from the scale.`);
  }

  // ---- 2) training: on a cut, falling lifts mean the deficit is too big for you right now
  let pace = p.pace;
  const L = out.lifts;
  if (plan.goal === 'lose' && L.n >= 3 && L.down >= 2 && L.down > L.up && trend.perWeek <= want + tol / 2) {
    const order = PACES.lose.map(x => x.id), i = order.indexOf(pace);
    if (i > 0) {
      pace = order[i - 1];
      out.reasons.push(`${L.down} of ${L.n} lifts dropped over the last 2 weeks while weight is falling on plan or faster — slowing the cut to “${PACES.lose[i - 1].label}” (${PACES.lose[i - 1].pct}%/week) to protect muscle (Helms 2014).`);
    } else out.notes.push(`${L.down} lifts dipped, but you're already at the slowest cut. Check sleep and recovery — the monthly check-in can schedule a deload.`);
  }
  if (plan.goal === 'gain' && L.n >= 3 && L.up === 0 && trend.perWeek >= want - tol) out.notes.push('Weight is going up but no lift improved in 2 weeks — more food won\'t fix that. Check sleep, effort and the programme (monthly check-in).');
  if (plan.goal !== 'gain' && L.up >= 2 && L.up > L.down) {
    const wa = waistSeries(), w0 = wa.filter(x => x.k <= from).pop() || wa[0], w1 = wa[wa.length - 1];
    if (w0 && w1 && w1.k > w0.k && w1.v < w0.v - 0.4) out.notes.push(`${L.up} lifts up and waist ${(w1.v - w0.v).toFixed(1)} cm — recomposition is working. Don't chase the scale.`);
    else out.notes.push(`${L.up} of ${L.n} lifts went up in the last 2 weeks — the food plan is supporting your training.`);
  }
  const sx = out.sess;
  if (sx.planned >= 4 && sx.done / sx.planned < 0.5) out.notes.push(`Only ${sx.done} of ${sx.planned} planned workouts done — fewer workouts burn less, which the maintenance estimate ${out.mode === 'logs' ? 'already includes' : 'will pick up next weeks'}.`);

  // ---- 3) goal reached → maintenance (the plan does this by itself when you're within 1 kg)
  const plan1 = energyPlan({ tdeeOffset: newOff, pace });
  if (ds.phase && ds.phase.goal !== 'maintain' && plan1.goal === 'maintain') out.reasons.push(`🎯 Goal reached — switching to maintenance. Calories rise in ${MAX_STEP} kcal steps (a gradual “reverse diet”), and you hold for ${MAINT_AFTER_GOAL} weeks so the new weight settles (Trexler 2014). Then pick your next goal in the monthly check-in.`);

  // ---- 4) the new targets (calorie change capped per week)
  const wanted = plan1.targets.kcal, delta = wanted - T.kcal;
  let step = Math.abs(delta) < MIN_STEP ? 0 : clamp(delta, -MAX_STEP, MAX_STEP);
  const liftsFalling = L.n >= 3 && L.down >= 2 && L.down > L.up;
  if (step < 0 && plan.goal === 'lose' && liftsFalling) {
    out.notes.push(`Weight is coming down slower than planned, but ${L.down} lifts dropped — so calories are not cut further this week. Slow loss plus weaker lifts usually means poor recovery (sleep, stress, too much volume), not too much food.`);
    step = 0;
  }
  plan1.warnings.filter(w => /^Raised to|below your BMR/.test(w)).forEach(w => out.notes.push(w));
  const nextT = retarget(plan1, T.kcal + step);
  if (Math.abs(step) < Math.abs(delta) && step) out.notes.push(`Full change would be ${delta > 0 ? '+' : '−'}${fmtK(Math.abs(delta))} kcal; moving ${fmtK(Math.abs(step))} this week and the rest over the next weeks so hunger and training adapt.`);
  if (!step && Math.abs(delta) < MIN_STEP && !out.reasons.some(r => r.startsWith('🎯')))
    out.reasons.push(Math.abs(trend.perWeek - want) <= tol ? `On track: ${signed(trend.perWeek)} kg/week is inside your plan (${zone(want, tol)}). Calories stay at ${fmtK(T.kcal)}.` : `The change works out under ${MIN_STEP} kcal, so calories stay at ${fmtK(T.kcal)}.`);
  const protChange = Math.abs(nextT.protein - T.protein) >= 5;
  if (protChange) out.reasons.push(`Protein ${T.protein} → ${nextT.protein} g to match your current weight (${plan1.gPerKg} g/kg).`);
  if (avgProt != null && avgProt < nextT.protein * 0.8) out.notes.push(`You averaged ${Math.round(avgProt)} g protein vs ${nextT.protein} g — add a protein food to two meals.`);

  Object.assign(out, { newOff, oldOff, pace, plan1, delta, step, next: nextT, wanted });
  out.status = step || protChange || pace !== p.pace ? 'adjust' : 'hold';

  // ---- 5) diet break due? (cuts only)
  // …unless the goal is ≤ 2 weeks away — finishing beats pausing
  const weeksLeft = plan1.rate ? (currentWeight() - plan1.goalKg) / plan1.rate : 0;
  if (plan.goal === 'lose' && plan1.goal === 'lose' && cutWeeks(t) >= breakEvery() && weeksLeft > 2) out.breakDue = true;
  return out;
}
const fmtK = n => Math.round(Number(n) || 0).toLocaleString('en-US');
const signed = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`;
const zone = (want, tol) => want ? `${signed(want - tol)} to ${signed(want + tol)} kg/week` : `0 ± ${tol.toFixed(1)} kg/week`;

// ====================================================================== applying
function logEntry(kind, before, extra = {}) {
  const ds = DS(), T = store.s.targets, p = store.s.profile;
  const e = { id: Date.now().toString(36), date: todayKey(), kind, from: before.T, to: MACROS(T), prevOffset: before.off, offset: Math.round(Number(p.tdeeOffset) || 0), prevPace: before.pace, pace: p.pace, ...extra };
  ds.log = [...ds.log, e].slice(-120);
  ds.seen = null;
  return e;
}
const snapshot = () => ({ T: MACROS(store.s.targets), off: Math.round(Number(store.s.profile.tdeeOffset) || 0), pace: store.s.profile.pace });
const statsOf = R => ({ trend: R.trend ? +R.trend.perWeek.toFixed(3) : null, want: R.want, avgKcal: R.avgKcal ? Math.round(R.avgKcal) : null, logged: R.logged, nDays: R.nDays, obs: R.obs ?? null, mode: R.mode, lifts: R.lifts, weighIns: R.weighIns, sess: R.sess });

/** Apply a weekly analysis. */
export function applyWeekly(R) {
  const before = snapshot(), p = store.s.profile;
  p.tdeeOffset = R.newOff;
  if (R.pace && R.pace !== p.pace) p.pace = R.pace;
  Object.assign(store.s.targets, R.next);
  p.activity = R.plan1.effPal;
  return logEntry('weekly', before, { reasons: R.reasons, notes: R.notes, stats: statsOf(R) });
}

export function startBreak(t = todayKey(), why = '') {
  const ds = DS(), before = snapshot();
  const kg = currentWeight();
  const maint = energyPlan({ targetWeight: kg });   // same person at maintenance
  ds.brk = { from: t, until: addDays(t, BREAK_DAYS), prev: MACROS(store.s.targets) };
  Object.assign(store.s.targets, retarget(maint, maint.targets.kcal));
  return logEntry('break', before, { reasons: [why || `Diet break: ${BREAK_DAYS} days at maintenance (${fmtK(maint.targets.kcal)} kcal) after ${Math.floor(cutWeeks(t))} weeks of cutting. It restores training energy and makes the next weeks of dieting easier to stick with (Byrne 2018; Peos 2021). Expect +0.5–1 kg on the scale — that's glycogen and water, not fat.`] });
}
export function endBreak(t = todayKey(), early = false) {
  const ds = DS(), b = ds.brk; if (!b) return null;
  const before = snapshot();
  Object.assign(store.s.targets, b.prev);
  const cancelled = early && daysBetween(b.from, t) < 2;   // ended the same/next day → as if it never happened
  if (!cancelled) ds.breaks = [...ds.breaks, { from: b.from, until: early ? t : b.until }].slice(-30);
  ds.brk = null;
  if (!cancelled) ds.last = t;
  return logEntry('break-end', before, { reasons: [cancelled ? `Diet break cancelled — back to ${fmtK(b.prev.kcal)} kcal.` : `Diet break ${early ? 'ended early' : 'over'} — back to ${fmtK(b.prev.kcal)} kcal. The weekly update ignores the next few days while water weight settles.`] });
}

/** Undo the latest change (weekly update or diet break start). */
export function undoLast() {
  const ds = DS(), e = [...ds.log].reverse().find(x => !x.undone && x.kind !== 'undo');
  if (!e || !['weekly', 'break', 'checkin'].includes(e.kind)) return null;
  Object.assign(store.s.targets, e.from);
  store.s.profile.tdeeOffset = e.prevOffset;
  if (e.prevPace) store.s.profile.pace = e.prevPace;
  if (e.kind === 'break') ds.brk = null;
  e.undone = true;
  return e;
}

/**
 * Run the scheduled checks (call on open / when the app comes back). Returns the log entry if something changed.
 * Weekly in "auto" mode; in "ask" mode the change waits as `pending` until accepted.
 */
export function runScheduled(t = todayKey()) {
  const ds = DS(), p = store.s.profile;
  if (!p.setupDone || ds.mode === 'off') return null;
  let changed = syncPhase(t), entry = null;
  if (ds.brk && t >= ds.brk.until) { entry = endBreak(t); changed = true; }
  if (!breakActive(t) && (!ds.last || daysBetween(ds.last, t) >= 7)) {
    const R = analyseDiet(t);
    if (R.status === 'adjust' || R.status === 'hold') {
      ds.last = t;
      changed = true;
      if (R.breakDue && ds.mode === 'auto') entry = startBreak(t);
      else if (R.status === 'adjust') {
        if (ds.mode === 'auto') entry = applyWeekly(R);
        else ds.pending = { date: t, from: MACROS(store.s.targets), to: R.next, reasons: R.reasons, notes: R.notes, breakDue: !!R.breakDue };
      } else {
        const before = snapshot();
        p.tdeeOffset = R.newOff;
        entry = logEntry('hold', before, { reasons: R.reasons, notes: R.notes, stats: statsOf(R) });
        if (R.breakDue) ds.pending = { date: t, breakOnly: true, breakDue: true, from: MACROS(store.s.targets), reasons: [], notes: [] };
      }
    }
  }
  if (changed) save();
  return entry;
}

/** Recalibration (monthly check-in) applied: log it and restart the weekly clock. */
export function noteCheckin(beforeT, beforeOff, beforePace) {
  const ds = DS();
  ds.last = todayKey(); ds.pending = null;
  syncPhase();
  return logEntry('checkin', { T: beforeT, off: beforeOff, pace: beforePace }, { reasons: ['Monthly check-in: targets recalculated from your answers and the last 4 weeks of logs.'] });
}

export function nextCheckDate(t = todayKey()) {
  const ds = DS();
  if (ds.brk) return ds.brk.until;
  return ds.last ? addDays(ds.last, 7) : t;
}

// ====================================================================== long term
/**
 * 12-month projection of phases from today: cut blocks with diet breaks, maintenance after the goal, then recomp.
 * Weekly rate is a % of body weight, so it shrinks as weight comes down.
 */
export function projectYear(t = todayKey()) {
  const p = store.s.profile, plan = energyPlan();
  let w = currentWeight() || p.startWeight, goalKg = Number(p.targetWeight) || w;
  const segs = [], push = (kind, from, to) => { const last = segs[segs.length - 1]; if (last && last.kind === kind) { last.weeks++; last.toW = to; } else segs.push({ kind, weeks: 1, fromW: from, toW: to }); };
  const pct = (plan.pace?.pct || 0) / 100;
  let cutRun = Math.floor(cutWeeks(t)), reached = plan.goal === 'maintain', maintLeft = MAINT_AFTER_GOAL;
  const every = breakEvery();
  let wk = 0;
  if (breakActive(t)) { const left = Math.ceil(daysBetween(t, DS().brk.until) / 7); for (let i = 0; i < left; i++, wk++) push('break', w, w); cutRun = 0; }
  for (; wk < 52; wk++) {
    if (!reached && plan.goal === 'lose') {
      const weeksLeft = pct ? (w - goalKg) / (w * pct) : 0;
      if (cutRun >= every && weeksLeft > 2) { push('break', w, w); cutRun = 0; continue; }
      const nw = Math.max(goalKg, w - w * pct); push('cut', w, nw); w = nw; cutRun++;
      if (w <= goalKg + 0.05) reached = true;
    } else if (!reached && plan.goal === 'gain') {
      const nw = Math.min(goalKg, w + w * pct); push('gain', w, nw); w = nw;
      if (w >= goalKg - 0.05) reached = true;
    } else if (maintLeft > 0 && plan.goal !== 'maintain') { push('maint', w, w); maintLeft--; }
    else push('recomp', w, w);
  }
  let k = t;
  for (const s of segs) { s.from = k; k = addDays(k, s.weeks * 7); s.to = k; }
  return { segs, goalKg, start: currentWeight(), reachBy: segs.find(s => s.kind === 'maint' || s.kind === 'recomp')?.from || null };
}

/** Yearly review: the last 12 months (or since you started). */
export function yearReview(t = todayKey()) {
  const s = store.s, p = s.profile, start = p.startDate || p.setupDone || t;
  const from = [addDays(t, -365), start].sort().pop();
  const ws = weightSeries().filter(x => x.k >= from);
  const w0 = ws.length ? (avgWeightAround(addDays(ws[0].k, 6), 7) || ws[0].v) : null, w1 = currentWeight();
  const wa = waistSeries().filter(x => x.k >= from);
  const wos = s.workouts.filter(w => w.date >= from);
  const fdays = Object.keys(s.food).filter(k => k >= from && k < t && foodOn(k).length >= 2);
  const log = DS().log.filter(e => e.date >= from && !e.undone);
  const firstT = log.find(e => e.from)?.from?.kcal ?? s.targets.kcal;
  const rp0 = s.workouts.some(w => w.date <= addDays(from, 28)) ? computeRank(addDays(from, 28)).overall : 0, rp1 = wos.length ? computeRank(t).overall : 0;
  return {
    from, days: daysBetween(from, t), full: daysBetween(from, t) >= 360,
    weight: w0 != null && w1 ? { from: w0, to: w1 } : null,
    waist: wa.length >= 2 ? { from: wa[0].v, to: wa[wa.length - 1].v } : null,
    workouts: wos.length, foodDays: fdays.length,
    avgKcal: fdays.length ? Math.round(fdays.reduce((a, k) => a + totals(foodOn(k)).kcal, 0) / fdays.length) : null,
    kcal: { from: firstT, to: s.targets.kcal },
    updates: log.filter(e => e.kind === 'weekly').length, holds: log.filter(e => e.kind === 'hold').length,
    breaks: DS().breaks.filter(b => b.from >= from).length + (DS().brk ? 1 : 0),
    rp: { from: rp0, to: rp1 }
  };
}
export const yearDue = (t = todayKey()) => {
  const p = store.s.profile, start = p.startDate || p.setupDone;
  if (!start || daysBetween(start, t) < 365) return false;
  const seen = DS().yearSeen;
  return !seen || daysBetween(seen, t) >= 330;
};

export const DIET_SOURCES = [
  ['Energy balance', 'de Jonge et al. 2007, Am J Clin Nutr — intake minus the energy stored in body-weight change matches doubly-labelled-water expenditure (CALERIE)', 'https://pubmed.ncbi.nlm.nih.gov/17209180/'],
  ['7,700 kcal per kg', 'Hall 2008, Int J Obes — energy content of weight change; and Hall et al. 2011, Lancet — weight responds slowly, so adjust gradually', 'https://pubmed.ncbi.nlm.nih.gov/21872751/'],
  ['Cut pace for lifters', 'Helms, Aragon & Fitschen 2014, JISSN — 0.5–1 %/week; slower if strength drops', 'https://pubmed.ncbi.nlm.nih.gov/24864135/'],
  ['Lean-gain pace', 'Iraki et al. 2019, Sports — 0.25–0.5 %/week to limit fat gain', 'https://pubmed.ncbi.nlm.nih.gov/31247944/'],
  ['Diet breaks', 'Byrne et al. 2018, Int J Obes (MATADOR) — 2-week breaks from dieting improved fat loss', 'https://pubmed.ncbi.nlm.nih.gov/28925405/'],
  ['1-week breaks for athletes', 'Peos et al. 2021, PLoS One — a 1-week diet break improved muscle endurance during dieting; Peos et al. 2019 review: breaks every few weeks of a cut', 'https://pubmed.ncbi.nlm.nih.gov/33630880/'],
  ['Maintenance after a diet', 'Trexler, Smith-Ryan & Norton 2014, JISSN — metabolic adaptation; return calories gradually and hold before the next phase', 'https://pubmed.ncbi.nlm.nih.gov/24571926/']
];
