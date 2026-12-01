// First-run profile setup (also "Edit profile & goal"): body, daily life, training & sports, goal → personal targets.
import { store, save, todayKey, currentWeight, weightSeries, avgWeightAround, addDays, parseKey } from './store.js';
import { ui, A, C, view, go, render } from './core.js';
import { esc, icon, sheet, toast, fmt, num } from './ui.js';
import { JOBS, LIFT_EFFORT, SPORTS, sportById, computePlan, paceOptions, bmiOf, kgAtBmi, SOURCES } from './energy.js';
import { MICROS, dailyNeed, stageLabel } from './nutrients.js';
import { EQUIPMENT, FOCUS, focusDefault, restDefault, buildProgramme, programmeLabel } from './programmes.js';
import { EX } from './data-exercises.js';
import { applyProgramme, trainingSourcesHTML } from './views-train.js';

const STEPS = ['You', 'Daily life', 'Training', 'Goal', 'Your plan'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Build the editable draft from the saved profile (blank body stats for a brand-new account). */
export function draftFromProfile() {
  const p = store.s.profile, known = !!p.setupDone || weightSeries().length > 0 || !!p.setupDismissed;
  const w = known ? Math.round(currentWeight() * 10) / 10 : null;
  return {
    name: p.name || ui.account?.name || ui.viewerName || '',
    sex: p.sex || 'male',
    age: known ? p.age : null, height: known ? p.height : null, weight: w, weight0: w,
    bodyFat: p.bodyFat || null, special: p.special || '',
    job: p.job || '',
    lifting: { days: 3, min: 60, effort: 'hard', ...(p.lifting || {}) },
    sports: p.setupDone ? (p.sports || []).map(s => ({ ...s })) : (known && p.sport && /pickle/i.test(p.sport) ? [{ id: 'pickleball', days: 2, min: 90 }] : []),
    targetWeight: known ? p.targetWeight : null,
    pace: p.pace || 'steady', tdeeOffset: p.tdeeOffset || 0,
    // workout programme: brand-new accounts choose; the focus starts at the most common choice for their sex
    equipment: known ? (p.equipment || 'home') : '',
    // existing users keep their current programme preselected; new accounts start from the sex-based suggestion
    focus: p.focusChosen || known ? (p.focus || 'balanced') : focusDefault(p.sex || 'male'), focusTouched: !!p.focusChosen || known
  };
}
export const D = () => (ui.sd = ui.sd || draftFromProfile());
export const planOf = d => computePlan({ ...d, weight: Number(d.weight), age: Number(d.age), height: Number(d.height), targetWeight: Number(d.targetWeight) || Number(d.weight) });

export function stepError(i, d) {
  if (i === 0) {
    if (!d.name?.trim()) return 'Enter your name';
    if (!(d.age >= 14 && d.age <= 100)) return 'Enter your age (14–100)';
    if (!(d.height >= 120 && d.height <= 230)) return 'Enter your height in cm (120–230)';
    if (!(d.weight >= 30 && d.weight <= 300)) return 'Enter your weight in kg';
    if (d.bodyFat && !(d.bodyFat >= 4 && d.bodyFat <= 60)) return 'Body fat should be 4–60 % (or leave it empty)';
  }
  if (i === 1 && !d.job) return 'Pick the one closest to your day';
  if (i === 2 && d.lifting.days > 0 && !d.equipment) return 'Choose where you train';
  if (i === 3 && !(d.targetWeight >= 30 && d.targetWeight <= 300)) return 'Enter your target weight';
  return '';
}

// ---------------------------------------------------------------- view
view('setup', r => {
  const d = D();
  let i = Math.max(0, Math.min(STEPS.length - 1, Number(r.params.step) || 0));
  for (let j = 0; j < i; j++) if (stepError(j, d)) { i = j; break; }   // can't skip past an unfinished step
  const first = !store.s.profile.setupDone;
  const body = [stepYou, stepLife, stepTrain, stepGoal, stepPlan][i](d);
  const dots = STEPS.map((s, j) => `<span class="sdot ${j < i ? 'done' : j === i ? 'on' : ''}"></span>`).join('');
  return {
    title: first ? 'Set up your profile' : 'Edit profile & goal', back: i ? null : (first ? null : 'profile'), tab: 'more', bare: true,
    right: first && i === 0 ? `<button class="linkish muted small" data-a="setup-skip">Skip</button>` : '',
    html: `<div class="setup">
      <div class="sprog"><div class="sdots">${dots}</div><span class="muted small">Step ${i + 1} of ${STEPS.length} · ${STEPS[i]}</span></div>
      ${body}
      <div class="setup-nav">
        ${i ? `<button class="btn ghost" data-a="setup-go" data-step="${i - 1}">${icon('left', 18)} Back</button>` : ''}
        ${i < STEPS.length - 1
        ? `<button class="btn primary grow" data-a="setup-next" data-step="${i}">Next ${icon('right', 18)}</button>`
        : `<button class="btn primary grow" data-a="setup-finish">${icon('check', 18)} ${first ? 'Start with this plan' : 'Save my plan'}</button>`}
      </div></div>`,
    mount: m => { if (i === 3) refreshGoal(m); }
  };
});

export const field = (k, label, { unit = '', ph = '', type = 'number', step = 'any', mode = 'decimal', val } = {}) => {
  const d = D(), v = val !== undefined ? val : d[k];
  return `<div><label class="label" for="sd-${k}">${label}</label><div class="unitfield"><input class="input" id="sd-${k}" type="${type}" step="${step}" inputmode="${mode}" placeholder="${esc(ph)}" value="${esc(v ?? '')}" data-i="sd" data-k="${k}" autocomplete="off">${unit ? `<span>${unit}</span>` : ''}</div></div>`;
};
export const seg = (k, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-a="sd-set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;

function stepYou(d) {
  return `<div class="card"><h2 class="setup-h">About you</h2>
    <p class="muted small">Used for your calorie and nutrient needs. Stays private on your account.</p>
    ${field('name', 'Name', { type: 'text', mode: 'text', ph: 'Your name' })}
    <label class="label mt-s">Sex</label>${seg('sex', [['male', 'Male'], ['female', 'Female']], d.sex)}
    <div class="grid2">${field('age', 'Age', { unit: 'yrs', ph: '27', mode: 'numeric', step: '1' })}${field('height', 'Height', { unit: 'cm', ph: '175' })}
      ${field('weight', 'Weight now', { unit: 'kg', ph: '72.5' })}${field('bodyFat', 'Body fat (optional)', { unit: '%', ph: 'if known' })}</div>
    <p class="muted tiny mt-s">Body fat % (from a DEXA scan or a body-composition scale) gives a more accurate BMR. Leave it empty if unsure.</p>
    ${d.sex === 'female' ? `<label class="label mt">Anything else?</label>${seg('special', [['', 'None'], ['pregnant', 'Pregnant'], ['breastfeeding', 'Breastfeeding']], d.special)}` : ''}
  </div>`;
}

export function stepLife(d) {
  return `<div class="card"><h2 class="setup-h">What's your job or daily routine?</h2>
    <p class="muted small">Not counting workouts and sport — those come next.</p>
    <div class="opts mt-s">${JOBS.map(j => `<button class="opt ${d.job === j.id ? 'on' : ''}" data-a="sd-set" data-k="job" data-v="${j.id}"><span class="grow"><b>${j.label}</b><span class="muted small">${j.sub}</span></span><span class="opt-r tnum muted small">×${j.pal.toFixed(2)}</span></button>`).join('')}</div>
    <p class="muted tiny mt-s">The number is your daily-life activity factor (FAO/WHO/UNU), multiplied by your BMR.</p></div>`;
}

export function stepTrain(d) {
  const L = d.lifting;
  const chips = (k, vals, cur, fmtv = v => v) => `<div class="chips wrap">${vals.map(v => `<button class="chip ${Number(cur) === v ? 'on' : ''}" data-a="sd-lift" data-k="${k}" data-v="${v}">${fmtv(v)}</button>`).join('')}</div>`;
  const kg = Number(d.weight) || 70;
  const ex = planOf(d).exercise;
  const rec = focusDefault(d.sex);
  return `<div class="card"><h2 class="setup-h">${icon('dumbbell', 20)} Weight training</h2>
    <label class="label">Where do you train?</label>
    <div class="opts">${EQUIPMENT.map(e => `<button class="opt sm ${d.equipment === e.id ? 'on' : ''}" data-a="sd-set" data-k="equipment" data-v="${e.id}"><span class="grow"><b>${e.label}</b><span class="muted small">${e.sub}</span></span></button>`).join('')}</div>
    <label class="label">Sessions per week</label>${chips('days', [0, 1, 2, 3, 4, 5, 6], L.days, v => v || 'None')}
    ${L.days ? `<label class="label">Session length</label>${chips('min', [30, 45, 60, 75, 90, 120], L.min, v => v + ' min')}
    <label class="label">Effort</label><div class="opts">${LIFT_EFFORT.map(e => `<button class="opt sm ${L.effort === e.id ? 'on' : ''}" data-a="sd-lift" data-k="effort" data-v="${e.id}"><span class="grow"><b>${e.label}</b><span class="muted small">${e.sub}</span></span><span class="opt-r tnum muted small">${e.met} MET</span></button>`).join('')}</div>` : ''}
  </div>
  ${L.days ? `<div class="card"><h2 class="setup-h">${icon('target', 20)} Programme focus</h2>
    <p class="muted small">Muscles grow the same way in men and women on the same programme (meta-analysis of 10+ studies). What differs is mostly what people want to build — so pick what matters to you.</p>
    <div class="opts mt-s">${FOCUS.map(f => `<button class="opt sm ${d.focus === f.id ? 'on' : ''}" data-a="sd-focus" data-v="${f.id}"><span class="grow"><b>${f.label}${f.id === rec ? ` <span class="pill tiny accent">most chosen by ${d.sex === 'female' ? 'women' : 'men'}</span>` : ''}</b><span class="muted small">${f.sub}</span></span></button>`).join('')}</div>
    ${d.sex === 'female' ? `<p class="muted tiny mt-s">In real training data women do much more glute and leg work than men and about the same amount of back work — the gap is in chest and arms. This focus follows that, and the heavy squats and hinges also help long-term bone density. Women usually recover faster between sets, so rest timers start at 90 s for big lifts and 60 s for small ones.</p>` : `<p class="muted tiny mt-s">Men carry relatively more of their muscle in the upper body and most often train for chest, shoulders and arms — legs stay in every programme so strength and athleticism don't suffer.</p>`}
  </div>` : ''}
  <div class="card"><div class="card-h"><h2 class="setup-h">${icon('ball', 20)} Sports & cardio</h2></div>
    ${d.sports.length ? d.sports.map((s, i) => {
    const sp = sportById(s.id); const kcal = ex.lines.find(l => l.label === sp?.label);
    return `<div class="sportrow"><div class="row between"><b>${esc(sp?.label || s.id)}</b><button class="iconbtn sm" data-a="sd-sport-del" data-i="${i}" aria-label="Remove">${icon('x', 18)}</button></div>
        <div class="grid2 mt-xs"><div><label class="label">Times / week</label><select data-c="sd-sport" data-i="${i}" data-f="days">${[1, 2, 3, 4, 5, 6, 7].map(v => `<option value="${v}" ${s.days === v ? 'selected' : ''}>${v}×</option>`).join('')}</select></div>
        <div><label class="label">Each time</label><select data-c="sd-sport" data-i="${i}" data-f="min">${[15, 20, 30, 45, 60, 75, 90, 120, 150, 180].map(v => `<option value="${v}" ${s.min === v ? 'selected' : ''}>${v} min</option>`).join('')}</select></div></div>
        <div class="muted tiny mt-xs">${sp?.met} MET${sp?.note ? ` (${sp.note})` : ''} · ≈ ${fmt(kcal?.kcal || 0)} kcal/week for you</div></div>`;
  }).join('') : '<p class="muted small">None yet. Add anything you do regularly: futsal, badminton, running, swimming…</p>'}
    <button class="btn ghost full mt-s sm" data-a="sd-sport-add">${icon('plus', 16)} Add a sport or cardio</button></div>
  <div class="hint">${icon('flame', 16)}<span>Exercise adds <b>≈ ${fmt(ex.week / 7)} kcal/day</b> on average (${num(ex.hours, 1)} h a week at ${num(kg, 1)} kg). Energy cost uses the 2024 Compendium of Physical Activities.</span></div>`;
}

export function stepGoal(d) {
  const kg = Number(d.weight), h = Number(d.height);
  const lo = kgAtBmi(18.5, h), hi = kgAtBmi(24.9, h), asia = kgAtBmi(22.9, h);
  return `<div class="card"><h2 class="setup-h">${icon('target', 20)} Your target weight</h2>
    <div class="stats3 mt-s"><div><span class="muted small">Now</span><b class="tnum">${num(kg, 1)} kg</b></div><div><span class="muted small">BMI now</span><b class="tnum">${num(bmiOf(kg, h), 1)}</b></div><div><span class="muted small">Healthy</span><b class="tnum">${Math.ceil(lo)}–${Math.floor(hi)} kg</b></div></div>
    <label class="label mt">Target weight</label>
    <div class="gramfield big"><button class="iconbtn" data-a="sd-tw" data-d="-0.5" aria-label="Less">${icon('minus', 20)}</button>
      <input id="sd-targetWeight" type="number" step="0.1" inputmode="decimal" placeholder="${num(kg, 1)}" value="${esc(d.targetWeight ?? '')}" data-i="sd" data-k="targetWeight"><span class="unit">kg</span>
      <button class="iconbtn" data-a="sd-tw" data-d="0.5" aria-label="More">${icon('plus', 20)}</button></div>
    <div id="goal-info"></div>
    <p class="muted tiny mt-s">WHO healthy BMI is 18.5–24.9. For Asian adults the WHO suggests health risks rise from BMI 23 (${Math.floor(asia)} kg for you). Lifters with more muscle can sit higher and still be lean — waist size and strength tell you more.</p></div>
  <div id="pace-box"></div>`;
}
export function refreshGoal(root = document) {
  const d = D(), box = root.querySelector('#pace-box'), info = root.querySelector('#goal-info');
  if (!box || !info) return;
  const tw = Number(d.targetWeight);
  if (!(tw >= 30)) { info.innerHTML = ''; box.innerHTML = ''; return; }
  const p = planOf(d), kg = Number(d.weight);
  const bmi = bmiOf(tw, Number(d.height));
  info.innerHTML = `<div class="hint ${bmi < 18.5 ? 'warn' : ''}">${icon('info', 16)}<span>${p.goal === 'maintain' ? `Within 1 kg of now — you'll eat at <b>maintenance</b> and recompose: lose fat and build muscle at the same weight.` : `${p.goal === 'lose' ? 'Lose' : 'Gain'} <b>${num(Math.abs(tw - kg), 1)} kg</b> · target BMI ${num(bmi, 1)}`}${d.special ? ' (weight change paused while pregnant/breastfeeding)' : ''}</span></div>`;
  if (p.goal === 'maintain') { box.innerHTML = ''; return; }
  const opts = paceOptions({ ...d, weight: kg, age: Number(d.age), height: Number(d.height), targetWeight: tw });
  const teen = Number(d.age) < 18 && p.goal === 'lose';
  box.innerHTML = `<div class="card"><h2 class="setup-h">How fast?</h2>
    <div class="opts mt-s">${opts.map(o => {
    const dis = teen && o.id !== 'gentle';
    const eta = o.plan.weeks ? parseKey(addDays(todayKey(), Math.round(o.plan.weeks * 7))) : null;
    return `<button class="opt ${d.pace === o.id ? 'on' : ''}" data-a="sd-pace" data-v="${o.id}" ${dis ? 'disabled' : ''}><span class="grow"><b>${o.label} · ${num(o.plan.rate, 2)} kg/week</b><span class="muted small">${o.sub}${eta ? ` · reach it ≈ ${MON[eta.getMonth()]} ${eta.getFullYear()}` : ''}</span></span><span class="opt-r tnum"><b>${fmt(o.plan.targets.kcal)}</b><span class="muted tiny">kcal/day</span></span></button>`;
  }).join('')}</div>
    <p class="muted tiny mt-s">${p.goal === 'lose' ? 'Losing 0.25–1 % of body weight a week keeps strength while you cut (Helms et al. 2014). CDC/NIH: aim for no more than 0.5–1 kg a week.' : 'Gaining 0.25–0.5 % of body weight a week keeps fat gain low while you build muscle (Iraki et al. 2019).'}</p></div>`;
}

function stepPlan(d) {
  const p = planOf(d), T = p.targets;
  const P = { sex: d.sex, age: Number(d.age) };
  const macroPct = (g, k) => Math.round(g * k / T.kcal * 100);
  const goalLine = p.goal === 'maintain' ? 'Eat at maintenance' : `${p.goal === 'lose' ? '−' : '+'}${fmt(Math.abs(T.kcal - p.tdee))} kcal/day → ${p.goal === 'lose' ? 'lose' : 'gain'} ≈ ${num(p.rate, 2)} kg/week`;
  const eta = p.weeks ? parseKey(addDays(todayKey(), Math.round(p.weeks * 7))) : null;
  return `<div class="card plan-hero"><div class="eyebrow">${esc(d.name)}'s daily target</div>
      <div class="hero-kcal tnum">${fmt(T.kcal)}<small> kcal</small></div>
      <div class="muted small">${goalLine}${eta ? ` · ${num(p.goalKg, 1)} kg by ≈ ${MON[eta.getMonth()]} ${eta.getFullYear()}` : ''}</div>
      <div class="macro3 mt">
        <div style="--c:var(--protein)"><b class="tnum">${T.protein} g</b><span>Protein</span><small>${num(p.gPerKg, 1)} g/kg · ${macroPct(T.protein, 4)}%</small></div>
        <div style="--c:var(--carbs)"><b class="tnum">${T.carbs} g</b><span>Carbs</span><small>${macroPct(T.carbs, 4)}%</small></div>
        <div style="--c:var(--fat)"><b class="tnum">${T.fat} g</b><span>Fat</span><small>${macroPct(T.fat, 9)}%</small></div></div>
    </div>
    ${p.warnings.map(w => `<div class="hint warn">${icon('info', 16)}<span>${esc(w)}</span></div>`).join('')}
    <div class="card"><h3>How we worked it out</h3>${breakdown(p)}</div>
    ${d.lifting.days ? workoutCard(d) : ''}
    <div class="card"><h3>Every day</h3>
      <div class="trows">
        ${trow('Fibre', `${T.fibre} g`, 'at least · 14 g per 1,000 kcal')}
        ${trow('Sugars', `${T.sugar} g`, 'at most · 10 % of calories')}
        ${trow('Sodium', '2,300 mg', 'at most')}
        ${trow('Water', `${num(T.water / 1000, 2)} L`, 'from drinks, incl. training')}
        ${trow('Sleep', `${T.sleep} h`, 'per night')}
        ${trow('Steps', fmt(T.steps), 'per day')}
      </div></div>
    <div class="card"><h3>Vitamins & minerals</h3><p class="muted small">Daily needs for ${d.sex === 'female' ? 'women' : 'men'} aged ${stageLabel(d.age)} (NIH). The food calculator tracks these for you.</p>
      <div class="microgrid">${MICROS.map(m => `<div><span class="muted tiny">${m.label}</span><b class="tnum">${num(dailyNeed(m.k, P), 1)} ${m.unit}</b></div>`).join('')}</div>
      ${d.special ? '<p class="muted tiny mt-s">Needs for iron, folate, iodine and others are higher in pregnancy and breastfeeding — ask your doctor about a prenatal supplement.</p>' : ''}</div>
    ${sourcesCard()}
    <p class="muted tiny center-text">These are starting estimates. Log your weight most mornings — after 2–3 weeks the calorie coach on Progress adjusts to your real trend.</p>`;
}
export function workoutCard(d) {
  const prog = buildProgramme(d.equipment, d.focus);
  const p = store.s.profile, same = p.setupDone && d.equipment === p.equipment && d.focus === p.focus;
  return `<div class="card"><h3>${icon('dumbbell', 18)} Your workouts · ${esc(programmeLabel(d.equipment, d.focus))}</h3>
    <div class="prog-preview mt-s">${Object.entries(prog).map(([id, t]) => `<div><b>${id}</b> <span class="muted small">${esc(t.focus)}</span><div class="small">${t.exercises.filter(e => !e.optional).map(e => esc(EX[e.id]?.name || e.id)).join(' · ')}</div></div>`).join('')}</div>
    <p class="muted tiny mt-s">${same ? 'Unchanged — your current workouts stay as they are.' : 'Saving replaces workouts A, B and C (history stays; you can undo from Train → Plans).'} ${d.lifting.days !== 3 ? `You chose ${d.lifting.days} sessions a week — set which days in Train → Weekly schedule.` : ''}</p>
    <details class="mt-s"><summary class="muted small">Why these choices? (research)</summary>${trainingSourcesHTML()}</details></div>`;
}
const trow = (l, v, s) => `<div class="trow"><span>${l}</span><b class="tnum">${v}</b><span class="muted tiny">${s}</span></div>`;

/** BMR → daily life → exercise → maintenance → goal. Shared with the profile page. */
export function breakdown(p) {
  const T = p.targets;
  return `<div class="calc-steps">
    <div class="cs"><span>BMR <small class="muted">${esc(p.bmrMethod)}</small></span><b class="tnum">${fmt(p.bmr)}</b></div>
    <div class="cs"><span>× ${p.pal.toFixed(2)} daily life <small class="muted">${esc(p.job.label.toLowerCase())}</small></span><b class="tnum">${fmt(p.daily)}</b></div>
    ${p.exercise.lines.map(l => `<div class="cs sub"><span>+ ${esc(l.label)} <small class="muted">${l.days}× ${l.min} min · ${l.met} MET</small></span><b class="tnum">${fmt(l.kcal / 7)}</b></div>`).join('')}
    ${p.tdeeOffset ? `<div class="cs sub"><span>${p.tdeeOffset > 0 ? '+' : '−'} correction from your logs <small class="muted">set at your last recalibration</small></span><b class="tnum">${p.tdeeOffset > 0 ? '+' : '−'}${fmt(Math.abs(p.tdeeOffset))}</b></div>` : ''}
    <div class="cs total"><span>Maintenance (TDEE)</span><b class="tnum">${fmt(p.tdee)}</b></div>
    <div class="cs"><span>${p.goal === 'maintain' ? 'Goal: recomposition' : p.goal === 'lose' ? `− deficit for ${num(p.rate, 2)} kg/week` : `+ surplus for ${num(p.rate, 2)} kg/week`}</span><b class="tnum">${T.kcal - p.tdee > 0 ? '+' : T.kcal - p.tdee < 0 ? '−' : ''}${fmt(Math.abs(T.kcal - p.tdee))}</b></div>
    <div class="cs total accent-text"><span>Daily target</span><b class="tnum">${fmt(T.kcal)} kcal</b></div></div>
    <p class="muted tiny mt-s">Exercise is net energy: (MET − 1) × body weight × hours, averaged over the week. 1 kg of body weight ≈ 7,700 kcal.</p>`;
}
export function sourcesCard() {
  return `<details class="card sources"><summary><div class="card-h"><h3>${icon('book', 18)} Sources</h3>${icon('down', 18)}</div></summary>
    <div class="srclist">${SOURCES.map(([k, t, u]) => `<div><b>${k}</b><span class="muted small">${esc(t)}</span><a class="accent-text small" href="${u}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.', ''))} ↗</a></div>`).join('')}</div></details>`;
}

// ---------------------------------------------------------------- actions
C.sd = el => {
  const d = D(), k = el.dataset.k;
  d[k] = el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value;
  if (k === 'targetWeight') refreshGoal();
};
A['sd-set'] = dd => {
  const d = D(); d[dd.k] = dd.v;
  if (dd.k === 'sex' && dd.v === 'male') d.special = '';
  if (dd.k === 'sex' && !d.focusTouched) d.focus = focusDefault(dd.v);
  render();
};
A['sd-focus'] = dd => { const d = D(); d.focus = dd.v; d.focusTouched = true; render(); };
A['sd-lift'] = dd => { const L = D().lifting; L[dd.k] = dd.k === 'effort' ? dd.v : Number(dd.v); render(); };
A['sd-pace'] = dd => { D().pace = dd.v; refreshGoal(); };
A['sd-tw'] = dd => {
  const d = D(); d.targetWeight = Math.round(((Number(d.targetWeight) || Number(d.weight)) + Number(dd.d)) * 10) / 10;
  const inp = document.getElementById('sd-targetWeight'); if (inp) inp.value = d.targetWeight;
  refreshGoal();
};
A['sd-sport-del'] = dd => { D().sports.splice(Number(dd.i), 1); render(); };
C['sd-sport'] = el => { const s = D().sports[Number(el.dataset.i)]; if (s) { s[el.dataset.f] = Number(el.value); render(); } };
A['sd-sport-add'] = () => {
  const have = new Set(D().sports.map(s => s.id));
  sheet(`<h3 class="sheet-title">Add a sport or cardio</h3>
    <div class="chips wrap">${SPORTS.filter(s => !have.has(s.id)).map(s => `<button class="chip" data-pick="${s.id}">${esc(s.label)}</button>`).join('')}</div>
    <p class="muted tiny mt-s">Not listed? Pick the closest match by effort.</p>`, {
    onMount: (b, close) => b.addEventListener('click', e => {
      const id = e.target.closest('[data-pick]')?.dataset.pick; if (!id) return;
      D().sports.push({ id, days: 2, min: 60 }); close(); render();
    })
  });
};
A['setup-go'] = dd => go(`setup?step=${dd.step}`);
A['setup-next'] = dd => {
  const i = Number(dd.step), d = D();
  // the input event may not have fired for a value typed just before tapping Next
  document.querySelectorAll('[data-i="sd"]').forEach(el => C.sd(el));
  const err = stepError(i, d); if (err) return toast(err);
  if (i === 2 && d.targetWeight == null) d.targetWeight = Number(d.weight);
  go(`setup?step=${i + 1}`);
};
A['setup-skip'] = () => { store.s.profile.setupSkipped = true; ui.sd = null; save(); go('today'); toast('You can set up your profile any time from More'); };
A['setup-finish'] = () => {
  const d = D();
  for (let i = 0; i < 4; i++) { const err = stepError(i, d); if (err) { toast(err); return go(`setup?step=${i}`); } }
  const plan = planOf(d), p = store.s.profile, t = todayKey();
  const firstSetup = !p.setupDone;
  Object.assign(p, {
    name: d.name.trim(), sex: d.sex, age: Number(d.age), height: Number(d.height), bodyFat: d.bodyFat || null,
    special: d.sex === 'female' ? d.special : '', job: d.job, lifting: { ...d.lifting }, sports: d.sports.map(s => ({ ...s })),
    targetWeight: Number(d.targetWeight), pace: d.pace, sport: d.sports.length ? sportById(d.sports[0].id)?.label || '' : '',
    activity: plan.effPal, setupDone: t, setupSkipped: false
  });
  // workout programme: rebuild A/B/C only when the equipment or focus actually changed
  let progMsg = '';
  if (d.lifting.days > 0 && d.equipment && (d.equipment !== p.equipment || d.focus !== p.focus)) {
    applyProgramme(d.equipment, d.focus); progMsg = ' · workouts updated';
  }
  if (d.lifting.days > 0) p.focusChosen = true;
  if (firstSetup) Object.assign(store.s.settings, restDefault(d.sex));
  // weight: a new account starts here; otherwise log today's weigh-in if it changed
  const w = Number(d.weight);
  if (!weightSeries().length) { p.startWeight = w; (store.s.days[t] = store.s.days[t] || {}).weight = w; if (firstSetup) p.startDate = t; }
  else if (Math.abs(w - (d.weight0 ?? avgWeightAround(t, 7))) >= 0.05) (store.s.days[t] = store.s.days[t] || {}).weight = w;
  Object.assign(store.s.targets, plan.targets);
  ui.sd = null; save();
  go(firstSetup ? 'today' : 'profile');
  toast(`Plan saved — ${fmt(plan.targets.kcal)} kcal · ${plan.targets.protein} g protein${progMsg}`, 3000);
};
/** open the wizard fresh from the saved profile */
A['setup-open'] = () => { ui.sd = null; go('setup?step=0'); };
