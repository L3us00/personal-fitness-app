// Training: weekly planner, templates, exercise library, live workout logger, history.
import {
  store, save, todayKey, addDays, weekStart, parseKey, fmtDate, DOW, MON, dayType, dayTypeInfo, workoutsOn,
  exerciseHistory, lastPerformance, suggestion, fmtKg, e1rm, uid, isWeighted, incrementFor, setVolume
} from './store.js';
import { EQUIPMENT, FOCUS, buildProgramme, programmeLabel, focusDefault, TRAINING_SOURCES, PROG_VERSION, PROG_CHANGES } from './programmes.js';
import { EX, EXERCISES, CATEGORIES, MUSCLE_LABEL } from './data-exercises.js';
import { DEFAULT_TEMPLATES, DAY_TYPES, WARMUP } from './data-plan.js';
import { ui, A, C, view, go, render, startRest, fmtClock, parseHash } from './core.js';
import { esc, icon, sheet, toast, confirmSheet, lineChart, barChart, muscleMap, num, fmt, vibrate, unlockAudio } from './ui.js';
import { sessionRankCard } from './views-rank.js';
import { SCORED, scoreSets, tierOf, REP_CAP } from './rank.js';

const clone = o => JSON.parse(JSON.stringify(o));
const repLabel = (t, ex) => {
  const u = ex?.type === 'time' ? 's' : '';
  const r = t.min === t.max ? `${t.min}${u}` : `${t.min}–${t.max}${u}`;
  return `${t.sets} × ${r}${ex?.perSide ? ' /side' : ''}`;
};
// ---------------------------------------------------------------- tutorials (start/finish photos, public-domain free-exercise-db)
const PHOTOS = new Set(['bb_squat', 'bb_bench', 'bb_rdl', 'bb_hip_thrust', 'leg_press', 'leg_curl', 'leg_extension', 'lat_pulldown', 'cable_row', 'tbar_row', 'machine_shoulder_press', 'machine_chest_press', 'cable_fly', 'cable_face_pull', 'bb_curl', 'cable_pushdown', 'cable_oh_ext', 'cable_crunch', 'machine_calf_raise', 'hip_abduction', 'cable_kickback', 'glute_kickback', 'band_walk', 'cable_lateral_raise', 'arnold_press', 'band_curl', 'band_face_pull', 'band_lateral_raise', 'band_pull_apart', 'band_pulldown', 'band_pushdown', 'band_row', 'brisk_walk', 'bulgarian_split_squat', 'bw_squat', 'calf_raise', 'cat_camel', 'chinup', 'couch_stretch', 'cs_db_row', 'cycling', 'db_bench', 'db_curl', 'db_floor_press', 'db_fly', 'db_hip_thrust', 'db_pullover', 'db_rdl', 'db_shoulder_press', 'db_shrug', 'db_step_up', 'dead_bug', 'diamond_pushup', 'glute_bridge', 'goblet_squat', 'hammer_curl', 'hanging_knee_raise', 'incline_curl', 'incline_db_press', 'jumping_jacks', 'lateral_raise', 'negative_pullup', 'oh_tri_ext', 'one_arm_row', 'plank', 'pullup', 'pushup', 'pushup_feet_elevated', 'rear_delt_fly', 'reverse_crunch', 'reverse_lunge', 'russian_twist', 'side_plank', 'single_leg_rdl', 'skull_crusher', 'weighted_crunch', 'worlds_greatest']);
const PHOTO_NOTE = {
  band_pulldown: 'Photo shows a cable machine — loop your band over the pull-up bar and pull the same way.',
  band_row: 'Photo shows a cable row — anchor your band at the same height.',
  band_face_pull: 'Photo shows a cable — use a band anchored at face height.',
  band_pushdown: 'Photo shows a cable — loop a band over the pull-up bar.',
  band_curl: 'Photo shows dumbbells — same motion while standing on a band.',
  db_hip_thrust: 'Photo shows a barbell — rest one dumbbell across your hips instead.',
  single_leg_rdl: 'Photo shows a kettlebell — a dumbbell works the same.',
  hanging_knee_raise: 'Photo shows straight legs (harder). Bend your knees for the knee-raise version.',
  oh_tri_ext: 'Shown one-arm — you can also hold one dumbbell with both hands.',
  brisk_walk: 'Treadmill shown — walking outdoors is just as good.',
  jumping_jacks: 'Star jump shown — regular jumping jacks or brisk marching are fine.',
  negative_pullup: 'Jump to the top position, then lower yourself as slowly as possible.',
  cs_db_row: 'Lie chest-down on the bench set to an incline.',
  db_rdl: 'Keep a soft knee bend and push the hips back — feel it in the hamstrings.'
};
export const hasPhoto = id => PHOTOS.has(id);
export function exMedia(id, cls = '') {
  if (!PHOTOS.has(id)) return '';
  return `<div class="exmedia ${cls}" data-a="media-toggle" title="Tap to pause">
    <img src="img/ex/${id}/0.jpg" alt="Start position" loading="lazy"><img class="end" src="img/ex/${id}/1.jpg" alt="Finish position" loading="lazy">
    <span class="exmedia-tag"><b class="s">1 · Start</b><b class="e">2 · Finish</b></span><span class="exmedia-play">${icon('play', 14)}</span></div>`;
}
export const tutBtn = (id, label = 'Tutorial', cls = 'chip') => `<button class="${cls} tut" data-a="tutorial" data-id="${id}" aria-label="Tutorial for ${esc(EX[id]?.name || id)}">${icon('play', 14)}${label ? ' ' + label : ''}</button>`;
const ytUrl = e => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name + ' proper form tutorial');
export function tutorialSheet(id) {
  const e = EX[id]; if (!e) return;
  const media = exMedia(id, 'big');
  sheet(`<h3 class="sheet-title">${esc(e.name)}</h3>
    ${media || `<div class="center-col">${muscleMap(e.primary, e.secondary, 140)}</div>`}
    ${PHOTO_NOTE[id] ? `<div class="muted small mt-s">${icon('info', 14)} ${esc(PHOTO_NOTE[id])}</div>` : ''}
    <div class="chips wrap mt-s">${e.primary.map(m => `<span class="chip on sm">${MUSCLE_LABEL[m]}</span>`).join('')}${e.secondary.map(m => `<span class="chip sm">${MUSCLE_LABEL[m]}</span>`).join('')}</div>
    <div class="label mt">How to do it</div><ol class="steps">${e.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${e.tips.length ? `<div class="label">Tips</div><ul class="bullets">${e.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${e.mistakes.length ? `<div class="label">Avoid</div><ul class="bullets warn">${e.mistakes.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    <a class="btn primary full mt" href="${ytUrl(e)}" target="_blank" rel="noopener">${icon('play', 18)} Watch video tutorials</a>
    ${media ? '' : '<p class="muted small center-text mt-s">No photo for this one yet — the video button shows demos.</p>'}`, { tall: true });
}
A.tutorial = d => tutorialSheet(d.id);
A['media-toggle'] = (d, el) => el.classList.toggle('paused');

const estMinutes = tpl => Math.round(tpl.exercises.filter(e => !e.optional || store.s.settings.showOptional).reduce((a, e) => a + e.sets * (EX[e.id]?.compound ? 3 : 2.2), 8));

// ====================================================================== TRAIN (tabs)
view('train', r => {
  const tab = r.params.tab || ui.trainTab;
  ui.trainTab = tab;
  const tabs = [['week', 'Week'], ['plans', 'Workouts'], ['library', 'Exercises'], ['history', 'History']];
  const seg = `<div class="seg sticky">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-a="go" data-to="train?tab=${k}">${l}</button>`).join('')}</div>`;
  const body = { week: weekTab, plans: plansTab, library: libraryTab, history: historyTab }[tab]();
  return { title: 'Train', eyebrow: programmeLabel(store.s.profile.equipment, store.s.profile.focus), tab: 'train', html: seg + body, mount: tab === 'library' ? mountLibrary : null };
});

// ---------------------------------------------------------------- week
function weekTab() {
  const t = todayKey();
  const ws = addDays(weekStart(t), ui.weekOffset * 7);
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const end = days[6];
  const d0 = parseKey(ws), d6 = parseKey(end);
  const label = ui.weekOffset === 0 ? 'This week' : ui.weekOffset === 1 ? 'Next week' : ui.weekOffset === -1 ? 'Last week' : `${d0.getDate()} ${MON[d0.getMonth()]} – ${d6.getDate()} ${MON[d6.getMonth()]}`;

  const rows = days.map(k => {
    const type = dayType(k), info = dayTypeInfo(type);
    const ws_ = workoutsOn(k);
    const dd = store.s.days[k] || {};
    const done = ws_.length > 0 || (info.kind === 'sport' && dd.sport) || (info.kind === 'cardio' && dd.cardio);
    const past = k < t;
    const status = done ? `<span class="pill ok">${icon('check', 14)} Done</span>`
      : k === t ? `<span class="pill accent">Today</span>`
        : past && info.kind === 'lift' && k >= (store.s.profile.startDate || k) ? `<span class="pill miss">Missed</span>` : '';
    const d = parseKey(k);
    const overridden = store.s.overrides[k] ? `<span class="muted small"> · changed</span>` : '';
    const sub = info.tpl ? `${info.tpl.exercises.filter(e => !e.optional || store.s.settings.showOptional).length} exercises · ~${estMinutes(info.tpl)} min` : (DAY_TYPES[type]?.kind === 'sport' ? store.s.profile.sport || 'Sport' : '');
    return `<button class="dayrow ${k === t ? 'today' : ''}" data-a="day-sheet" data-k="${k}">
      <div class="dayrow-date"><span>${DOW[d.getDay()]}</span><b>${d.getDate()}</b></div>
      <i class="daybar" style="background:${info.color}"></i>
      <div class="grow"><div class="dayrow-title">${esc(info.label)}${overridden}</div><div class="muted small">${esc(sub)}</div></div>
      ${status}</button>`;
  }).join('');

  return `
  <div class="row between center mb">
    <button class="iconbtn" data-a="week-nav" data-d="-1" aria-label="Previous week">${icon('left')}</button>
    <div class="center-text"><b>${label}</b><div class="muted small">${d0.getDate()} ${MON[d0.getMonth()]} – ${d6.getDate()} ${MON[d6.getMonth()]}</div></div>
    <button class="iconbtn" data-a="week-nav" data-d="1" aria-label="Next week">${icon('right')}</button>
  </div>
  <div class="card flush">${rows}</div>
  <p class="muted small pad-x">Tap a day to change just that date. Avoid hard leg sessions right next to demanding sport days.</p>
  <button class="btn ghost full" data-a="go" data-to="schedule">${icon('calendar', 18)} Edit default weekly schedule</button>
  ${volumeCard(days)}`;
}
A['week-nav'] = d => { ui.weekOffset += Number(d.d); render(); };

function volumeCard(days) {
  const sets = {};
  for (const w of store.s.workouts.filter(w => days.includes(w.date))) {
    for (const x of w.exercises) {
      const ex = EX[x.exId]; if (!ex || ex.cat === 'Mobility' || ex.cat === 'Cardio') continue;
      const n = x.sets.filter(s => s.done).length;
      ex.primary.forEach(m => sets[m] = (sets[m] || 0) + n);
      ex.secondary.forEach(m => sets[m] = (sets[m] || 0) + n * 0.5);
    }
  }
  const groups = [['Chest', ['chest']], ['Back', ['lats', 'upper_back']], ['Shoulders', ['side_delt', 'front_delt', 'rear_delt']], ['Arms', ['biceps', 'triceps']], ['Quads', ['quads']], ['Glutes & hams', ['glutes', 'hamstrings']], ['Core', ['abs', 'obliques']]];
  const rows = groups.map(([l, ms]) => {
    const v = Math.max(...ms.map(m => sets[m] || 0));
    const pct = Math.min(100, (v / 16) * 100);
    return `<div class="vol"><span>${l}</span><div class="bar" style="height:8px"><div style="width:${pct}%;background:${v >= 8 ? 'var(--accent)' : 'var(--accent-dim)'}"></div></div><b class="tnum">${num(v, 1)}</b></div>`;
  }).join('');
  return `<div class="card"><div class="card-h"><h3>Weekly sets per muscle</h3><span class="muted small">target ≈ 8–16</span></div>${rows}
    <p class="muted small mt-s">Counts completed sets (secondary muscles count as ½). Full-body 3×/week typically lands each muscle in the productive 8–16 range.</p></div>`;
}

A['day-sheet'] = d => {
  const k = d.k;
  const cur = dayType(k);
  const types = [...Object.keys(store.s.templates), ...Object.keys(DAY_TYPES).filter(t => !store.s.templates[t])];
  const isLift = !!store.s.templates[cur];
  const done = workoutsOn(k);
  sheet(`<h3 class="sheet-title">${fmtDate(k, { full: true })}</h3>
    ${done.length ? done.map(w => `<button class="listrow" data-a="go" data-to="session/${w.id}" data-close>${icon('check', 18, 'ok')}<span class="grow">${esc(w.name)}</span><span class="muted small">${w.durationMin || '–'} min</span>${icon('right', 18)}</button>`).join('') : ''}
    <div class="label mt">Plan for this day</div>
    <div class="chips wrap">${types.map(t => { const i = dayTypeInfo(t); return `<button class="chip ${t === cur ? 'on' : ''}" data-a="set-override" data-k="${k}" data-t="${t}" data-close><i class="dot" style="background:${i.color}"></i>${esc(i.label)}</button>`; }).join('')}</div>
    ${store.s.overrides[k] ? `<button class="btn ghost full mt" data-a="clear-override" data-k="${k}" data-close>Reset to default schedule</button>` : ''}
    ${isLift ? `<button class="btn primary full mt" data-a="start-workout" data-t="${cur}" data-k="${k}" data-close>${icon('play', 18)} Start ${esc(dayTypeInfo(cur).label)}</button>` : ''}
    ${!isLift && cur !== 'REST' ? `<button class="btn ghost full mt" data-a="toggle-activity" data-k="${k}" data-kind="${DAY_TYPES[cur]?.kind}" data-close>${(store.s.days[k] || {})[DAY_TYPES[cur]?.kind] ? 'Mark as not done' : 'Mark as done'}</button>` : ''}
  `);
};
A['set-override'] = d => {
  const def = store.s.schedule[parseKey(d.k).getDay()];
  if (d.t === def) delete store.s.overrides[d.k]; else store.s.overrides[d.k] = d.t;
  save(); render();
};
A['clear-override'] = d => { delete store.s.overrides[d.k]; save(); render(); };
A['toggle-activity'] = d => {
  const day = store.s.days[d.k] = store.s.days[d.k] || {};
  day[d.kind] = !day[d.kind];
  save(); render();
  if (day[d.kind]) toast('Nice — logged ✓');
};

// ---------------------------------------------------------------- schedule editor
view('schedule', () => {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const types = [...Object.keys(store.s.templates), ...Object.keys(DAY_TYPES).filter(t => !store.s.templates[t])];
  const lifts = order.filter(i => store.s.templates[store.s.schedule[i]] && store.s.schedule[i] !== 'R').length;
  return {
    title: 'Weekly schedule', back: 'train?tab=week', tab: 'train',
    html: `<p class="muted pad-x">Your default week. Programme recommendation: 3 resistance sessions + 2–3 sport sessions + at least one easy day.</p>
    ${order.map(i => {
      const cur = store.s.schedule[i];
      return `<div class="card tight"><div class="row between center"><b>${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}</b>
        <select data-c="sched" data-d="${i}">${types.map(t => `<option value="${t}" ${t === cur ? 'selected' : ''}>${esc(dayTypeInfo(t).label)}</option>`).join('')}</select></div></div>`;
    }).join('')}
    <div class="card ${lifts === 3 ? 'note-ok' : 'note-warn'}">${icon('info', 18)} ${lifts} resistance session${lifts === 1 ? '' : 's'} per week ${lifts === 3 ? '— matches the programme.' : '— the programme recommends 3.'}</div>
    <button class="btn ghost full" data-a="reset-schedule">Restore programme schedule</button>`
  };
});
C.sched = el => { store.s.schedule[el.dataset.d] = el.value; save(); render(); };
A['reset-schedule'] = () => { store.s.schedule = { 1: 'A', 2: 'SPORT', 3: 'B', 4: 'R', 5: 'C', 6: 'SPORT', 0: 'REST' }; save(); render(); toast('Schedule restored'); };

// ---------------------------------------------------------------- plans
export function deloadBanner() {
  if (!deloadActive()) return '';
  return `<div class="card deload"><div class="row between center"><div><div class="eyebrow">${icon('moon', 14)} Deload week</div><b>Until ${fmtDate(addDays(store.s.deload.until, -1))}</b><div class="muted small">Half the sets, ~10 % lighter. Recover, then push again.</div></div>
    <button class="btn ghost sm" data-a="deload-end">End now</button></div></div>`;
}
A['deload-end'] = () => { store.s.deload = null; save(); render(); toast('Deload ended — back to full training'); };
function programmeCard() {
  const p = store.s.profile;
  return `${deloadBanner()}<div class="card prog-card"><div class="row between center"><div><div class="eyebrow">Your programme</div><h3>${esc(programmeLabel(p.equipment, p.focus))}</h3></div>
    <button class="btn ghost sm" data-a="prog-sheet">${icon('swap', 16)} Change</button></div>
    ${progUpdate() ? `<div class="hint">${icon('sparkle', 16)}<span><b>Updated programme available.</b> ${esc(progUpdate())} <button class="linkish accent-text" data-a="prog-update">Update my workouts</button></span></div>` : ''}
    ${store.s.templatesPrev ? `<button class="linkish muted small mt-xs" data-a="prog-undo">Restore my previous workouts</button>` : ''}</div>`;
}
function plansTab() {
  const cards = Object.entries(store.s.templates).map(([id, t]) => `
    <div class="card tpl">
      <div class="row between center">
        <div class="row center gap-s"><span class="badge" style="background:${t.color}">${esc(t.short || id)}</span><div><h3>${esc(t.name)}</h3><div class="muted small">${esc(t.focus || '')} · ~${estMinutes(t)} min</div></div></div>
        <button class="iconbtn" data-a="go" data-to="template/${id}" aria-label="Edit">${icon('edit', 20)}</button>
      </div>
      <ul class="exlist">${t.exercises.map(e => `<li class="${e.optional ? 'opt' : ''}">${tutBtn(e.id, '', 'tutdot')}<span class="grow">${esc(EX[e.id]?.name || e.id)}${e.optional ? ' <em>optional</em>' : ''}</span><span class="muted tnum">${repLabel(e, EX[e.id])}</span></li>`).join('')}</ul>
      <button class="btn primary full" data-a="start-workout" data-t="${id}">${icon('play', 18)} Start workout</button>
    </div>`).join('');
  return programmeCard() + cards + `<button class="btn ghost full" data-a="new-template">${icon('plus', 18)} Create custom workout</button>`;
}
A['new-template'] = () => {
  const id = 'T' + uid().slice(-5);
  store.s.templates[id] = { name: 'Custom workout', short: '★', color: '#f472b6', focus: 'Custom', exercises: [] };
  save(); go('template/' + id);
};

// ---------------------------------------------------------------- template editor
view('template', r => {
  const id = r.id, t = store.s.templates[id];
  if (!t) return { title: 'Not found', back: 'train?tab=plans', html: '<p>Workout not found.</p>' };
  const rows = t.exercises.map((e, i) => {
    const ex = EX[e.id] || { name: e.id };
    return `<div class="card tight">
      <div class="row between center"><button class="linkish grow left-text" data-a="go" data-to="exercise/${e.id}"><b>${esc(ex.name)}</b></button>
        ${tutBtn(e.id, '', 'iconbtn sm')}
        <button class="iconbtn sm" data-a="tpl-move" data-i="${i}" data-d="-1" aria-label="Move up">${icon('left', 18, 'rot90')}</button>
        <button class="iconbtn sm" data-a="tpl-move" data-i="${i}" data-d="1" aria-label="Move down">${icon('right', 18, 'rot90')}</button>
        <button class="iconbtn sm" data-a="tpl-swap" data-i="${i}" aria-label="Swap">${icon('swap', 18)}</button>
        <button class="iconbtn sm danger" data-a="tpl-del" data-i="${i}" aria-label="Remove">${icon('trash', 18)}</button></div>
      <div class="row gap-s mt-s wrap">
        ${stepper('Sets', e.sets, `tpl-num`, { i, f: 'sets' })}
        ${stepper(ex.type === 'time' ? 'Min sec' : 'Min reps', e.min, 'tpl-num', { i, f: 'min' })}
        ${stepper(ex.type === 'time' ? 'Max sec' : 'Max reps', e.max, 'tpl-num', { i, f: 'max' })}
      </div>
      <label class="toggle mt-s"><input type="checkbox" data-c="tpl-opt" data-i="${i}" ${e.optional ? 'checked' : ''}><span></span> Optional add-on</label>
      ${e.note ? `<div class="muted small mt-s">${esc(e.note)}</div>` : ''}
    </div>`;
  }).join('');
  return {
    title: 'Edit workout', back: 'train?tab=plans', tab: 'train',
    html: `<div class="card"><label class="label">Name</label><input class="input" value="${esc(t.name)}" data-c="tpl-field" data-f="name">
      <label class="label mt-s">Focus</label><input class="input" value="${esc(t.focus || '')}" data-c="tpl-field" data-f="focus"></div>
      ${rows || '<p class="muted pad-x">No exercises yet.</p>'}
      <button class="btn primary full" data-a="pick-exercise" data-mode="tpl">${icon('plus', 18)} Add exercise</button>
      ${['A', 'B', 'C', 'R'].includes(id) ? `<button class="btn ghost full mt-s" data-a="tpl-reset">Restore programme version</button>` : `<button class="btn ghost danger full mt-s" data-a="tpl-delete">Delete workout</button>`}`
  };
});
function stepper(label, v, act, data) {
  const ds = Object.entries(data).map(([k, x]) => `data-${k}="${x}"`).join(' ');
  return `<div class="stepper"><span class="label">${label}</span><div class="row center"><button data-a="${act}" ${ds} data-d="-1">${icon('minus', 16)}</button><b class="tnum">${v}</b><button data-a="${act}" ${ds} data-d="1">${icon('plus', 16)}</button></div></div>`;
}
const curTpl = () => store.s.templates[parseHash().id];
A['tpl-num'] = d => {
  const e = curTpl().exercises[d.i];
  const ex = EX[e.id];
  const step = ex?.type === 'time' && d.f !== 'sets' ? 5 : 1;
  e[d.f] = Math.max(1, Number(e[d.f]) + Number(d.d) * step);
  if (d.f === 'min' && e.min > e.max) e.max = e.min;
  if (d.f === 'max' && e.max < e.min) e.min = e.max;
  save(); render();
};
C['tpl-opt'] = el => { curTpl().exercises[el.dataset.i].optional = el.checked; save(); };
C['tpl-field'] = el => { curTpl()[el.dataset.f] = el.value; save(); };
A['tpl-move'] = d => {
  const a = curTpl().exercises, i = Number(d.i), j = i + Number(d.d);
  if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]]; save(); render();
};
A['tpl-del'] = d => { curTpl().exercises.splice(Number(d.i), 1); save(); render(); };
A['tpl-swap'] = d => swapSheet(curTpl().exercises[d.i].id, newId => { curTpl().exercises[d.i].id = newId; save(); render(); });
A['tpl-reset'] = async () => {
  if (!await confirmSheet('Restore programme version?', 'Your edits to this workout will be replaced with the original programme.', 'Restore')) return;
  const id = parseHash().id, p = store.s.profile;
  store.s.templates[id] = clone(id === 'R' ? DEFAULT_TEMPLATES.R : buildProgramme(p.equipment, p.focus)[id]); save(); render();
};
A['tpl-delete'] = async () => {
  if (!await confirmSheet('Delete this workout?', 'Past sessions stay in your history.', 'Delete')) return;
  const id = parseHash().id; delete store.s.templates[id];
  for (const k in store.s.schedule) if (store.s.schedule[k] === id) store.s.schedule[k] = 'REST';
  save(); go('train?tab=plans');
};

function swapSheet(exId, onPick) {
  const ex = EX[exId];
  const alts = (ex?.alts || []).map(id => EX[id]).filter(Boolean);
  const same = EXERCISES.filter(e => e.cat === ex?.cat && e.id !== exId && !alts.includes(e));
  const row = e => `<button class="listrow" data-pick="${e.id}">${esc(e.name)}<span class="muted small grow right-text">${esc(e.equip)}</span></button>`;
  sheet(`<h3 class="sheet-title">Swap ${esc(ex?.name || '')}</h3>
    ${alts.length ? `<div class="label">Recommended alternatives</div>${alts.map(row).join('')}` : ''}
    <div class="label mt">Other ${esc(ex?.cat || '')} exercises</div>${same.map(row).join('')}`, {
    tall: true,
    onMount: (b, close) => b.addEventListener('click', e => { const p = e.target.closest('[data-pick]'); if (p) { onPick(p.dataset.pick); close(); } })
  });
}

A['pick-exercise'] = d => {
  let q = '';
  const list = () => EXERCISES.filter(e => !q || (e.name + ' ' + e.cat + ' ' + e.primary.join(' ')).toLowerCase().includes(q))
    .map(e => `<button class="listrow" data-pick="${e.id}"><div class="grow"><div>${esc(e.name)}</div><div class="muted small">${esc(e.cat)} · ${esc(e.equip)}</div></div>${icon('plus', 18)}</button>`).join('');
  sheet(`<h3 class="sheet-title">Add exercise</h3><div class="search">${icon('search', 18)}<input class="input" placeholder="Search exercises" data-q></div><div data-list>${list()}</div>`, {
    tall: true,
    onMount: (b, close) => {
      b.querySelector('[data-q]').addEventListener('input', e => { q = e.target.value.toLowerCase(); b.querySelector('[data-list]').innerHTML = list(); });
      b.addEventListener('click', e => {
        const p = e.target.closest('[data-pick]'); if (!p) return;
        const ex = EX[p.dataset.pick];
        const target = ex.type === 'time' ? { sets: 3, min: 30, max: 45 } : ex.compound ? { sets: 3, min: 8, max: 12 } : { sets: 3, min: 10, max: 15 };
        if (d.mode === 'tpl') curTpl().exercises.push({ id: ex.id, ...target });
        else store.s.active.exercises.push(newActiveEx(ex.id, target));
        save(); close(); render(); toast(`Added ${esc(ex.name)}`);
      });
    }
  });
};

// ---------------------------------------------------------------- library
function libraryTab() {
  const cats = ['All', ...CATEGORIES];
  return `<div class="search">${icon('search', 18)}<input class="input" placeholder="Search exercise or muscle" value="${esc(ui.libQ)}" data-i="lib-q"></div>
    <div class="chips scroll">${cats.map(c => `<button class="chip ${c === ui.libCat ? 'on' : ''}" data-a="lib-cat" data-c="${c}">${c}</button>`).join('')}</div>
    <div id="lib-list" class="card flush">${libraryList()}</div>`;
}
function libraryList() {
  const q = ui.libQ.toLowerCase();
  const inPlan = new Set(Object.values(store.s.templates).flatMap(t => t.exercises.map(e => e.id)));
  const items = EXERCISES.filter(e => (ui.libCat === 'All' || e.cat === ui.libCat) &&
    (!q || (e.name + ' ' + e.cat + ' ' + e.equip + ' ' + [...e.primary, ...e.secondary].map(m => MUSCLE_LABEL[m]).join(' ')).toLowerCase().includes(q)));
  if (!items.length) return '<p class="muted pad">No exercises match.</p>';
  return items.map(e => `<div class="listrow" role="button" tabindex="0" data-a="go" data-to="exercise/${e.id}">
    <div class="exthumb ${PHOTOS.has(e.id) ? 'photo' : ''}">${PHOTOS.has(e.id) ? `<img src="img/ex/${e.id}/0.jpg" alt="" loading="lazy">` : miniMap(e)}</div>
    <div class="grow"><div>${esc(e.name)} ${inPlan.has(e.id) ? '<span class="pill tiny accent">in plan</span>' : ''}${e.gym ? ' <span class="pill tiny">gym</span>' : ''}</div><div class="muted small">${e.primary.map(m => MUSCLE_LABEL[m]).join(', ')} · ${esc(e.equip)}</div></div>
    ${tutBtn(e.id, 'Tutorial')}</div>`).join('');
}
const miniMap = e => muscleMap(e.primary, e.secondary, 44);
function mountLibrary() { }
C['lib-q'] = el => { ui.libQ = el.value; document.getElementById('lib-list').innerHTML = libraryList(); };
A['lib-cat'] = d => { ui.libCat = d.c; render(); };

// ---------------------------------------------------------------- exercise detail
view('exercise', r => {
  const e = EX[r.id];
  if (!e) return { title: 'Not found', back: 'train?tab=library', html: '' };
  const h = exerciseHistory(e.id);
  const isLoad = isWeighted(e) && e.type === 'reps';
  let stats = '';
  if (h.length) {
    const best = h.reduce((a, b) => (b.e1rm > a.e1rm ? b : a), h[0]);
    const bestSet = h.flatMap(x => x.sets.map(s => ({ ...s, date: x.date }))).reduce((a, s) => (Number(s.w) * 100 + Number(s.r) > Number(a.w) * 100 + Number(a.r) ? s : a));
    const pts = h.map(x => ({ k: x.date, v: isLoad ? x.e1rm : x.reps }));
    stats = `<div class="card"><div class="card-h"><h3>Your progress</h3><span class="muted small">${h.length} session${h.length > 1 ? 's' : ''}</span></div>
      <div class="stats3">
        ${isLoad ? `<div><span class="muted small">Est. 1-rep max</span><b class="tnum">${fmtKg(best.e1rm)} kg</b></div>` : ''}
        <div><span class="muted small">Best set</span><b class="tnum">${Number(bestSet.w) ? fmtKg(bestSet.w) + ' kg × ' : ''}${bestSet.r}${e.type === 'time' ? 's' : ''}</b></div>
        <div><span class="muted small">Last time</span><b class="tnum">${fmtDate(h[h.length - 1].date)}</b></div>
      </div>
      ${lineChart({ series: [{ label: isLoad ? 'Est. 1RM' : (e.type === 'time' ? 'Total seconds' : 'Total reps'), color: 'var(--accent)', points: pts, dots: true }], unit: isLoad ? ' kg' : '', yFmt: v => num(v, isLoad ? 1 : 0), height: 160 })}
      <div class="label mt">Recent sessions</div>
      ${h.slice(-5).reverse().map(x => `<div class="histrow"><span class="muted small">${fmtDate(x.date)}</span><span class="tnum small">${x.sets.map(s => (Number(s.w) ? fmtKg(s.w) + '×' : '') + s.r).join('  ·  ')}</span></div>`).join('')}
    </div>`;
  }
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name + ' proper form');
  return {
    title: e.name, back: 'train?tab=library', tab: 'train',
    html: `${hasPhoto(e.id) ? `<div class="card flush media-card">${exMedia(e.id, 'big')}<div class="pad-s muted small">${icon('info', 14)} Tap the photo to pause. ${esc(PHOTO_NOTE[e.id] || 'Loops between the start and finish positions.')}</div></div>` : ''}
    <div class="card center-col">
      ${muscleMap(e.primary, e.secondary, 150)}
      <div class="chips wrap center mt-s">${e.primary.map(m => `<span class="chip on sm">${MUSCLE_LABEL[m]}</span>`).join('')}${e.secondary.map(m => `<span class="chip sm">${MUSCLE_LABEL[m]}</span>`).join('')}</div>
      <div class="muted small mt-s">${esc(e.cat)} · ${esc(e.equip)}${e.perSide ? ' · each side' : ''}</div>
    </div>
    <div class="card"><h3>How to do it</h3><ol class="steps">${e.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <div class="row gap-s mt-s">${tutBtn(e.id, 'Quick tutorial', 'btn ghost grow')}<a class="btn ghost grow" href="${yt}" target="_blank" rel="noopener">${icon('play', 18)} Videos</a></div></div>
    ${e.tips.length ? `<div class="card"><h3>${icon('sparkle', 18)} Coaching tips</h3><ul class="bullets">${e.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
    ${e.mistakes.length ? `<div class="card"><h3>${icon('x', 18)} Common mistakes</h3><ul class="bullets warn">${e.mistakes.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
    ${stats}
    ${e.alts.length ? `<div class="card flush"><div class="card-h pad-top"><h3>Alternatives</h3></div>${e.alts.filter(a => EX[a]).map(a => `<button class="listrow" data-a="go" data-to="exercise/${a}">${esc(EX[a].name)}<span class="grow"></span>${icon('right', 18)}</button>`).join('')}</div>` : ''}`
  };
});

// ---------------------------------------------------------------- history
function historyTab() {
  const ws = [...store.s.workouts].sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')));
  if (!ws.length) return `<div class="empty">${icon('dumbbell', 40)}<p>No workouts logged yet.</p><button class="btn primary" data-a="go" data-to="train?tab=plans">Start your first workout</button></div>`;
  let html = '', curM = '';
  for (const w of ws) {
    const d = parseKey(w.date), m = `${MON[d.getMonth()]} ${d.getFullYear()}`;
    if (m !== curM) { if (curM) html += '</div>'; html += `<div class="label pad-x mt">${m}</div><div class="card flush">`; curM = m; }
    const sets = w.exercises.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);
    const vol = w.exercises.reduce((a, x) => a + x.sets.filter(s => s.done).reduce((b, s) => b + setVolume(s), 0), 0);
    const tpl = store.s.templates[w.templateId];
    html += `<button class="listrow" data-a="go" data-to="session/${w.id}">
      <span class="badge sm" style="background:${tpl?.color || '#888'}">${esc(tpl?.short || '★')}</span>
      <div class="grow"><div>${esc(w.name)}</div><div class="muted small">${fmtDate(w.date)} · ${w.durationMin || '–'} min · ${sets} sets · ${fmt(vol)} kg${w.prs?.length ? ` · ${icon('trophy', 13)} ${w.prs.length} PR` : ''}</div></div>${icon('right', 18)}</button>`;
  }
  return html + '</div>';
}

view('session', r => {
  const w = store.s.workouts.find(x => x.id === r.id);
  if (!w) return { title: 'Not found', back: 'train?tab=history', html: '<p class="muted">Session not found.</p>' };
  if (r.params.edit) return editSession(w);
  ui.edit = null;
  const sets = w.exercises.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);
  const vol = w.exercises.reduce((a, x) => a + x.sets.filter(s => s.done).reduce((b, s) => b + setVolume(s), 0), 0);
  const celebrate = r.params.done ? `<div class="card hero-done"><div class="big-emoji">${icon('trophy', 44)}</div><h2>Workout complete!</h2><p class="muted">Recorded. Eat some protein and recover well.</p></div>` : '';
  return {
    title: w.name, back: 'train?tab=history', tab: 'train',
    right: `<button class="btn ghost sm" data-a="go" data-to="session/${w.id}?edit=1">${icon('edit', 16)} Edit</button>`,
    html: `${celebrate}<div class="card"><div class="stats3">
      <div><span class="muted small">Duration</span><b class="tnum">${w.durationMin || '–'} min</b></div>
      <div><span class="muted small">Sets</span><b class="tnum">${sets}</b></div>
      <div><span class="muted small">Volume</span><b class="tnum">${fmt(vol)} kg</b></div></div>
      <div class="muted small mt-s">${fmtDate(w.date, { full: true })}</div></div>
      ${sessionRankCard(w)}
      ${w.prs?.length ? `<div class="card note-ok">${icon('trophy', 18)} <b>Personal records:</b> ${w.prs.map(p => esc(EX[p]?.name || p)).join(', ')}</div>` : ''}
      ${w.exercises.map(x => {
      const ex = EX[x.exId] || { name: x.exId };
      const done = x.sets.filter(s => s.done);
      return `<div class="card tight"><button class="linkish" data-a="go" data-to="exercise/${x.exId}"><b>${esc(ex.name)}</b></button>
        ${done.length ? `<div class="setlist">${done.map((s, i) => `<span><em>${i + 1}</em>${Number(s.w) ? fmtKg(s.w) + ' kg × ' : ''}${s.r}${ex.type === 'time' ? 's' : ''}${s.rir !== undefined && s.rir !== '' ? ` <small>RIR ${s.rir}</small>` : ''}${(s.drops || []).map(dr => ` <small class="dropt">↘ ${Number(dr.w) ? fmtKg(dr.w) + ' × ' : ''}${dr.r}</small>`).join('')}</span>`).join('')}</div>` : '<div class="muted small">Skipped</div>'}</div>`;
    }).join('')}
      ${w.notes ? `<div class="card"><h3>Notes</h3><p>${esc(w.notes)}</p></div>` : ''}
      <button class="btn ghost full" data-a="go" data-to="session/${w.id}?edit=1">${icon('edit', 18)} Edit workout</button>
      <button class="btn ghost danger full" data-a="del-session" data-id="${w.id}">${icon('trash', 18)} Delete session</button>`
  };
});
A['del-session'] = async d => {
  if (!await confirmSheet('Delete this session?', 'This permanently removes it from your history and progress charts.', 'Delete')) return;
  store.s.workouts = store.s.workouts.filter(w => w.id !== d.id); save(); go('train?tab=history');
};

// ---------------------------------------------------------------- edit a finished workout
const LOAD_HINT = { db: 'kg = one dumbbell', bb: 'kg = whole bar incl. plates', machine: 'kg = number on the stack / total plates', bw: 'kg = added weight (0 = bodyweight)', band: 'band — not weighted' };
function editSession(w) {
  if (!ui.edit || ui.edit.id !== w.id) ui.edit = { id: w.id, w: clone(w) };
  const e = ui.edit.w;
  const cards = e.exercises.map((x, xi) => {
    const ex = EX[x.exId] || { name: x.exId, type: 'reps', load: 'db' };
    const isTime = ex.type === 'time';
    const rows = x.sets.map((s, si) => `<div class="setrow edrow">
      <span class="setno">${si + 1}</span>
      <input class="setin" inputmode="decimal" placeholder="${ex.load === 'bw' ? '0' : '–'}" value="${esc(s.w ?? '')}" data-i="ed-set" data-x="${xi}" data-s="${si}" data-f="w" aria-label="weight" ${ex.load === 'band' ? 'disabled' : ''}>
      <input class="setin" inputmode="numeric" placeholder="0" value="${esc(s.r ?? '')}" data-i="ed-set" data-x="${xi}" data-s="${si}" data-f="r" aria-label="${isTime ? 'seconds' : 'reps'}">
      ${isWeighted(ex) && !isTime ? `<button class="dropbtn" data-a="ed-drop-add" data-x="${xi}" data-s="${si}" aria-label="Add a drop set to set ${si + 1}" title="Add a drop (lighter weight, no rest)">↘</button>` : '<span></span>'}
      <button class="iconbtn sm" data-a="ed-rm-set" data-x="${xi}" data-s="${si}" aria-label="Remove set">${icon('x', 16)}</button></div>${dropRows(s, xi, si, 'ed-drop')}`).join('');
    return `<div class="card excard">
      <div class="row between center gap-s"><div class="grow"><h3>${esc(ex.name)}</h3><div class="muted small">${esc(ex.equip || '')} · ${esc(LOAD_HINT[ex.load] || '')}</div></div>
        <button class="btn ghost sm" data-a="ed-swap" data-x="${xi}">${icon('swap', 16)} Change</button>
        <button class="iconbtn sm danger" data-a="ed-rm-ex" data-x="${xi}" aria-label="Remove exercise">${icon('trash', 18)}</button></div>
      <div class="edscore small" id="edsc-${xi}">${scorePreview(x, e.date)}</div>
      <div class="sethead edrow"><span>Set</span><span>${ex.load === 'bw' ? '+kg' : ex.load === 'bb' ? 'bar kg' : 'kg'}</span><span>${isTime ? 'Sec' : 'Reps'}</span><span></span><span></span></div>
      ${rows}
      <div class="row gap-s mt-s wrap"><button class="chip" data-a="ed-add-set" data-x="${xi}">${icon('plus', 14)} Set</button>
        ${isWeighted(ex) && !isTime && x.sets.length ? `<button class="chip" data-a="ed-drop-add" data-x="${xi}" data-s="${x.sets.length - 1}">↘ Drop set</button><span class="muted tiny grow">or tap ↘ on any set</span>` : ''}</div></div>`;
  }).join('');
  return {
    title: 'Edit workout', back: `session/${w.id}`, tab: 'train',
    right: `<button class="btn primary sm" data-a="ed-save">Save</button>`,
    html: `<div class="card"><div class="grid2">
        <label><span class="label">Date</span><input class="input" type="date" value="${esc(e.date)}" max="${todayKey()}" data-c="ed-date"></label>
        <label><span class="label">Minutes</span><input class="input" inputmode="numeric" value="${esc(e.durationMin || '')}" data-c="ed-min"></label></div>
        <p class="muted small mt-s">Fix wrong weights or reps, or change an exercise to the one you really did. Your rank is recalculated when you save. Sets with 0 reps are removed. Did a drop set (lowered the weight mid-set without rest)? Tap <b>↘</b> on that set, or <b>↘ Drop set</b> for the last one.</p></div>
      ${cards || '<p class="muted pad-x">No exercises left — add one or delete the session.</p>'}
      <button class="btn ghost full mb" data-a="ed-add-ex">${icon('plus', 18)} Add exercise</button>
      <div class="row gap-s"><button class="btn ghost grow" data-a="ed-cancel">Cancel</button><button class="btn primary grow" data-a="ed-save">${icon('check', 18)} Save changes</button></div>`
  };
}
function scorePreview(x, date) {
  if (!SCORED[x.exId]) return `<span class="muted">${icon('info', 13)} Not ranked — no fair strength standard for this exercise</span>`;
  const sc = scoreSets(x.exId, x.sets.filter(s => Number(s.r) > 0), date);
  if (!sc || sc.none) return `<span class="muted">${icon('trophy', 13)} Enter weight × reps to score this lift</span>`;
  const t = tierOf(sc.rp);
  const what = sc.unit === 'reps' ? `${Math.round(sc.value)} reps` : `1RM ≈ ${fmtKg(Math.round(sc.value * 2) / 2)} kg${sc.set.r > REP_CAP ? ` (first ${REP_CAP} reps count)` : ''}`;
  return `<span style="color:${t.color}">${icon('trophy', 13)}</span> <b>${esc(t.label)}</b> <span class="muted">· ${fmt(sc.rp)} RP · best set ${what}</span>`;
}
/** Exercise picker with search over the whole library; the current exercise's alternatives first. */
function pickAnySheet(title, curId, onPick) {
  let q = '';
  const cur = EX[curId];
  const list = () => {
    const all = EXERCISES.filter(e => e.id !== curId && (!q || (e.name + ' ' + e.cat + ' ' + e.equip).toLowerCase().includes(q)));
    const top = !q && cur ? all.filter(e => (cur.alts || []).includes(e.id) || e.cat === cur.cat) : [];
    const rest = all.filter(e => !top.includes(e));
    const row = e => `<button class="listrow" data-pick="${e.id}"><div class="grow"><div>${esc(e.name)}</div><div class="muted small">${esc(e.cat)} · ${esc(e.equip)}${SCORED[e.id] ? '' : ' · not ranked'}</div></div>${icon('right', 16)}</button>`;
    return (top.length ? `<div class="label">Same muscle group</div>${top.map(row).join('')}<div class="label mt">All exercises</div>` : '') + rest.map(row).join('');
  };
  sheet(`<h3 class="sheet-title">${esc(title)}</h3><div class="search">${icon('search', 18)}<input class="input" placeholder="Search exercises" data-q></div><div data-list>${list()}</div>`, {
    tall: true,
    onMount: (b, close) => {
      b.querySelector('[data-q]').addEventListener('input', ev => { q = ev.target.value.trim().toLowerCase(); b.querySelector('[data-list]').innerHTML = list(); });
      b.addEventListener('click', ev => { const p = ev.target.closest('[data-pick]'); if (p) { close(); onPick(p.dataset.pick); } });
    }
  });
}
const edW = () => ui.edit?.w;
C['ed-set'] = el => {
  const e = edW(); if (!e) return;
  const x = e.exercises[el.dataset.x];
  x.sets[el.dataset.s][el.dataset.f] = el.value.replace(',', '.');
  const box = document.getElementById('edsc-' + el.dataset.x);
  if (box) box.innerHTML = scorePreview(x, e.date);
};
C['ed-date'] = el => { const e = edW(); if (e && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) { e.date = el.value; render(); } };
C['ed-min'] = el => { const e = edW(); if (e) e.durationMin = Math.max(1, Math.round(Number(el.value) || 0)) || e.durationMin; };
A['ed-add-set'] = d => { const x = edW().exercises[d.x], l = x.sets[x.sets.length - 1]; x.sets.push({ w: l?.w ?? '', r: l?.r ?? '', done: true }); render(); };
A['ed-drop-add'] = d => { const x = edW().exercises[d.x]; addDrop(x.sets[d.s], EX[x.exId]); render(); focusLast('ed-drop', d.x, d.s); };
C['ed-drop-in'] = el => { const e = edW(); if (e) e.exercises[el.dataset.x].sets[el.dataset.s].drops[el.dataset.d][el.dataset.f] = el.value.replace(',', '.'); };
A['ed-drop-rm'] = d => { const s = edW().exercises[d.x].sets[d.s]; s.drops.splice(Number(d.d), 1); if (!s.drops.length) delete s.drops; render(); };
A['ed-rm-set'] = d => { edW().exercises[d.x].sets.splice(Number(d.s), 1); render(); };
A['ed-rm-ex'] = d => { edW().exercises.splice(Number(d.x), 1); render(); };
A['ed-swap'] = d => {
  const x = edW().exercises[d.x];
  pickAnySheet(`Change ${EX[x.exId]?.name || 'exercise'} to…`, x.exId, id => {
    x.exId = id;
    if (EX[id]?.load === 'band') x.sets.forEach(s => (s.w = ''));
    render(); toast(`Changed to ${EX[id].name} — check the weights`);
  });
};
A['ed-add-ex'] = () => pickAnySheet('Add exercise', null, id => {
  edW().exercises.push({ exId: id, target: { sets: 3, min: 8, max: 12 }, sets: [{ w: '', r: '', done: true }] });
  render();
});
A['ed-cancel'] = () => { const id = ui.edit?.id; ui.edit = null; go(id ? `session/${id}` : 'train?tab=history'); };
A['ed-save'] = () => {
  const e = edW(); if (!e) return;
  const i = store.s.workouts.findIndex(o => o.id === e.id);
  if (i < 0) { toast('Session not found'); return; }
  e.exercises = e.exercises.map(x => ({
    ...x, sets: x.sets.filter(s => Number(s.r) > 0).map(s => { const dr = cleanDrops(s), o = { ...s, w: Number(s.w) || 0, r: Number(s.r), done: true }; if (dr.length) o.drops = dr; else delete o.drops; return o; })
  }));
  e.prs = prsFor(e);
  store.s.workouts[i] = e;
  ui.edit = null;
  save();
  go('session/' + e.id);
  toast('Workout updated — rank recalculated');
};
/** Personal records in a session compared with every earlier session. */
function prsFor(w) {
  const before = store.s.workouts.filter(o => o.id !== w.id && (o.date < w.date || (o.date === w.date && (o.start || '') < (w.start || ''))));
  const out = [];
  for (const x of w.exercises) {
    const ds = x.sets.filter(s => Number(s.r) > 0);
    const prev = before.flatMap(o => o.exercises.filter(p => p.exId === x.exId).map(p => p.sets.filter(s => s.done !== false && Number(s.r) > 0))).filter(s => s.length);
    if (!ds.length || !prev.length) continue;
    const ex = EX[x.exId];
    if (isWeighted(ex) && ex.type === 'reps') {
      const best = Math.max(...ds.map(s => e1rm(Number(s.w) || 0, Number(s.r))));
      if (best > Math.max(...prev.flat().map(s => e1rm(Number(s.w) || 0, Number(s.r)))) + 0.01) out.push(x.exId);
    } else {
      const reps = ds.reduce((n, s) => n + Number(s.r), 0);
      if (reps > Math.max(...prev.map(ss => ss.reduce((n, s) => n + Number(s.r), 0)))) out.push(x.exId);
    }
  }
  return out;
}

// ====================================================================== LIVE WORKOUT
/** Deload week (set at a recalibration): half the sets, ~10 % lighter. */
export const deloadActive = () => { const d = store.s.deload; return !!d && todayKey() >= d.from && todayKey() < d.until; };
function newActiveEx(exId, target) {
  const ex = EX[exId];
  const last = lastPerformance(exId);
  const sug = suggestion(exId, target);
  let w = sug?.w ?? (last ? last.topW : '');
  const dl = deloadActive();
  const n = dl ? Math.max(1, Math.ceil(target.sets / 2)) : target.sets;
  if (dl && isWeighted(ex) && Number(w) > 0) { const inc = incrementFor(ex); w = Math.max(inc, Math.round(Number(w) * 0.9 / inc) * inc); }
  const sets = [...Array(n)].map((_, i) => ({ w: ex?.load === 'band' ? '' : (w === 0 && ex?.load === 'bw' ? '' : w ?? ''), r: '', done: false }));
  const note = dl ? `Deload week: ${n} set${n > 1 ? 's' : ''}, ~10 % lighter, stop 3+ reps before failure.` : target.note || '';
  return { exId, target: { sets: n, min: target.min, max: target.max }, sets, note };
}

A['start-workout'] = async d => {
  unlockAudio();
  if (store.s.active) {
    if (store.s.active.templateId === d.t) return go('workout');
    if (!await confirmSheet('Workout in progress', `You already have "${store.s.active.name}" running. Discard it and start a new one?`, 'Discard & start')) return go('workout');
  }
  const tpl = store.s.templates[d.t];
  const exs = tpl.exercises.filter(e => !e.optional || store.s.settings.showOptional);
  store.s.active = {
    id: uid(), templateId: d.t, name: tpl.name, date: d.k || todayKey(), startedAt: Date.now(), warm: {},
    exercises: exs.map(e => ({ ...newActiveEx(e.id, e), optional: !!e.optional }))
  };
  ui.warmOpen = true;
  save(); go('workout');
};

view('workout', () => {
  const a = store.s.active;
  if (!a) return { title: 'Workout', back: 'today', html: `<div class="empty">${icon('dumbbell', 40)}<p>No workout in progress.</p><button class="btn primary" data-a="go" data-to="train?tab=plans">Choose a workout</button></div>` };
  const total = a.exercises.reduce((n, x) => n + x.sets.length, 0);
  const done = a.exercises.reduce((n, x) => n + x.sets.filter(s => s.done).length, 0);
  const isRecovery = a.templateId === 'R';
  const warm = isRecovery ? '' : `<div class="card tight warm">
    <button class="row between center full linkish" data-a="warm-toggle"><b>${icon('flame', 18)} Warm-up · 5–10 min</b><span class="muted small">${Object.values(a.warm).filter(Boolean).length}/${WARMUP.length} ${icon('down', 16)}</span></button>
    ${ui.warmOpen ? `<div class="mt-s">${WARMUP.map((w, i) => `<label class="checkrow"><input type="checkbox" data-c="warm" data-i="${i}" ${a.warm[i] ? 'checked' : ''}><span class="cb">${icon('check', 14)}</span><span class="grow">${esc(w.name)}</span><span class="muted small">${esc(w.dose)}</span></label>`).join('')}</div>` : ''}
  </div>`;

  const cards = a.exercises.map((x, xi) => exCard(x, xi)).join('');
  return {
    title: a.name, back: 'today', tab: 'train',
    right: `<button class="btn primary sm" data-a="finish-workout">Finish</button>`,
    html: `<div class="wk-head card tight"><div><span class="muted small">Elapsed</span><b class="tnum big" data-elapsed="${a.startedAt}">${fmtClock((Date.now() - a.startedAt) / 1000)}</b></div>
      <div><span class="muted small">Sets</span><b class="tnum big">${done}/${total}</b></div>
      <div class="grow">${'<div class="bar" style="height:8px"><div style="width:' + (total ? done / total * 100 : 0) + '%;background:var(--accent)"></div></div>'}</div></div>
      ${warm}${cards}
      <button class="btn ghost full" data-a="pick-exercise" data-mode="active">${icon('plus', 18)} Add exercise</button>
      <textarea class="input mt" rows="2" placeholder="Session notes (pain, energy, sleep…)" data-i="wk-notes">${esc(a.notes || '')}</textarea>
      <button class="btn ghost danger full mt" data-a="discard-workout">Discard workout</button>`
  };
});

function exCard(x, xi) {
  const ex = EX[x.exId] || { name: x.exId, type: 'reps', load: 'db' };
  const last = lastPerformance(x.exId);
  const sug = suggestion(x.exId, x.target);
  const isTime = ex.type === 'time';
  const wLabel = ex.load === 'bw' ? '+kg' : ex.load === 'band' ? 'band' : ex.load === 'bb' ? 'bar kg' : 'kg';
  const allDone = x.sets.length && x.sets.every(s => s.done);
  const rows = x.sets.map((s, si) => {
    const prev = last?.sets[si];
    const prevTxt = prev ? `${Number(prev.w) ? fmtKg(prev.w) + '×' : ''}${prev.r}` : '–';
    const ph = isTime ? x.target.max : (prev?.r || x.target.max);
    return `<div class="setrow ${s.done ? 'done' : ''}">
      <span class="setno">${si + 1}</span>
      <span class="prev tnum">${prevTxt}</span>
      <input class="setin" inputmode="decimal" placeholder="${ex.load === 'band' ? '–' : ex.load === 'bw' ? '0' : (prev?.w ?? '')}" value="${esc(s.w)}" data-i="set-in" data-x="${xi}" data-s="${si}" data-f="w" aria-label="weight">
      <input class="setin" inputmode="numeric" placeholder="${ph}" value="${esc(s.r)}" data-i="set-in" data-x="${xi}" data-s="${si}" data-f="r" aria-label="${isTime ? 'seconds' : 'reps'}">
      <button class="setcheck" data-a="set-done" data-x="${xi}" data-s="${si}" aria-label="Complete set">${icon('check', 18)}</button>
    </div>${dropRows(s, xi, si, 'drop')}`;
  }).join('');
  const canDrop = isWeighted(ex) && !isTime;
  return `<div class="card excard ${allDone ? 'complete' : ''}" id="ex-${xi}">
    <div class="row between center">
      <button class="linkish grow left-text" data-a="ex-info" data-id="${x.exId}"><h3>${esc(ex.name)}${x.optional ? ' <span class="pill tiny">optional</span>' : ''}</h3>
        <div class="muted small">${repLabel(x.target, ex)} · rest ${ex.compound ? store.s.settings.restCompound : store.s.settings.rest}s</div></button>
      <button class="iconbtn sm" data-a="ex-menu" data-x="${xi}" aria-label="Options">${icon('more', 20)}</button>
    </div>
    <div class="row gap-s mb-s">${tutBtn(x.exId, 'Tutorial')}</div>
    ${sug ? `<div class="sugg ${sug.up ? 'up' : ''}">${icon(sug.up ? 'bolt' : 'target', 15)} ${esc(sug.text)}</div>` : ''}
    ${x.note ? `<div class="muted small mb-s">${esc(x.note)}</div>` : ''}
    <div class="sethead"><span>Set</span><span>Previous</span><span>${wLabel}</span><span>${isTime ? 'Sec' : 'Reps'}</span><span></span></div>
    ${rows}
    <div class="row gap-s mt-s wrap"><button class="chip" data-a="set-add" data-x="${xi}">${icon('plus', 14)} Set</button>${x.sets.length > 1 ? `<button class="chip" data-a="set-rm" data-x="${xi}">${icon('minus', 14)} Set</button>` : ''}
    ${canDrop ? `<button class="chip" data-a="drop-add" data-x="${xi}" title="Lower the weight and keep going without rest">↘ Drop set</button>` : ''}
    ${isTime ? `<button class="chip" data-a="hold-timer" data-x="${xi}" data-sec="${x.target.max}">${icon('timer', 14)} ${x.target.max}s timer</button>` : ''}</div>
  </div>`;
}

let saveT;
const quietSave = () => { clearTimeout(saveT); saveT = setTimeout(() => save(), 400); };
C['set-in'] = el => {
  const a = store.s.active; if (!a) return;
  a.exercises[el.dataset.x].sets[el.dataset.s][el.dataset.f] = el.value.replace(',', '.');
  quietSave();
};
C['wk-notes'] = el => { store.s.active.notes = el.value; quietSave(); };
C.warm = el => { store.s.active.warm[el.dataset.i] = el.checked; save(); };
A['warm-toggle'] = () => { ui.warmOpen = !ui.warmOpen; render(); };

A['set-done'] = d => {
  unlockAudio();
  const a = store.s.active, x = a.exercises[d.x], s = x.sets[d.s], ex = EX[x.exId] || {};
  const card = document.getElementById('ex-' + d.x);
  if (!s.done) {
    // fill blanks from placeholders
    const rowEls = card.querySelectorAll('.setrow')[d.s].querySelectorAll('input');
    if (s.r === '' || s.r == null) s.r = rowEls[1].placeholder;
    if ((s.w === '' || s.w == null) && isWeighted(ex)) s.w = rowEls[0].placeholder || '';
    if (!(Number(s.r) > 0)) { toast(`Enter ${ex.type === 'time' ? 'seconds' : 'reps'} first`); return; }
    s.done = true;
    // carry weight forward to later empty sets
    for (let i = Number(d.s) + 1; i < x.sets.length; i++) if (!x.sets[i].done && (x.sets[i].w === '' || x.sets[i].w == null)) x.sets[i].w = s.w;
    vibrate(25);
    const restS = ex.cat === 'Mobility' || ex.cat === 'Cardio' ? 0 : (ex.compound ? store.s.settings.restCompound : store.s.settings.rest);
    const last = x.sets.every(q => q.done) && d.x == a.exercises.length - 1;
    if (restS && !last) startRest(restS);
  } else {
    s.done = false;
  }
  save(); render();
};
A['set-add'] = d => { const x = store.s.active.exercises[d.x]; const l = x.sets[x.sets.length - 1]; x.sets.push({ w: l?.w ?? '', r: '', done: false }); save(); render(); };
A['set-rm'] = d => { const x = store.s.active.exercises[d.x]; x.sets.pop(); save(); render(); };
/** Drop-set rows under a set: the same set continued at a lighter weight without rest. */
function dropRows(s, xi, si, kind) {
  const edit = kind === 'ed-drop';
  return (s.drops || []).map((d, di) => `<div class="setrow droprow ${edit ? 'edrow' : ''} ${s.done && !edit ? 'done' : ''}">
    <span class="setno">↘</span>${edit ? '' : '<span class="prev small muted">drop</span>'}
    <input class="setin" inputmode="decimal" placeholder="kg" value="${esc(d.w ?? '')}" data-i="${kind}-in" data-x="${xi}" data-s="${si}" data-d="${di}" data-f="w" aria-label="drop weight">
    <input class="setin" inputmode="numeric" placeholder="reps" value="${esc(d.r ?? '')}" data-i="${kind}-in" data-x="${xi}" data-s="${si}" data-d="${di}" data-f="r" aria-label="drop reps">
    ${edit ? '<span></span>' : ''}<button class="iconbtn sm" data-a="${kind}-rm" data-x="${xi}" data-s="${si}" data-d="${di}" aria-label="Remove drop">${icon('x', 16)}</button></div>`).join('');
}
/** Add a drop to a set, pre-filled ~20–25 % lighter (rounded down to a real plate/dumbbell step, always lighter). */
function addDrop(set, ex) {
  set.drops = set.drops || [];
  const from = Number(set.drops.length ? set.drops[set.drops.length - 1].w : set.w) || 0;
  const inc = incrementFor(ex);
  let w = Math.floor(from * 0.8 / inc + 1e-9) * inc;
  if (w >= from) w = from - inc;
  set.drops.push({ w: w > 0 ? Math.round(w * 100) / 100 : '', r: '' });
}
const focusLast = (kind, xi, si) => requestAnimationFrame(() => {
  const els = document.querySelectorAll(`[data-i="${kind}-in"][data-x="${xi}"][data-s="${si}"][data-f="r"]`);
  els[els.length - 1]?.focus();
});
const cleanDrops = s => (s.drops || []).filter(d => Number(d.r) > 0).map(d => ({ w: Number(d.w) || 0, r: Number(d.r) }));
A['drop-add'] = d => {
  const x = store.s.active.exercises[d.x];
  let si = x.sets.map(s => s.done).lastIndexOf(true);
  if (si < 0) si = x.sets.length - 1;
  if (si < 0) return;
  addDrop(x.sets[si], EX[x.exId]);
  save(); render(); focusLast('drop', d.x, si);
  toast(`Drop added to set ${si + 1}`);
};
C['drop-in'] = el => {
  const a = store.s.active; if (!a) return;
  a.exercises[el.dataset.x].sets[el.dataset.s].drops[el.dataset.d][el.dataset.f] = el.value.replace(',', '.');
  quietSave();
};
A['drop-rm'] = d => { const s = store.s.active.exercises[d.x].sets[d.s]; s.drops.splice(Number(d.d), 1); if (!s.drops.length) delete s.drops; save(); render(); };
A['ex-info'] = d => tutorialSheet(d.id);
A['ex-menu'] = d => {
  const a = store.s.active, xi = Number(d.x);
  sheet(`<h3 class="sheet-title">${esc(EX[a.exercises[xi].exId]?.name || '')}</h3>
    <button class="listrow" data-m="swap">${icon('swap', 18)} Swap exercise</button>
    <button class="listrow" data-m="up">${icon('left', 18, 'rot90')} Move up</button>
    <button class="listrow" data-m="down">${icon('right', 18, 'rot90')} Move down</button>
    <button class="listrow danger" data-m="rm">${icon('trash', 18)} Remove from this workout</button>`, {
    onMount: (b, close) => b.addEventListener('click', e => {
      const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
      close();
      const arr = a.exercises;
      if (m === 'swap') return swapSheet(arr[xi].exId, id => { arr[xi] = { ...newActiveEx(id, arr[xi].target), note: arr[xi].note }; save(); render(); });
      if (m === 'up' && xi > 0) [arr[xi - 1], arr[xi]] = [arr[xi], arr[xi - 1]];
      if (m === 'down' && xi < arr.length - 1) [arr[xi + 1], arr[xi]] = [arr[xi], arr[xi + 1]];
      if (m === 'rm') arr.splice(xi, 1);
      save(); render();
    })
  });
};
A['hold-timer'] = d => { unlockAudio(); startRest(Number(d.sec)); toast('Hold! Timer started'); };

A['discard-workout'] = async () => {
  if (!await confirmSheet('Discard workout?', 'All sets logged in this session will be lost.', 'Discard')) return;
  store.s.active = null; ui.rest = null; save(); go('today');
};

A['finish-workout'] = async () => {
  const a = store.s.active;
  const done = a.exercises.reduce((n, x) => n + x.sets.filter(s => s.done).length, 0);
  const total = a.exercises.reduce((n, x) => n + x.sets.length, 0);
  if (!done) { toast('Complete at least one set first'); return; }
  if (done < total && !await confirmSheet('Finish workout?', `${total - done} set${total - done > 1 ? 's are' : ' is'} not ticked off. Unticked sets won't be saved.`, 'Finish', false)) return;
  // PRs
  const prs = [];
  for (const x of a.exercises) {
    const ds = x.sets.filter(s => s.done && Number(s.r) > 0);
    if (!ds.length) continue;
    const prev = exerciseHistory(x.exId);
    if (!prev.length) continue;
    const ex = EX[x.exId];
    if (isWeighted(ex) && ex.type === 'reps') {
      const best = Math.max(...ds.map(s => e1rm(Number(s.w) || 0, Number(s.r))));
      if (best > Math.max(...prev.map(p => p.e1rm)) + 0.01) prs.push(x.exId);
    } else {
      const reps = ds.reduce((n, s) => n + Number(s.r), 0);
      if (reps > Math.max(...prev.map(p => p.reps))) prs.push(x.exId);
    }
  }
  const w = {
    id: a.id, templateId: a.templateId, name: a.name, date: a.date,
    start: new Date(a.startedAt).toTimeString().slice(0, 5), durationMin: Math.max(1, Math.round((Date.now() - a.startedAt) / 60000)),
    exercises: a.exercises.map(x => ({ exId: x.exId, target: x.target, sets: x.sets.filter(s => s.done).map(s => { const dr = cleanDrops(s); return { w: Number(s.w) || 0, r: Number(s.r) || 0, done: true, ...(dr.length ? { drops: dr } : {}) }; }) })),
    notes: a.notes || '', prs
  };
  store.s.workouts.push(w);
  store.s.active = null; ui.rest = null;
  save();
  vibrate([60, 60, 120]);
  go('session/' + w.id + '?done=1');
};

// ---------------------------------------------------------------- programme (equipment × focus)
/** Replace workouts A/B/C with the generated programme; keeps a copy so it can be undone. */
export function applyProgramme(equipment, focus) {
  const p = store.s.profile;
  store.s.templatesPrev = { templates: clone(store.s.templates), equipment: p.equipment, focus: p.focus };
  Object.assign(store.s.templates, buildProgramme(equipment, focus));
  p.equipment = equipment; p.focus = focus; p.progVersion = PROG_VERSION;
}
function progUpdate() {
  const p = store.s.profile;
  const ch = Object.entries(PROG_CHANGES).filter(([v, c]) => Number(v) > (p.progVersion || 1) && c.focus === p.focus);
  return ch.length ? ch.map(([, c]) => c.text).join(' ') : '';
}
A['prog-update'] = () => { const p = store.s.profile; applyProgramme(p.equipment, p.focus); save(); render(); toast('Programme updated — undo any time'); };
A['prog-sheet'] = () => {
  const p = store.s.profile;
  let eq = p.equipment || 'home', fo = p.focus || 'balanced';
  const rec = focusDefault(p.sex);
  const body = () => `<h3 class="sheet-title">Your programme</h3>
    <div class="label">Where do you train?</div>
    <div class="opts">${EQUIPMENT.map(e => `<button class="opt sm ${eq === e.id ? 'on' : ''}" data-eq="${e.id}"><span class="grow"><b>${e.label}</b><span class="muted small">${e.sub}</span></span></button>`).join('')}</div>
    <div class="label mt">Focus</div>
    <div class="opts">${FOCUS.map(f => `<button class="opt sm ${fo === f.id ? 'on' : ''}" data-fo="${f.id}"><span class="grow"><b>${f.label}${f.id === rec ? ` <span class="pill tiny accent">most chosen by ${p.sex === 'female' ? 'women' : 'men'}</span>` : ''}</b><span class="muted small">${f.sub}</span></span></button>`).join('')}</div>
    <div class="label mt">Preview</div>
    <div class="prog-preview">${Object.entries(buildProgramme(eq, fo)).map(([id, t]) => `<div><b>${id}</b> <span class="muted small">${esc(t.focus)}</span><div class="small">${t.exercises.filter(e => !e.optional).map(e => esc(EX[e.id]?.name || e.id)).join(' · ')}</div></div>`).join('')}</div>
    <p class="muted tiny mt-s">Replaces workouts A, B and C (your history stays). You can undo, or edit any workout after.</p>
    <button class="btn primary full mt-s" data-ok>Use this programme</button>`;
  sheet(`<div data-body>${body()}</div>`, {
    tall: true,
    onMount: (b, close) => b.addEventListener('click', e => {
      const t = e.target.closest('[data-eq],[data-fo],[data-ok]'); if (!t) return;
      if (t.dataset.eq) eq = t.dataset.eq;
      if (t.dataset.fo) fo = t.dataset.fo;
      if (t.hasAttribute('data-ok')) { applyProgramme(eq, fo); save(); close(); render(); toast(`Programme: ${programmeLabel(eq, fo)}`); return; }
      b.querySelector('[data-body]').innerHTML = body();
    })
  });
};
A['prog-undo'] = async () => {
  if (!store.s.templatesPrev) return;
  if (!await confirmSheet('Restore previous workouts?', 'Puts back the workouts you had before the last programme change.', 'Restore', false)) return;
  const prev = store.s.templatesPrev, p = store.s.profile;
  store.s.templates = prev.templates || prev;   // (older saves kept just the templates)
  if (prev.equipment) { p.equipment = prev.equipment; p.focus = prev.focus; }
  store.s.templatesPrev = null; save(); render(); toast('Previous workouts restored');
};
export function trainingSourcesHTML() {
  return `<div class="srclist">${TRAINING_SOURCES.map(([k, t, u]) => `<div><b>${k}</b><span class="muted small">${esc(t)}</span><a class="accent-text small" href="${u}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.', ''))} ↗</a></div>`).join('')}</div>`;
}
