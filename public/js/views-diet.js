// Auto diet screens: the diet page, plus small cards for Today, Progress and Food (engine: diet.js).
import { store, save, todayKey, addDays, daysBetween, fmtDate, MON, parseKey, weekStart, foodOn, totals, energyPlan } from './store.js';
import { A, view, render } from './core.js';
import { esc, icon, toast, lineChart, fmt, num, bar } from './ui.js';
import { PACES } from './energy.js';
import {
  DS, analyseDiet, applyWeekly, runScheduled, startBreak, endBreak, undoLast, breakActive, cutWeeks, breakEvery,
  nextCheckDate, projectYear, yearReview, yearDue, DIET_SOURCES, BREAK_DAYS, HOLD_DAYS, MAX_STEP, WINDOW, MAINT_AFTER_GOAL
} from './diet.js';

const MODES = [['auto', 'Auto'], ['ask', 'Ask me'], ['off', 'Off']];
const KIND = { weekly: 'Weekly update', hold: 'Weekly check', break: 'Diet break started', 'break-end': 'Diet break ended', checkin: 'Monthly check-in' };
const SEG = {
  cut: ['Cut', 'var(--accent)'], break: ['Diet break', 'var(--carbs)'], maint: ['Maintain', 'var(--ok)'],
  recomp: ['Recomp', 'var(--protein)'], gain: ['Lean gain', 'var(--fat)']
};
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '');
const kg2 = v => `${sgn(v)}${num(Math.abs(v), 2)}`;
const dShort = k => { const d = parseKey(k); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const latest = () => [...DS().log].reverse().find(e => !e.undone) || null;

function phaseLabel() {
  const ds = DS(), t = todayKey();
  if (breakActive(t)) return `Diet break · day ${daysBetween(ds.brk.from, t) + 1} of ${BREAK_DAYS}`;
  const g = ds.phase?.goal || energyPlan().goal, wk = ds.phase ? Math.floor(daysBetween(ds.phase.from, t) / 7) + 1 : 1;
  return `${g === 'lose' ? 'Cutting' : g === 'gain' ? 'Lean gain' : 'Maintenance'} · week ${wk}`;
}
const changeLine = (a, b) => {
  const d = b.kcal - a.kcal;
  return `<span class="tnum">${fmt(a.kcal)} → <b>${fmt(b.kcal)}</b> kcal</span>${d ? ` <span class="${d > 0 ? 'up' : 'down'} small">${sgn(d)}${fmt(Math.abs(d))}</span>` : ''}`;
};

// ====================================================================== page
view('diet', r => {
  const ds = DS(), T = store.s.targets, t = todayKey(), p = store.s.profile;
  if (!p.setupDone) return {
    title: 'Auto diet', back: r.params.from || 'more', tab: 'more',
    html: `<div class="card"><p>Auto diet needs your profile first (weight, goal, training) so it has a plan to adjust.</p><button class="btn primary full mt-s" data-a="setup-open">Set up my profile</button></div>`
  };
  const R = analyseDiet(t);
  return {
    title: 'Auto diet', back: r.params.from || 'more', tab: r.params.from === 'food' ? 'food' : r.params.from === 'progress' ? 'progress' : 'more',
    html: `${heroCard(ds, T, t)}${pendingCard(ds)}${weekCard(R, ds)}${historyChart(ds)}${breakCard(R, ds)}${yearCard()}${reviewCard()}${logCard(ds)}${howCard()}`
  };
});

function heroCard(ds, T, t) {
  const next = nextCheckDate(t), off = ds.mode === 'off';
  return `<div class="card diet-hero">
    <div class="row between center"><span class="pill ${breakActive(t) ? 'miss' : 'accent'}">${esc(phaseLabel())}</span>
      <span class="muted small">${off ? 'Paused' : breakActive(t) ? `back to diet ${dShort(ds.brk.until)}` : next <= t ? 'checks today' : `next check ${fmtDate(next)}`}</span></div>
    <div class="diet-kcal"><b class="tnum">${fmt(T.kcal)}</b><span class="muted">kcal / day</span></div>
    <div class="muted small tnum">Protein ${T.protein} g · Carbs ${T.carbs} g · Fat ${T.fat} g</div>
    <div class="seg mt">${MODES.map(([k, l]) => `<button class="${ds.mode === k ? 'on' : ''}" data-a="diet-mode" data-m="${k}">${l}</button>`).join('')}</div>
    <p class="muted tiny">${ds.mode === 'auto' ? 'Updates itself once a week from your weight, food logs and lifts. You can undo any change.' : ds.mode === 'ask' ? 'Works out the weekly change, then waits for you to accept it.' : 'No automatic changes. The analysis below still updates.'}</p></div>`;
}

function pendingCard(ds) {
  const pd = ds.pending; if (!pd) return '';
  return `<div class="card coach warn"><div class="card-h"><h3>${icon('sparkle', 18)} ${pd.breakOnly ? 'Diet break due' : 'Update ready'}</h3><span class="muted small">${fmtDate(pd.date)}</span></div>
    ${pd.breakOnly ? `<p>You've been cutting for ${Math.floor(cutWeeks())} weeks. A ${BREAK_DAYS}-day break at maintenance is due.</p>` : `<p>${changeLine(pd.from, pd.to)} · protein ${pd.from.protein} → ${pd.to.protein} g</p>`}
    <ul class="why">${pd.reasons.map(x => `<li>${esc(x)}</li>`).join('')}${pd.breakDue && !pd.breakOnly ? `<li>A ${BREAK_DAYS}-day diet break is also due.</li>` : ''}</ul>
    <div class="row gap-s wrap">${pd.breakOnly ? '' : '<button class="btn primary sm" data-a="diet-accept">Apply</button>'}${pd.breakDue ? '<button class="btn ghost sm" data-a="diet-break">Start diet break</button>' : ''}<button class="btn ghost sm" data-a="diet-skip">Skip this week</button></div></div>`;
}

function weekCard(R, ds) {
  if (R.status === 'break') {
    const b = ds.brk;
    return `<div class="card"><h3>${icon('moon', 18)} Diet break</h3><p class="muted small">Eating at maintenance until ${fmtDate(addDays(b.until, -1))}. Keep protein high and train as normal. The scale may rise 0.5–1 kg (glycogen and water); the weekly update ignores the first days after the break.</p>
      ${bar(daysBetween(b.from, todayKey()) + 1, BREAK_DAYS, 'var(--carbs)', 8)}
      <button class="btn ghost full mt-s sm" data-a="diet-break-end">End break now</button></div>`;
  }
  if (R.status === 'learning') {
    const ready = R.needs.map(n => n.ready).filter(Boolean).sort().pop();
    return `<div class="card"><div class="card-h"><h3>${icon('chart', 18)} Learning your body</h3>${ready ? `<span class="pill">first update ≈ ${dShort(ready > todayKey() ? ready : todayKey())}</span>` : ''}</div>
      <p class="muted small">The weekly update needs a few weeks of your own numbers before it changes anything.</p>
      <ul class="checks">${R.needs.map(n => `<li>${icon('timer', 16)}<span>${esc(n.text)}</span></li>`).join('')}
        ${R.nDays ? `<li class="${R.logged >= 10 ? 'ok' : ''}">${icon(R.logged >= 10 ? 'check' : 'flame', 16)}<span>Food logged on ${R.logged} of ${R.nDays} days (10+ lets it learn your real maintenance; optional — it can work from the scale alone).</span></li>` : ''}</ul>
      <p class="muted tiny mt-s">Until then you eat the calculated plan (${fmt(store.s.targets.kcal)} kcal).</p></div>`;
  }
  const done = thisWeek(ds);
  if (done) return appliedCard(done);
  const L = R.lifts, tr = R.trend;
  const maint = R.base.tdee + R.newOff;
  return `<div class="card"><div class="card-h"><h3>${icon('chart', 18)} This week's analysis</h3><span class="muted small">last ${R.nDays} days</span></div>
    <div class="stats4 mt-s">
      <div><span class="muted tiny">Weight trend</span><b class="tnum">${kg2(tr.perWeek)}</b><small class="muted">kg/wk · plan ${R.want ? kg2(R.want) : '0'}</small></div>
      <div><span class="muted tiny">Food logged</span><b class="tnum">${R.logged}/${R.nDays}</b><small class="muted">${R.avgKcal ? fmt(R.avgKcal) + ' kcal avg' : 'days'}</small></div>
      <div><span class="muted tiny">Maintenance</span><b class="tnum">${fmt(maint)}</b><small class="muted">${R.mode === 'logs' ? 'learned from logs' : 'formula ± scale'} · formula ${fmt(R.base.tdee)}</small></div>
      <div><span class="muted tiny">Lifts (2 wk)</span><b class="tnum">${L.n ? `${L.up}↑ ${L.down}↓` : '–'}</b><small class="muted">${L.n ? `${L.flat} flat · ${R.sess.done}/${R.sess.planned} workouts` : 'need 3+ weeks of training'}</small></div>
    </div>
    <div class="diet-result ${R.status}">${R.status === 'adjust' ? `${icon('sparkle', 16)}<span>${changeLine(store.s.targets, R.next)}${R.pace !== store.s.profile.pace ? ` · pace → ${esc(PACES.lose.find(x => x.id === R.pace)?.label || R.pace)}` : ''}</span>` : `${icon('check', 16)}<span>No change needed</span>`}</div>
    <ul class="why">${[...R.reasons, ...R.notes].map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${R.status === 'adjust' && ds.mode !== 'off' && ds.last && daysBetween(ds.last, todayKey()) < 7 ? `<p class="muted tiny mt-s">${ds.mode === 'auto' ? 'Applied automatically' : 'Offered'} on ${fmtDate(nextCheckDate())}, or now:</p>` : ''}
    ${R.status === 'adjust' ? `<button class="btn ${ds.mode === 'off' ? 'ghost' : 'primary'} full mt-s sm" data-a="diet-now">${icon('check', 16)} Apply this now</button>` : ''}</div>`;
}

/** The weekly check already ran in the last 7 days → show what it did (re-running now would double-count). */
function thisWeek(ds) {
  if (!ds.last || daysBetween(ds.last, todayKey()) >= 7) return null;
  const e = [...ds.log].reverse().find(x => !x.undone && ['weekly', 'hold'].includes(x.kind));
  return e && e.date === ds.last && e.stats ? e : null;
}
function appliedCard(e) {
  const S = e.stats, L = S.lifts || { n: 0 }, base = energyPlan({ tdeeOffset: 0 }).tdee;
  const changed = e.kind === 'weekly' && e.from && (e.from.kcal !== e.to.kcal || e.from.protein !== e.to.protein);
  return `<div class="card"><div class="card-h"><h3>${icon('chart', 18)} This week's update</h3><span class="muted small">${fmtDate(e.date)}</span></div>
    <div class="stats4 mt-s">
      <div><span class="muted tiny">Weight trend</span><b class="tnum">${S.trend != null ? kg2(S.trend) : '–'}</b><small class="muted">kg/wk · plan ${S.want ? kg2(S.want) : '0'}</small></div>
      <div><span class="muted tiny">Food logged</span><b class="tnum">${S.logged}/${S.nDays}</b><small class="muted">${S.avgKcal ? fmt(S.avgKcal) + ' kcal avg' : 'days'}</small></div>
      <div><span class="muted tiny">Maintenance</span><b class="tnum">${fmt(base + (e.offset || 0))}</b><small class="muted">${S.mode === 'logs' ? 'learned from logs' : 'formula ± scale'} · formula ${fmt(base)}</small></div>
      <div><span class="muted tiny">Lifts (2 wk)</span><b class="tnum">${L.n ? `${L.up}↑ ${L.down}↓` : '–'}</b><small class="muted">${L.n ? `${L.flat} flat` : 'need 3+ weeks of training'}</small></div>
    </div>
    <div class="diet-result ${changed ? 'adjust' : 'hold'}">${changed ? `${icon('sparkle', 16)}<span>${changeLine(e.from, e.to)}${e.from.protein !== e.to.protein ? ` · protein ${e.from.protein} → ${e.to.protein} g` : ''}</span>` : `${icon('check', 16)}<span>No change needed</span>`}</div>
    <ul class="why">${[...(e.reasons || []), ...(e.notes || [])].map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="muted tiny mt-s">Next check ${fmtDate(addDays(e.date, 7))}, with a fresh week of data.${changed ? ' Undo it in History below.' : ''}</p></div>`;
}

function historyChart(ds) {
  const t = todayKey(), byDay = {};
  for (const e of ds.log) if (!e.undone && e.to) byDay[e.date] = byDay[e.date] ? { ...e, from: byDay[e.date].from } : e;   // one point per day
  const log = Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
  // weekly average of logged intake (weeks with 3+ logged days)
  const intake = [];
  for (let i = 15; i >= 0; i--) {
    const ws = addDays(weekStart(t), -7 * i), days = [...Array(7)].map((_, j) => addDays(ws, j)).filter(k => k < t && foodOn(k).length >= 2);
    if (days.length >= 3) intake.push({ k: addDays(ws, 3), v: Math.round(days.reduce((a, k) => a + totals(foodOn(k)).kcal, 0) / days.length) });
  }
  if (!log.length && intake.length < 2) return '';
  const tgt = [];
  if (log.length) {
    const first = log[0], start = [addDays(first.date, -7), intake[0]?.k].filter(Boolean).sort()[0];
    tgt.push({ k: start, v: first.from?.kcal ?? first.to.kcal });
    for (const e of log) { tgt.push({ k: addDays(e.date, -1), v: tgt[tgt.length - 1].v }); tgt.push({ k: e.date, v: e.to.kcal }); }
  } else if (intake.length) tgt.push({ k: intake[0].k, v: store.s.targets.kcal });
  tgt.push({ k: t, v: store.s.targets.kcal });
  const dedup = tgt.filter((x, i, a) => !(i && a[i - 1].k >= x.k && a[i - 1].v === x.v));
  return `<div class="card"><div class="card-h"><h3>${icon('flame', 18)} Calories over time</h3></div>
    ${lineChart({ series: [{ label: 'Target', color: 'var(--accent)', points: dedup, width: 2.5 }, ...(intake.length ? [{ label: 'You ate (weekly avg)', color: 'var(--text-3)', points: intake, dots: true, line: intake.length > 1 }] : [])], unit: ' kcal', yFmt: v => fmt(v), height: 160 })}</div>`;
}

function breakCard(R, ds) {
  const goal = R.goal || energyPlan().goal;
  if (goal !== 'lose' || breakActive()) return '';
  const wk = cutWeeks(), every = breakEvery();
  const pace = PACES.lose.find(x => x.id === store.s.profile.pace)?.label || 'Steady';
  return `<div class="card"><div class="card-h"><h3>${icon('moon', 18)} Diet breaks</h3><span class="muted small">every ${every} weeks · ${esc(pace)} pace</span></div>
    <div class="row between small"><span>${num(wk, 1)} weeks of cutting</span><span class="muted">${wk >= every ? 'due now' : `next in ${Math.ceil(every - wk)} week${Math.ceil(every - wk) === 1 ? '' : 's'}`}</span></div>
    ${bar(Math.min(wk, every), every, 'var(--carbs)', 8)}
    <p class="muted small mt-s">Long, unbroken diets make you hungrier and train worse. Every ${every} weeks of cutting the app gives you ${BREAK_DAYS} days at maintenance${ds.mode === 'auto' ? ' automatically' : ''}, then picks up where you left off.</p>
    <button class="btn ghost full mt-s sm" data-a="diet-break">Start a diet break now</button></div>`;
}

function yearCard() {
  const Y = projectYear(), p = store.s.profile;
  const t = todayKey();
  const months = [...Array(13)].map((_, i) => { const d = parseKey(t); d.setMonth(d.getMonth() + i, 1); return d; }).filter((d, i) => i % 3 === 0);
  const rows = Y.segs.map(s => {
    const [label, col] = SEG[s.kind];
    const w = s.kind === 'cut' || s.kind === 'gain' ? `${num(s.fromW, 1)} → ${num(s.toW, 1)} kg` : `~${num(s.toW, 1)} kg`;
    return `<div class="yrow"><i style="background:${col}"></i><span class="grow"><b>${label}</b> <span class="muted small">${s.weeks} wk · ${dShort(s.from)} → ${dShort(s.to)}</span></span><span class="tnum small">${w}</span></div>`;
  }).join('');
  return `<div class="card"><div class="card-h"><h3>${icon('calendar', 18)} Your next 12 months</h3></div>
    <div class="yearbar">${Y.segs.map(s => `<span style="flex:${s.weeks};background:${SEG[s.kind][1]}" title="${SEG[s.kind][0]}"></span>`).join('')}</div>
    <div class="yearticks muted tiny">${months.map(d => `<span>${MON[d.getMonth()]}</span>`).join('')}</div>
    <div class="mt-s">${rows}</div>
    <p class="muted tiny mt-s">A projection at your chosen pace (${energyPlan().pace ? energyPlan().pace.pct + '% of body weight a week' : 'maintenance'}). Real weeks replace it as you log. After a goal you hold ${MAINT_AFTER_GOAL} weeks, then choose the next phase in the monthly check-in: another cut, a lean gain (${PACES.gain[1].pct}%/week), or keep recomposing.</p></div>`;
}

function reviewCard() {
  const Y = yearReview(), ds = DS();
  if (Y.days < 7) return '';
  const d = (a, b, u, dec = 1, good = -1) => { const x = b - a; return `<b class="tnum ${x * good > 0 ? 'ok' : ''}">${sgn(x)}${num(Math.abs(x), dec)}${u}</b>`; };
  const goal = energyPlan().goal, g = goal === 'gain' ? 1 : -1;
  return `<div class="card"><div class="card-h"><h3>${icon('trophy', 18)} ${Y.full ? 'Your year in review' : 'Year so far'}</h3><span class="muted small">since ${fmtDate(Y.from)}</span></div>
    <div class="stats4 mt-s">
      <div><span class="muted tiny">Weight</span>${Y.weight ? d(Y.weight.from, Y.weight.to, ' kg', 1, g) : '<b>–</b>'}<small class="muted">${Y.weight ? `${num(Y.weight.from, 1)} → ${num(Y.weight.to, 1)}` : 'log weigh-ins'}</small></div>
      <div><span class="muted tiny">Waist</span>${Y.waist ? d(Y.waist.from, Y.waist.to, ' cm') : '<b>–</b>'}<small class="muted">${Y.waist ? `${num(Y.waist.from, 1)} → ${num(Y.waist.to, 1)}` : 'measure every 2 wk'}</small></div>
      <div><span class="muted tiny">Strength rank</span>${d(Y.rp.from, Y.rp.to, ' RP', 0, 1)}<small class="muted">${fmt(Y.rp.from)} → ${fmt(Y.rp.to)}</small></div>
      <div><span class="muted tiny">Workouts</span><b class="tnum">${Y.workouts}</b><small class="muted">${num(Y.workouts / Math.max(1, Y.days / 7), 1)} a week</small></div>
      <div><span class="muted tiny">Food logged</span><b class="tnum">${Y.foodDays}</b><small class="muted">${Y.avgKcal ? fmt(Y.avgKcal) + ' kcal avg' : 'days'}</small></div>
      <div><span class="muted tiny">Diet changes</span><b class="tnum">${Y.updates}</b><small class="muted">${Y.holds} on-track weeks · ${Y.breaks} break${Y.breaks === 1 ? '' : 's'}</small></div>
    </div>
    ${Y.full && yearDue() ? `<button class="btn primary full mt-s sm" data-a="diet-year-seen">Plan next year — monthly check-in</button>` : ''}</div>`;
}

const canUndo = e => e.kind === 'break' || (['weekly', 'checkin'].includes(e.kind) && e.from && (e.from.kcal !== e.to.kcal || e.from.protein !== e.to.protein));
function logCard(ds) {
  const log = [...ds.log].reverse().slice(0, 12); if (!log.length) return '';
  const top = log.find(e => !e.undone);
  return `<div class="card"><h3>${icon('book', 18)} History</h3>
    ${log.map(e => `<details class="dlog ${e.undone ? 'undone' : ''}"><summary><span class="grow"><b>${KIND[e.kind] || e.kind}</b> <span class="muted small">${fmtDate(e.date)}${e.undone ? ' · undone' : ''}</span></span>${e.from && e.to ? `<span class="small">${changeLine(e.from, e.to)}</span>` : ''}</summary>
      <ul class="why">${[...(e.reasons || []), ...(e.notes || [])].map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${e === top && canUndo(e) ? `<button class="btn ghost sm" data-a="diet-undo">Undo this change</button>` : ''}</details>`).join('')}</div>`;
}

function howCard() {
  return `<details class="card"><summary><b>How it works</b></summary>
    <ul class="why mt-s">
      <li><b>Weekly:</b> looks at the last ${WINDOW} days. If you logged food on 10+ days, your real maintenance = average intake − (weight change × 7,700 kcal/kg ÷ 7). That's blended with the formula — more trust the more complete your logs are — and smoothed week to week. With fewer logs it uses the scale alone and moves half-way.</li>
      <li>Calories then follow your chosen pace, changing at most ${MAX_STEP} kcal a week. Protein follows your current weight; carbs take the rest. Nothing changes in your first ${HOLD_DAYS} days.</li>
      <li><b>Training:</b> on a cut, if 2+ lifts drop while weight falls on plan or faster, the cut slows a step. On a gain, stalled lifts don't get more food (the cause is usually elsewhere).</li>
      <li><b>Every few weeks of cutting:</b> a ${BREAK_DAYS}-day diet break at maintenance (every 6 / 8 / 12 weeks at the Faster / Steady / Recomp pace).</li>
      <li><b>Monthly:</b> the check-in (More → Recalibrate) re-asks hunger, energy, sleep and training, and can change your goal, pace or programme.</li>
      <li><b>Long term:</b> reaching your goal switches you to maintenance gradually (${MAX_STEP} kcal a week) for ${MAINT_AFTER_GOAL} weeks; the 12-month plan and yearly review show where you're heading.</li>
      <li>Safety floors stay on: never below 1,200 (women) / 1,500 (men) kcal.</li>
    </ul>
    <div class="label mt-s">Sources</div>
    ${DIET_SOURCES.map(([k, v, u]) => `<p class="small"><b>${esc(k)}:</b> ${esc(v)} <a class="accent-text" href="${u}" target="_blank" rel="noopener">PubMed</a></p>`).join('')}</details>`;
}

// ====================================================================== small cards elsewhere
/** Today: only when there's news — a fresh update, a pending one, a diet break or the yearly review. */
export function todayDietCard() {
  const ds = DS(), t = todayKey();
  if (!store.s.profile.setupDone) return '';
  if (breakActive(t)) return `<button class="card tight diet-today" data-a="go" data-to="diet?from=today">${icon('moon', 20)}<div class="grow"><b>${esc(phaseLabel())}</b><div class="muted small">Eat ~${fmt(store.s.targets.kcal)} kcal (maintenance). Back to the diet ${fmtDate(ds.brk.until)}.</div></div>${icon('right', 16)}</button>`;
  if (ds.pending) return `<button class="card tight diet-today warn" data-a="go" data-to="diet?from=today">${icon('sparkle', 20)}<div class="grow"><b>${ds.pending.breakOnly ? 'Diet break due' : 'Weekly diet update ready'}</b><div class="muted small">${ds.pending.breakOnly ? 'Tap to start it or skip' : `${fmt(ds.pending.from.kcal)} → ${fmt(ds.pending.to.kcal)} kcal — tap to review`}</div></div>${icon('right', 16)}</button>`;
  if (yearDue(t)) return `<button class="card tight diet-today" data-a="go" data-to="diet?from=today">${icon('trophy', 20)}<div class="grow"><b>Your yearly review is ready</b><div class="muted small">A year of training and eating, and a plan for the next.</div></div>${icon('right', 16)}</button>`;
  const e = latest();
  if (!e || ds.seen === e.id || daysBetween(e.date, t) > 3 || e.kind === 'checkin') return '';
  const head = e.kind === 'hold' ? 'Weekly diet check: on track' : e.kind === 'weekly' ? 'Weekly diet update' : KIND[e.kind];
  const sub = e.kind === 'hold' ? `Calories stay at ${fmt(e.to.kcal)} kcal` : `${fmt(e.from.kcal)} → ${fmt(e.to.kcal)} kcal${e.to.protein !== e.from.protein ? ` · protein ${e.from.protein} → ${e.to.protein} g` : ''}`;
  return `<div class="card tight diet-today ${e.kind === 'hold' ? 'ok' : ''}">${icon(e.kind === 'hold' ? 'check' : 'sparkle', 20)}<button class="grow left-text" data-a="go" data-to="diet?from=today"><b>${esc(head)}</b><div class="muted small">${esc(sub)}</div><div class="accent-text tiny">See why ›</div></button>
    <button class="iconbtn sm" data-a="diet-seen" aria-label="Dismiss">${icon('x', 18)}</button></div>`;
}

/** Progress → Body: replaces the old calorie coach. */
export function progressDietCard() {
  if (!store.s.profile.setupDone) return '';
  const ds = DS(), done = thisWeek(ds);
  if (done) {
    const changed = done.kind === 'weekly' && done.from.kcal !== done.to.kcal;
    return `<div class="card coach ok"><div class="card-h"><h3>${icon('target', 18)} ${changed ? 'Diet updated this week' : 'Diet on track ✓'}</h3><span class="pill">${MODES.find(m => m[0] === ds.mode)[1]}</span></div>
      <p>${changed ? changeLine(done.from, done.to) : `Calories stay at ${fmt(done.to.kcal)} kcal.`} Next check ${fmtDate(addDays(done.date, 7))}.</p>
      <button class="btn ghost full sm" data-a="go" data-to="diet?from=progress">See why ${icon('right', 14)}</button></div>`;
  }
  const R = analyseDiet();
  const tone = R.status === 'adjust' ? 'warn' : R.status === 'hold' ? 'ok' : 'info';
  const title = R.status === 'break' ? 'Diet break' : R.status === 'learning' ? 'Auto diet is learning' : R.status === 'adjust' ? 'Diet update coming' : 'Diet on track ✓';
  const text = R.status === 'learning' ? esc(R.needs[0]?.text || '') : R.status === 'break' ? 'Eating at maintenance this week.' : R.status === 'adjust' ? `${changeLine(store.s.targets, R.next)} — ${esc(R.reasons[0] || '')}` : esc(R.reasons[0] || '');
  return `<div class="card coach ${tone}"><div class="card-h"><h3>${icon('target', 18)} ${title}</h3><span class="pill">${MODES.find(m => m[0] === ds.mode)[1]}</span></div><p>${text}</p>
    <button class="btn ghost full sm" data-a="go" data-to="diet?from=progress">Open auto diet ${icon('right', 14)}</button></div>`;
}

/** Food page: one line. */
export function foodDietLine() {
  const ds = DS(); if (!store.s.profile.setupDone) return '';
  const t = todayKey(), next = nextCheckDate(t);
  const learning = !breakActive(t) && !ds.pending && ds.mode !== 'off' && analyseDiet(t).status === 'learning';
  const txt = breakActive(t) ? `Diet break until ${fmtDate(ds.brk.until)}` : ds.pending ? 'Weekly update waiting for you' : ds.mode === 'off' ? 'Auto diet is off' : learning ? 'Auto diet is learning — weigh in every morning' : `Auto diet · ${next <= t ? 'checks today' : 'next update ' + fmtDate(next)}`;
  return `<button class="nudge ${ds.pending ? 'accent' : ''}" data-a="go" data-to="diet?from=food">${icon('sync', 18)}<span class="grow">${esc(txt)}</span>${icon('right', 16)}</button>`;
}

// ====================================================================== actions
const after = msg => { save(); render(); if (msg) toast(msg, 3200); };
A['diet-mode'] = d => {
  const ds = DS(); ds.mode = d.m; if (d.m !== 'ask') ds.pending = null;
  save();
  if (d.m === 'auto') { const e = runScheduled(); if (e && e.kind !== 'hold') toast(`${KIND[e.kind]}: ${fmt(e.from.kcal)} → ${fmt(e.to.kcal)} kcal`, 3200); }
  render();
};
A['diet-accept'] = () => {
  const ds = DS(), R = analyseDiet();
  if (R.status !== 'adjust') { ds.pending = null; return after('Nothing to change any more'); }
  const e = applyWeekly(R); ds.pending = null; ds.last = todayKey();
  after(`Updated: ${fmt(e.from.kcal)} → ${fmt(e.to.kcal)} kcal`);
};
A['diet-now'] = () => {
  const ds = DS(), R = analyseDiet();
  if (R.status !== 'adjust') return after('Already up to date');
  const e = applyWeekly(R); ds.pending = null; ds.last = todayKey();
  after(`Updated: ${fmt(e.from.kcal)} → ${fmt(e.to.kcal)} kcal`);
};
A['diet-skip'] = () => { const ds = DS(); ds.pending = null; ds.last = todayKey(); after('Skipped — next check in a week'); };
A['diet-break'] = () => { const ds = DS(); const e = startBreak(); ds.pending = null; ds.last = todayKey(); after(`Diet break: ${fmt(e.to.kcal)} kcal for ${BREAK_DAYS} days`); };
A['diet-break-end'] = () => { const e = endBreak(todayKey(), true); after(e ? `Back to ${fmt(e.to.kcal)} kcal` : ''); };
A['diet-undo'] = () => { const e = undoLast(); after(e ? `Undone — back to ${fmt(e.from.kcal)} kcal` : 'Nothing to undo'); };
A['diet-seen'] = () => { const e = latest(); DS().seen = e?.id || null; save(); render(); };
A['diet-year-seen'] = () => { DS().yearSeen = todayKey(); save(); A['recal-open'](); };
