// Recalibrate (monthly check-in): re-ask the setup questions + how the last weeks went, combine the answers with
// the user's own logs (weight trend, food, workouts, lift progress) and propose food + training changes to accept.
import {
  store, save, todayKey, addDays, daysBetween, weightTrend, weightSeries, avgWeightAround, waistSeries,
  foodOn, totals, exerciseHistory, dayType, dayTypeInfo, isWeighted
} from './store.js';
import { ui, A, C, view, go, render } from './core.js';
import { esc, icon, toast, fmt, num } from './ui.js';
import { D, planOf, stepError, stepLife, stepTrain, stepGoal, refreshGoal, workoutCard, field, breakdown } from './views-setup.js';
import { PACES, KCAL_PER_KG, sportById } from './energy.js';
import { applyProgramme } from './views-train.js';
import { programmeLabel } from './programmes.js';
import { EX } from './data-exercises.js';
import { noteCheckin } from './diet.js';

const STEPS = ['Check-in', 'Daily life', 'Training', 'Goal', 'Review'];
const WINDOW = 28;   // days of logs analysed

// ---------------------------------------------------------------- questions
const QUESTIONS = [
  { k: 'hunger', q: 'How hungry have you been?', opts: [['low', 'Rarely hungry'], ['ok', 'Manageable'], ['high', 'Hungry most of the day']] },
  { k: 'energy', q: 'Energy and mood?', opts: [['low', 'Low'], ['ok', 'OK'], ['good', 'Good']] },
  { k: 'feel', q: 'Workouts lately felt…', opts: [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard'], ['missed', 'Missed a lot']] },
  { k: 'recovery', q: 'Recovery between sessions?', opts: [['fresh', 'Fresh by next session'], ['sore', 'Still sore / achy joints']] },
  { k: 'sleep', q: 'Sleep on most nights?', opts: [['short', 'Under 6 h'], ['mid', '6–7 h'], ['good', '7 h or more']] },
  { k: 'adherence', q: 'How closely did you hit your calories?', opts: [['rarely', 'Rarely'], ['most', 'Most days'], ['nearly', 'Nearly every day']] }
];
const RC = () => (ui.rc = ui.rc || { waist: waistSeries().slice(-1)[0]?.v ?? null });
const lastCal = () => store.s.profile.lastCalibrated || store.s.profile.setupDone || store.s.profile.startDate || todayKey();

// ---------------------------------------------------------------- your data
export function analyse() {
  const t = todayKey(), s = store.s;
  const days = [...Array(WINDOW)].map((_, i) => addDays(t, -i - 1));
  const logged = days.filter(k => foodOn(k).length >= 2);
  const tot = logged.map(k => totals(foodOn(k)));
  const avgKcal = tot.length ? tot.reduce((a, x) => a + x.kcal, 0) / tot.length : null;
  const avgProt = tot.length ? tot.reduce((a, x) => a + x.p, 0) / tot.length : null;
  const trend = weightTrend(WINDOW);
  const weighIns = weightSeries().filter(p => daysBetween(p.k, t) < WINDOW).length;
  const start = s.profile.startDate || t;
  const planned = [t, ...days].filter(k => k >= start && dayTypeInfo(dayType(k)).kind === 'lift' && k !== t).length;
  const done = s.workouts.filter(w => daysBetween(w.date, t) >= 0 && daysBetween(w.date, t) < WINDOW).length;
  const adherence = planned ? Math.min(1, done / planned) : null;

  // lift progress: best of the last 2 weeks vs the 2–6 weeks before
  const ids = [...new Set(Object.values(s.templates).flatMap(tp => tp.exercises.filter(e => !e.optional).map(e => e.id)))];
  const prog = { up: 0, flat: 0, down: 0, n: 0 };
  for (const id of ids) {
    const h = exerciseHistory(id); if (!h.length) continue;
    const score = x => (isWeighted(EX[id]) ? x.e1rm : 0) || x.reps;
    const recent = h.filter(x => daysBetween(x.date, t) <= 14), before = h.filter(x => daysBetween(x.date, t) > 14 && daysBetween(x.date, t) <= 42);
    if (!recent.length || !before.length) continue;
    const a = Math.max(...recent.map(score)), b = Math.max(...before.map(score));
    prog.n++; if (a > b * 1.01) prog.up++; else if (a < b * 0.97) prog.down++; else prog.flat++;
  }
  // observed maintenance = average intake − energy stored/lost in the weight change (Hall 2008)
  let obs = null;
  if (logged.length >= 10 && trend && weighIns >= 6 && trend.span >= 14) obs = Math.round(avgKcal - trend.perWeek * KCAL_PER_KG / 7);
  return { logged: logged.length, avgKcal, avgProt, trend, weighIns, planned, done, adherence, prog, obs };
}

/** Everything the review step shows: new food plan + training suggestions. */
function recalibrate() {
  const d = D(), rc = RC(), A0 = analyse(), p = store.s.profile;
  const foodWhy = [];
  // 1) pace: back off if the cut is hurting (hunger, energy, sleep)
  const baseGoal = planOf({ ...d, tdeeOffset: 0 }).goal;
  let pace = d.pace;
  if (baseGoal === 'lose' && (rc.hunger === 'high' || rc.energy === 'low') && pace !== 'gentle') {
    const order = PACES.lose.map(x => x.id); pace = order[Math.max(0, order.indexOf(pace) - 1)];
    foodWhy.push(`You've been ${rc.hunger === 'high' ? 'very hungry' : 'low on energy'}, so the pace steps down to “${PACES.lose.find(x => x.id === pace).label}” — slower loss keeps training quality and makes it easier to stick with.`);
  }
  if (baseGoal === 'gain' && rc.hunger === 'low' && rc.adherence !== 'nearly') foodWhy.push('Hard to eat enough? Add calorie-dense foods (nuts, olive oil, milk, rice) rather than bigger plates.');
  // 2) maintenance: blend the formula with what your logs show
  const formula = planOf({ ...d, pace, tdeeOffset: 0 });
  const keep = Math.round(Number(p.tdeeOffset) || 0);   // learned by the weekly auto-diet update
  let offset = keep;
  if (A0.obs != null) {
    const trust = { nearly: 1, most: 0.7, rarely: 0.2 }[rc.adherence] ?? 0.5;
    const conf = Math.min(0.8, (A0.logged / 21) * trust);
    const gap = A0.obs - formula.tdee;
    if (Math.abs(gap) > formula.tdee * 0.35) foodWhy.push(`Your logs suggest maintenance ≈ ${fmt(A0.obs)} kcal, which is too far from the estimate (${fmt(formula.tdee)}) to trust — usually missed entries. Using the estimate.`);
    else if (conf < 0.3) foodWhy.push(`Logs suggest maintenance ≈ ${fmt(A0.obs)} kcal, but calories were hit only rarely, so the estimate (${fmt(formula.tdee)}) is kept.`);
    else {
      offset = Math.round(gap * conf / 10) * 10;
      foodWhy.push(`Real-world maintenance from your logs: ≈ ${fmt(A0.obs)} kcal (avg intake ${fmt(A0.avgKcal)} kcal, weight ${A0.trend.perWeek > 0 ? '+' : '−'}${num(Math.abs(A0.trend.perWeek), 2)} kg/week over ${A0.logged} logged days). Blended ${Math.round(conf * 100)} % with the formula (${fmt(formula.tdee)}) → ${offset >= 0 ? '+' : '−'}${fmt(Math.abs(offset))} kcal.`);
    }
  } else foodWhy.push(`Not enough data yet to learn your real maintenance (needs 10+ days of food logs and 2+ weeks of weigh-ins in the last 4 weeks; you have ${A0.logged} days and ${A0.weighIns} weigh-ins). ${keep ? `Keeping the ${keep > 0 ? '+' : '−'}${fmt(Math.abs(keep))} kcal correction from the weekly updates.` : 'Using the formula.'}`);
  const plan = planOf({ ...d, pace, tdeeOffset: offset });
  if (A0.avgProt != null && A0.avgProt < plan.targets.protein * 0.8) foodWhy.push(`You averaged ${Math.round(A0.avgProt)} g protein vs ${plan.targets.protein} g — add a protein food to two meals (eggs, chicken, tofu, Greek yoghurt, whey).`);
  if (rc.sleep === 'short') foodWhy.push('Under 6 h sleep raises hunger and makes more of the weight you lose come from muscle — aim for 7+ h (AASM).');

  // 3) training suggestions (each can be unticked)
  const tr = [];
  const changedProg = d.lifting.days > 0 && d.equipment && (d.equipment !== p.equipment || d.focus !== p.focus);
  if (changedProg) tr.push({ id: 'prog', title: `Switch to ${programmeLabel(d.equipment, d.focus)}`, text: 'Rebuilds workouts A, B and C (history kept; undo in Train → Workouts).', run: () => applyProgramme(d.equipment, d.focus) });
  const fatigued = rc.feel === 'hard' || rc.recovery === 'sore' || (A0.prog.n >= 3 && A0.prog.down >= 2 && A0.prog.down > A0.prog.up && !['easy', 'missed'].includes(rc.feel)) || (rc.sleep === 'short' && rc.energy === 'low');
  if (fatigued) tr.push({
    id: 'deload', title: 'Take a deload week', text: `${[rc.feel === 'hard' && 'workouts feel too hard', rc.recovery === 'sore' && 'soreness is lingering', A0.prog.down >= 2 && `${A0.prog.down} lifts went down`, rc.sleep === 'short' && 'sleep is short'].filter(Boolean).join(', ')}. For 7 days the app halves your sets and suggests ~10 % lighter weights, then you're back to normal — the standard way to clear fatigue (Bell et al. 2023).`,
    run: () => { store.s.deload = { from: todayKey(), until: addDays(todayKey(), 7) }; }
  });
  if (rc.feel === 'missed' || (A0.adherence != null && A0.planned >= 4 && A0.adherence < 0.6)) tr.push({
    id: 'trim', title: 'Make sessions shorter', text: `You did ${A0.done} of ${A0.planned} planned workouts. Optional add-ons are switched off and 4-set exercises drop to 3, so a session fits in ~40–45 min. Consistency beats perfect sessions.${d.lifting.days > 2 ? ' You can also lower your sessions per week on the Training step.' : ''}`,
    run: () => { store.s.settings.showOptional = false; for (const id of ['A', 'B', 'C']) store.s.templates[id]?.exercises.forEach(e => { if (e.sets > 3) e.sets = 3; }); }
  });
  const consistent = A0.adherence == null || A0.adherence >= 0.75;
  const stalled = A0.prog.n >= 3 && A0.prog.up === 0;
  if (!fatigued && consistent && rc.recovery !== 'sore' && (rc.feel === 'easy' || (stalled && plan.goal !== 'lose' && rc.feel === 'right'))) tr.push({
    id: 'volume', title: 'Add a set to your main lifts', text: `${rc.feel === 'easy' ? 'Training feels easy and you\'re recovering well' : `No lift improved in the last 2 weeks (${A0.prog.flat} flat)`} — +1 set on the first two exercises of each workout (max 5). More weekly sets → more growth, up to ~10–20 per muscle (Schoenfeld 2017).`,
    run: () => { for (const id of ['A', 'B', 'C']) store.s.templates[id]?.exercises.filter(e => !e.optional).slice(0, 2).forEach(e => { if (EX[e.id]?.type !== 'time') e.sets = Math.min(5, e.sets + 1); }); }
  });
  const info = [];
  if (plan.goal === 'lose' && !fatigued && A0.prog.n >= 3) {
    if (A0.prog.down > 0) info.push(`${A0.prog.down} lift${A0.prog.down > 1 ? 's' : ''} dipped a little — common in a calorie deficit. If it keeps happening next check-in, choose a slower pace or take a deload.`);
    else if (stalled) info.push('Lifts are holding steady while you lose weight — that\'s a win on a cut. Keep the same plan.');
  }
  if (A0.prog.up >= 2 && !fatigued) info.push(`${A0.prog.up} lift${A0.prog.up > 1 ? 's are' : ' is'} still going up — keep the current programme and progression.`);
  if (!tr.length && !info.length) info.push('No training changes needed — keep progressing your lifts.');
  return { A0, plan, pace, offset, foodWhy, tr, info, changedProg };
}

// ---------------------------------------------------------------- view
view('recal', r => {
  const d = D(); RC();
  let i = Math.max(0, Math.min(STEPS.length - 1, Number(r.params.step) || 0));
  for (let j = 0; j < i; j++) if (recalError(j)) { i = j; break; }
  const body = [stepCheckin, stepLife, stepTrain, stepGoal, stepReview][i](d);
  return {
    title: 'Recalibrate', back: i ? null : 'more', tab: 'more', bare: true,
    html: `<div class="setup">
      <div class="sprog"><div class="sdots">${STEPS.map((_, j) => `<span class="sdot ${j < i ? 'done' : j === i ? 'on' : ''}"></span>`).join('')}</div><span class="muted small">Step ${i + 1} of ${STEPS.length} · ${STEPS[i]}</span></div>
      ${body}
      <div class="setup-nav">
        ${i ? `<button class="btn ghost" data-a="recal-go" data-step="${i - 1}">${icon('left', 18)} Back</button>` : ''}
        ${i < STEPS.length - 1 ? `<button class="btn primary grow" data-a="recal-next" data-step="${i}">Next ${icon('right', 18)}</button>`
        : `<button class="btn primary grow" data-a="recal-apply">${icon('check', 18)} Apply changes</button>`}
      </div></div>`,
    mount: m => { if (i === 3) refreshGoal(m); }
  };
});
function recalError(i) {
  const d = D(), rc = RC();
  if (i === 0) {
    const e = stepError(0, d); if (e) return e;
    const miss = QUESTIONS.find(q => !rc[q.k]); if (miss) return `Answer: ${miss.q}`;
    if (rc.waist != null && rc.waist !== '' && !(rc.waist >= 40 && rc.waist <= 200)) return 'Waist should be in cm (40–200), or leave it empty';
  }
  return stepError(i, d);
}

function stepCheckin(d) {
  const rc = RC(), since = daysBetween(lastCal(), todayKey());
  return `<div class="card"><h2 class="setup-h">${icon('scale', 20)} Check-in</h2>
    <p class="muted small">${since > 0 ? `${since} days since your ${store.s.profile.lastCalibrated ? 'last recalibration' : 'setup'}. ` : ''}Your answers plus the last 4 weeks of logs decide what changes.</p>
    <div class="grid2 mt-s">${field('weight', 'Weight now', { unit: 'kg' })}
      <div><label class="label" for="rc-waist">Waist (optional)</label><div class="unitfield"><input class="input" id="rc-waist" type="number" step="0.5" inputmode="decimal" placeholder="at the navel" value="${esc(rc.waist ?? '')}" data-i="rc" data-k="waist"><span>cm</span></div></div>
      ${field('age', 'Age', { unit: 'yrs', mode: 'numeric', step: '1' })}${field('height', 'Height', { unit: 'cm' })}</div></div>
  <div class="card"><h2 class="setup-h">How did the last few weeks go?</h2>
    ${QUESTIONS.map(q => `<label class="label">${q.q}</label><div class="chips wrap">${q.opts.map(([v, l]) => `<button class="chip ${rc[q.k] === v ? 'on' : ''}" data-a="rc-ans" data-k="${q.k}" data-v="${v}">${l}</button>`).join('')}</div>`).join('')}
  </div>`;
}

function stepReview(d) {
  const R = recalibrate(), T0 = store.s.targets, T = R.plan.targets, A0 = R.A0, off = ui.rcOff || (ui.rcOff = new Set());
  const delta = (a, b, u = '') => { const x = Math.round(b - a); return x ? `<span class="${x > 0 ? 'up' : 'down'}">${x > 0 ? '+' : '−'}${fmt(Math.abs(x))}${u}</span>` : '<span class="muted">same</span>'; };
  const row = (l, a, b, u) => `<div class="cmp"><span>${l}</span><span class="tnum muted">${fmt(a)}${u}</span><span class="tnum">→ <b>${fmt(b)}${u}</b></span>${delta(a, b)}</div>`;
  const adh = A0.adherence == null ? '–' : `${A0.done}/${A0.planned}`;
  return `<div class="card"><h3>${icon('chart', 18)} Your last 4 weeks</h3>
      <div class="stats4 mt-s">
        <div><span class="muted tiny">Weight trend</span><b class="tnum">${A0.trend ? `${A0.trend.perWeek > 0 ? '+' : A0.trend.perWeek < 0 ? '−' : ''}${num(Math.abs(A0.trend.perWeek), 2)}` : '–'}</b><small class="muted">kg/week</small></div>
        <div><span class="muted tiny">Food logged</span><b class="tnum">${A0.logged}/${WINDOW}</b><small class="muted">${A0.avgKcal ? fmt(A0.avgKcal) + ' kcal avg' : 'days'}</small></div>
        <div><span class="muted tiny">Workouts</span><b class="tnum">${adh}</b><small class="muted">done/planned</small></div>
        <div><span class="muted tiny">Lifts</span><b class="tnum">${A0.prog.n ? `${A0.prog.up}↑ ${A0.prog.down}↓` : '–'}</b><small class="muted">${A0.prog.n ? `${A0.prog.flat} flat` : 'not enough yet'}</small></div>
      </div></div>
    <div class="card"><h3>${icon('flame', 18)} Food</h3>
      <div class="cmps mt-s">${row('Calories', T0.kcal, T.kcal, '')}${row('Protein', T0.protein, T.protein, ' g')}${row('Carbs', T0.carbs, T.carbs, ' g')}${row('Fat', T0.fat, T.fat, ' g')}${row('Fibre', T0.fibre, T.fibre, ' g')}${row('Water', T0.water, T.water, ' ml')}</div>
      <ul class="why">${R.foodWhy.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
      ${R.plan.warnings.map(w => `<div class="hint warn">${icon('info', 16)}<span>${esc(w)}</span></div>`).join('')}
      <details class="mt-s"><summary class="muted small">Full calculation</summary>${breakdown(R.plan)}</details></div>
    <div class="card"><h3>${icon('dumbbell', 18)} Training</h3>
      ${R.tr.map(x => `<button class="sugg ${off.has(x.id) ? '' : 'on'}" data-a="rc-toggle" data-id="${x.id}"><span class="cb">${icon('check', 14)}</span><span class="grow"><b>${esc(x.title)}</b><span class="muted small">${esc(x.text)}</span></span></button>`).join('')}
      ${R.info.map(t => `<div class="hint ok">${icon('check', 16)}<span>${esc(t)}</span></div>`).join('')}
      ${R.tr.length ? '<p class="muted tiny mt-s">Tap a suggestion to skip it.</p>' : ''}</div>
    ${R.changedProg ? workoutCard(d) : ''}`;
}

// ---------------------------------------------------------------- actions
A['recal-open'] = () => { ui.sd = null; ui.rc = null; ui.rcOff = null; go('recal?step=0'); };
A['rc-ans'] = dd => { RC()[dd.k] = dd.v; render(); };
C.rc = el => { RC()[el.dataset.k] = el.value === '' ? null : Number(el.value); };
A['rc-toggle'] = dd => { const s = ui.rcOff || (ui.rcOff = new Set()); s.has(dd.id) ? s.delete(dd.id) : s.add(dd.id); render(); };
A['recal-go'] = dd => go(`recal?step=${dd.step}`);
A['recal-next'] = dd => {
  const i = Number(dd.step), d = D();
  document.querySelectorAll('[data-i="sd"]').forEach(el => C.sd(el));
  document.querySelectorAll('[data-i="rc"]').forEach(el => C.rc(el));
  const err = recalError(i); if (err) return toast(err);
  if (i === 2 && d.targetWeight == null) d.targetWeight = Number(d.weight);
  go(`recal?step=${i + 1}`);
};
A['recal-apply'] = () => {
  for (let i = 0; i < 4; i++) { const e = recalError(i); if (e) { toast(e); return go(`recal?step=${i}`); } }
  const d = D(), rc = RC(), R = recalibrate(), p = store.s.profile, t = todayKey(), off = ui.rcOff || new Set();
  const before = { kcal: store.s.targets.kcal, protein: store.s.targets.protein };
  const beforeT = { ...store.s.targets }, beforeOff = Math.round(Number(p.tdeeOffset) || 0), beforePace = p.pace;
  Object.assign(p, {
    name: d.name.trim(), age: Number(d.age), height: Number(d.height), bodyFat: d.bodyFat || null,
    job: d.job, lifting: { ...d.lifting }, sports: d.sports.map(s => ({ ...s })),
    targetWeight: Number(d.targetWeight), pace: R.pace, tdeeOffset: R.offset,
    sport: d.sports.length ? sportById(d.sports[0].id)?.label || '' : '',
    activity: +(R.plan.tdee / R.plan.bmr).toFixed(2), lastCalibrated: t, setupDone: p.setupDone || t
  });
  const day = (store.s.days[t] = store.s.days[t] || {});
  const w = Number(d.weight);
  if (Math.abs(w - (d.weight0 ?? avgWeightAround(t, 7) ?? 0)) >= 0.05 || !weightSeries().length) day.weight = w;
  if (rc.waist) day.waist = Number(rc.waist);
  Object.assign(store.s.targets, R.plan.targets);
  const applied = R.tr.filter(x => !off.has(x.id));
  applied.forEach(x => x.run());
  if (R.changedProg && !off.has('prog')) p.focusChosen = true;
  store.s.calibrations = [...(store.s.calibrations || []), {
    date: t, weight: w, waist: rc.waist || null, kcal: R.plan.targets.kcal, protein: R.plan.targets.protein,
    tdee: R.plan.tdee, offset: R.offset, answers: Object.fromEntries(QUESTIONS.map(q => [q.k, rc[q.k]])), changes: applied.map(x => x.id)
  }].slice(-24);
  noteCheckin({ kcal: beforeT.kcal, protein: beforeT.protein, carbs: beforeT.carbs, fat: beforeT.fat, fibre: beforeT.fibre, sugar: beforeT.sugar }, beforeOff, beforePace);
  ui.sd = null; ui.rc = null; ui.rcOff = null; save();
  go('today');
  toast(`Recalibrated — ${fmt(before.kcal)} → ${fmt(R.plan.targets.kcal)} kcal${applied.length ? ` · ${applied.map(x => x.id === 'deload' ? 'deload week' : x.id === 'trim' ? 'shorter sessions' : x.id === 'volume' ? '+1 set' : 'new programme').join(', ')}` : ''}`, 3500);
};

/** Today nudge: monthly check-in */
export function recalDue() {
  const p = store.s.profile;
  return !!p.setupDone && daysBetween(p.lastCalibrated || p.setupDone, todayKey()) >= 28;
}
