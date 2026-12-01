// Ranked: strength rating per muscle group vs real strength standards (see rank.js).
import { store, todayKey, fmtDate, fmtKg } from './store.js';
import { EX } from './data-exercises.js';
import { STANDARDS } from './data-standards.js';
import { A, view } from './core.js';
import { esc, icon, sheet, lineChart, fmt } from './ui.js';
import {
  GROUPS, TIERS, SCORED, computeRank, rankHistory, tierOf, percentileOf, levelOf, nextStep, decayFactor,
  RANK_SOURCES, REP_CAP, GRACE_DAYS
} from './rank.js';

let seq = 0;
/** Hexagonal rank badge. */
export function emblem(rp, size = 64, placed = true) {
  const t = tierOf(rp), id = 'em' + (++seq);
  const c = placed ? t.color : '#6f7886';
  const hex = s => [[50, 50 - 46 * s], [50 + 40 * s, 50 - 23 * s], [50 + 40 * s, 50 + 23 * s], [50, 50 + 46 * s], [50 - 40 * s, 50 + 23 * s], [50 - 40 * s, 50 - 23 * s]].map(p => p.join(',')).join(' ');
  const mark = !placed ? '?' : t.id === 'champion' ? '★' : t.div;
  const pips = placed && t.id !== 'champion' ? [0, 1, 2, 3].map(i => `<circle cx="${35 + i * 10}" cy="86" r="3" fill="${i <= ['IV', 'III', 'II', 'I'].indexOf(t.div) ? '#fff' : 'rgba(255,255,255,.28)'}"/>`).join('') : '';
  return `<svg class="emblem" width="${size}" height="${size}" viewBox="0 0 100 100" aria-label="${esc(placed ? t.label : 'Unranked')}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".55"/></linearGradient></defs>
    <polygon points="${hex(1)}" fill="url(#${id})"/>
    <polygon points="${hex(.74)}" fill="rgba(0,0,0,.35)" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
    <text x="50" y="${t.id === 'champion' && placed ? 60 : 58}" text-anchor="middle" font-size="${mark.length > 2 ? 22 : 26}" font-weight="800" fill="#fff" font-family="inherit">${mark}</text>${pips}</svg>`;
}

const groupStatus = g => {
  if (!g.placed) return { cls: 'miss', text: 'Unranked — log a scored lift' };
  if (g.daysSince > GRACE_DAYS) return { cls: 'danger', text: `Decaying · ${Math.max(1, Math.round((1 - decayFactor(g.daysSince)) * 100))}% lost` };
  if (g.daysSince >= GRACE_DAYS - 7) return { cls: 'warn', text: `Decay in ${GRACE_DAYS - g.daysSince + 1} day${GRACE_DAYS - g.daysSince ? 's' : ''}` };
  return { cls: '', text: g.daysSince === 0 ? 'Trained today' : g.daysSince === 1 ? 'Trained yesterday' : `Trained ${g.daysSince} days ago` };
};
const rpBar = (rp, color) => { const t = tierOf(rp); return `<div class="rpbar"><i style="width:${Math.round(Math.max(0, Math.min(1, t.frac)) * 100)}%;background:${color || t.color}"></i></div>`; };
const liftText = e => e.unit === 'reps'
  ? `${e.set.w > 0 ? `+${fmtKg(e.set.w)} kg × ` : ''}${e.set.r} reps${e.set.w > 0 ? ` ≈ ${Math.round(e.value)} bodyweight reps` : ''}`
  : `${fmtKg(e.set.w)} kg × ${e.set.r}${e.set.r > REP_CAP ? ` (${REP_CAP} reps counted)` : ''} → 1RM ≈ ${fmtKg(Math.round(e.value * 2) / 2)} kg`;

view('rank', r => {
  const R = computeRank();
  const t = tierOf(R.overall);
  const hist = rankHistory(16);
  const peak = hist.reduce((m, p) => Math.max(m, p.v), R.overall);
  const prevWeek = hist.length > 1 ? hist[hist.length - 2].v : null;
  const wk = prevWeek == null ? null : R.overall - prevWeek;
  const none = !store.s.workouts.length;
  const sexTxt = R.sex === 'female' ? 'women' : 'men';

  const hero = `<div class="card rank-hero" style="--tier:${t.color}">
    ${emblem(R.overall, 108, R.placed > 0)}
    <div class="eyebrow">Overall rank</div>
    <h2>${R.placed ? esc(t.label) : 'Unranked'}</h2>
    <div class="rp tnum">${fmt(R.overall)} <small>RP</small>${wk != null && wk !== 0 ? ` <span class="delta ${wk > 0 ? 'up' : 'down'}">${wk > 0 ? '+' : '−'}${fmt(Math.abs(wk))} this week</span>` : ''}</div>
    ${t.next ? `${rpBar(R.overall)}<div class="muted small">${fmt(t.toNext)} RP to <b>${esc(t.next)}</b></div>` : '<div class="muted small">Top tier reached.</div>'}
    <div class="muted small mt-s">Average level <b>${levelOf(R.overall)}</b> · roughly stronger than ${percentileOf(R.overall)}% of lifting ${sexTxt} your weight and age${peak > R.overall ? ` · peak ${esc(tierOf(peak).label)}` : ''}</div>
    ${R.placed < GROUPS.length ? `<div class="placement small mt-s">Placement: ${R.placed}/${GROUPS.length} muscle groups ranked. Unranked groups count as 0, so train them all.</div>` : ''}
  </div>`;

  const cards = GROUPS.map(g0 => {
    const g = R.groups[g0.id], gt = tierOf(g.rp), st = groupStatus(g);
    return `<button class="rank-g" data-a="rank-group" data-g="${g.id}" style="--tier:${g.placed ? gt.color : 'var(--text-3)'}">
      ${emblem(g.rp, 46, g.placed)}
      <div class="grow"><b>${esc(g.label)}</b>
        <div class="small"><span class="tier-t">${g.placed ? esc(gt.label) : 'Unranked'}</span> <span class="muted tnum">${fmt(g.rp)}</span></div>${rpBar(g.rp)}
        <div class="tiny ${st.cls}">${esc(st.text)}</div></div></button>`;
  }).join('');

  // the most useful next goal: the weakest ranked group's next division
  let goal = '';
  const weakest = GROUPS.map(g => R.groups[g.id]).sort((a, b) => a.rp - b.rp)[0];
  if (!none && weakest) {
    if (!weakest.placed) goal = `Log any scored ${esc(weakest.label.toLowerCase())} exercise to get placed.`;
    else {
      const e = weakest.id === 'arms' ? ([weakest.biceps, weakest.triceps].filter(Boolean).sort((a, b) => a.rp - b.rp)[0]) : weakest.best;
      const missing = weakest.id === 'arms' && (!weakest.biceps || !weakest.triceps) ? (!weakest.biceps ? 'a biceps curl' : 'a triceps exercise') : null;
      const n = nextStep(e);
      goal = missing ? `Arms need both: log ${missing} — it counts as 0 until you do.`
        : n ? `<b>${esc(EX[e.exId].name)}</b>: ${esc(n.text)} → ${esc(weakest.label)} ${esc(n.label)}` : '';
    }
  }

  const chart = hist.length > 1 ? `<div class="card"><div class="card-h"><h3>${icon('chart', 18)} Rating history</h3><span class="muted small">weekly</span></div>
    ${lineChart({ series: [{ label: 'RP', color: t.color, points: hist, dots: true }], yFmt: v => fmt(v), height: 160 })}</div>` : '';

  const ladder = `<div class="card"><h3>Tiers</h3><div class="ladder">${TIERS.map(x => `<div class="${x.id === t.id && R.placed ? 'on' : ''}"><i style="background:${x.color}"></i><b>${x.name}</b><span class="muted small">${x.min}+ · ${esc(x.means)}</span></div>`).join('')}</div>
    <p class="muted small mt-s">Each tier has divisions IV → I (125 RP each). The percentages compare you with people who log lifts on Strength Level, who are already stronger than the general population.</p></div>`;

  return {
    title: 'Ranked', back: r.params.from || 'progress?tab=strength', tab: 'progress',
    html: none ? `<div class="empty">${emblem(0, 96, false)}<p>Finish a workout to get your first rank.</p><button class="btn primary" data-a="go" data-to="train">Start training</button></div>${howCard()}` :
      `${hero}${goal ? `<div class="card tight goal-card">${icon('target', 18)}<div class="grow small"><div class="eyebrow">Next promotion</div>${goal}</div></div>` : ''}
      <div class="rank-grid">${cards}</div>${chart}${ladder}${howCard()}`
  };
});

function howCard() {
  const p = store.s.profile;
  return `<div class="card"><h3>${icon('info', 18)} How the score works</h3>
    <ul class="why small">
      <li>Every ticked set gets an estimated 1-rep max (Epley formula). <b>Only the first ${REP_CAP} reps count</b>: beyond that the estimate stops being reliable, so heavy sets score more than long light ones.</li>
      <li>That estimate is compared with real data: Strength Level's standards for <b>the same exercise</b>, your sex (${p.sex === 'female' ? 'female' : 'male'}), your bodyweight on that day and your age (${p.age || '?'}).</li>
      <li>Beginner / Novice / Intermediate / Advanced / Elite = stronger than 5 / 20 / 50 / 80 / 95% of their lifters → 500 / 1000 / 1500 / 2000 / 2500 RP.</li>
      <li>Each muscle group takes its best exercise. <b>Arms = average of biceps and triceps</b>; overall = average of all six groups, with unranked groups counted as 0.</li>
      <li><b>Decay:</b> after ${GRACE_DAYS} days without training a lift, its credit drops 2.5% a week (down to 70%). Strength holds for a few weeks off, then fades.</li>
      <li>Bodyweight moves are scored on reps. Added weight is converted to extra reps; a push-up moves about 64% of your bodyweight.</li>
      <li>Dumbbell weights are <b>one dumbbell</b>; barbell = total bar weight. Machines differ between gyms, so treat those ranks as rough.</li>
    </ul>
    <div class="srclist">${RANK_SOURCES.map(([k, d, u]) => `<a href="${u}" target="_blank" rel="noopener"><b>${esc(k)}</b><span>${esc(d)}</span></a>`).join('')}</div></div>`;
}

A['rank-group'] = d => {
  const R = computeRank(), g = R.groups[d.g], gt = tierOf(g.rp);
  const rows = g.exercises.map(e => {
    const n = nextStep(e), et = tierOf(e.rp), std = STANDARDS[e.slug], m = SCORED[e.exId];
    const L = e.L.map(v => e.unit === 'reps' ? Math.round(v) : fmtKg(Math.round(v * 2) / 2));
    return `<div class="rank-ex"><div class="row between"><b>${esc(EX[e.exId].name)}</b><span class="tnum">${fmt(e.rp)} RP</span></div>
      <div class="small">${esc(et.label)} · ${levelOf(e.rp)}${m.part ? ` · ${m.part}` : ''}${e.decay < 1 ? ` · <span class="danger">decayed to ${Math.round(e.decay * 100)}%</span>` : ''}</div>
      <div class="muted small">Best: ${esc(liftText(e))} (${fmtDate(e.date)}, at ${fmtKg(Math.round(e.bw * 10) / 10)} kg bodyweight)</div>
      <div class="stdrow tnum">${['Beg', 'Nov', 'Int', 'Adv', 'Elite'].map((l, i) => `<span class="${e.value >= e.L[i] ? 'hit' : ''}"><em>${l}</em>${L[i]}</span>`).join('')}</div>
      <div class="muted tiny">${e.unit === 'reps' ? 'Max reps' : '1RM kg'} for your sex, weight and age · ${m.proxy ? `scored with ${esc(m.proxy)} standards · ` : ''}${std ? `based on ${fmt(std.n)} lifts` : ''}</div>
      <div class="row between center mt-xs">${n ? `<span class="small accent-text">${icon('target', 13)} ${esc(n.text)} → ${esc(n.label)}</span>` : '<span></span>'}
        <button class="linkish small muted" data-close data-a="go" data-to="session/${e.workoutId}?edit=1">${icon('edit', 13)} Wrong? Edit</button></div></div>`;
  }).join('');
  const armsNote = g.id === 'arms' ? `<p class="muted small">Arms = (best biceps ${fmt(g.biceps?.rp || 0)} + best triceps ${fmt(g.triceps?.rp || 0)}) ÷ 2.${!g.biceps || !g.triceps ? ` Log ${!g.biceps ? 'a curl' : 'a triceps exercise'} to stop it counting as 0.` : ''}</p>` : '';
  sheet(`<div class="row gap center">${emblem(g.rp, 64, g.placed)}<div><h2>${esc(g.label)}</h2><div class="muted">${g.placed ? `${esc(gt.label)} · ${fmt(g.rp)} RP` : 'Unranked'}</div></div></div>
    ${armsNote}
    ${rows || `<p class="muted">No scored ${esc(g.label.toLowerCase())} lifts yet. Scored exercises: ${Object.keys(SCORED).filter(id => SCORED[id].g === g.id && EX[id]).map(id => esc(EX[id].name)).join(', ')}.</p>`}
    <p class="muted tiny mt">Band, timed and core exercises aren't ranked: there's no fair strength standard for them.</p>`, { tall: true });
};

/** Before → after rank card for a finished session (session page). */
export function sessionRankCard(w) {
  if (!w.exercises.some(x => SCORED[x.exId] && x.sets.length)) return '';
  const before = computeRank(w.date, { exclude: w.id }), after = computeRank(w.date);
  const d = after.overall - before.overall;
  const tb = tierOf(before.overall), ta = tierOf(after.overall);
  const promoted = before.placed && ta.label !== tb.label && d > 0;
  const chips = GROUPS.map(g => {
    const a = after.groups[g.id], b = before.groups[g.id], dd = a.rp - b.rp;
    if (!dd && a.placed === b.placed) return '';
    const up = tierOf(a.rp).label !== tierOf(b.rp).label || (a.placed && !b.placed);
    return `<span class="rchip ${dd > 0 ? 'up' : dd < 0 ? 'down' : ''}">${esc(g.label)} ${dd >= 0 ? '+' : '−'}${fmt(Math.abs(dd))}${up ? ` · ${b.placed ? '▲' : 'placed'} ${esc(tierOf(a.rp).label)}` : ''}</span>`;
  }).join('');
  return `<button class="card rank-sess${promoted ? ' promo' : ''}" data-a="go" data-to="rank?from=${encodeURIComponent('session/' + w.id)}" style="--tier:${ta.color}">
    <div class="row gap center">${emblem(after.overall, 56, after.placed > 0)}
      <div class="grow"><div class="eyebrow">${promoted ? 'Promoted!' : 'Ranked'}</div><b>${esc(after.placed ? ta.label : 'Unranked')}</b> <span class="tnum">${fmt(after.overall)} RP</span>
      <div class="small ${d > 0 ? 'ok' : 'muted'}">${d > 0 ? `+${fmt(d)} RP this session` : d < 0 ? `−${fmt(-d)} RP` : 'No change — beat your best sets to gain RP'}</div></div>${icon('right', 18)}</div>
    ${chips ? `<div class="rchips">${chips}</div>` : ''}</button>`;
}

/** Compact rank card for Today, with decay warnings. */
export function todayRankCard() {
  if (!store.s.workouts.length) return '';
  const R = computeRank(), t = tierOf(R.overall);
  const warn = GROUPS.map(g => R.groups[g.id]).filter(g => g.placed && g.daysSince >= GRACE_DAYS - 7).sort((a, b) => b.daysSince - a.daysSince)[0];
  const st = warn ? groupStatus(warn) : null;
  return `<button class="card tight rank-today" data-a="go" data-to="rank?from=today" style="--tier:${t.color}">
    ${emblem(R.overall, 44, R.placed > 0)}
    <div class="grow"><div class="row between"><b>${esc(R.placed ? t.label : 'Unranked')}</b><span class="tnum small">${fmt(R.overall)} RP</span></div>
      ${t.next ? rpBar(R.overall) : ''}
      <div class="tiny ${st ? st.cls : 'muted'}">${st ? `${esc(warn.label)}: ${esc(st.text.toLowerCase())}` : t.next ? `${fmt(t.toNext)} RP to ${esc(t.next)}` : 'Top tier'}</div></div>${icon('right', 16)}</button>`;
}
