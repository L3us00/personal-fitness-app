// Entry: Today dashboard, More / settings pages, boot.
import {
  store, save, syncNow, replaceState, resetAll, USER, KEY_SECRET, HOSTED, api, todayKey, addDays, weekStart, parseKey, fmtDate, DOW, dayType, dayTypeInfo,
  workoutsOn, totals, foodOn, avgWeightAround, weightTrend, waistSeries, daysBetween, bmr, tdee, energyPlan, isFreshAccount
} from './store.js';
import { EX } from './data-exercises.js';
import { TIPS, GUIDE, DAY_TYPES, PLAN_MEALS } from './data-plan.js';
import { ui, A, C, view, go, render } from './core.js';
import { esc, icon, sheet, toast, confirmSheet, ring, macroRow, fmt, num, bar } from './ui.js';
import './views-train.js';
import { tutBtn } from './views-train.js';
import './views-food.js';
import { breakdown, sourcesCard } from './views-setup.js';
import { programmeLabel } from './programmes.js';
import { recalDue } from './views-recal.js';
import { deloadBanner } from './views-train.js';
import { logWeightSheet, numberSheet } from './views-progress.js';
import { todayRankCard } from './views-rank.js';
import { todayDietCard } from './views-diet.js';
import { runScheduled } from './diet.js';

// ====================================================================== TODAY
view('today', () => {
  const k = todayKey(), T = store.s.targets, p = store.s.profile;
  const type = dayType(k), info = dayTypeInfo(type);
  const dd = store.s.days[k] || {};
  const t = totals(foodOn(k));
  const h = new Date().getHours();
  const greet = h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const done = workoutsOn(k);
  const a = store.s.active;

  // ---- plan card
  let plan;
  if (a) {
    const n = a.exercises.reduce((x, e) => x + e.sets.filter(s => s.done).length, 0), tot = a.exercises.reduce((x, e) => x + e.sets.length, 0);
    plan = `<div class="card plan live"><div class="eyebrow">${icon('timer', 14)} In progress</div><h2>${esc(a.name)}</h2>
      <div class="muted">${n}/${tot} sets · <span data-elapsed="${a.startedAt}"></span></div>
      <button class="btn primary full mt" data-a="go" data-to="workout">${icon('play', 18)} Resume workout</button></div>`;
  } else if (done.length) {
    const w = done[done.length - 1];
    plan = `<div class="card plan done"><div class="eyebrow">${icon('check', 14)} Done today</div><h2>${esc(w.name)}</h2>
      <div class="muted">${w.durationMin} min · ${w.exercises.reduce((x, e) => x + e.sets.length, 0)} sets${w.prs?.length ? ` · ${w.prs.length} PR 🏆` : ''}</div>
      <div class="row gap-s mt"><button class="btn ghost grow" data-a="go" data-to="session/${w.id}">View summary</button><button class="btn ghost" data-a="day-sheet" data-k="${k}">${icon('more', 18)}</button></div></div>`;
  } else if (info.tpl) {
    const exs = info.tpl.exercises.filter(e => !e.optional || store.s.settings.showOptional);
    plan = `<div class="card plan" style="--plan:${info.color}"><div class="row between"><div class="eyebrow">Today's training</div><button class="linkish small muted" data-a="day-sheet" data-k="${k}">Change</button></div>
      <h2>${esc(info.tpl.name)}</h2><div class="muted">${esc(info.tpl.focus || '')} · ${exs.length} exercises</div>
      <div class="exchips">${exs.map(e => `<button class="exchip" data-a="tutorial" data-id="${e.id}">${icon('play', 12)} ${esc(EX[e.id]?.name || e.id)}</button>`).join('')}</div>
      <button class="btn primary full mt" data-a="start-workout" data-t="${type}">${icon('play', 18)} Start workout</button></div>`;
  } else if (info.kind === 'sport') {
    plan = `<div class="card plan" style="--plan:${info.color}"><div class="row between"><div class="eyebrow">Today</div><button class="linkish small muted" data-a="day-sheet" data-k="${k}">Change</button></div>
      <h2>${icon('ball', 24)} ${esc(p.sport || 'Sport')} day</h2>
      <p class="muted">Keep it enjoyable. Warm up your shoulders and hips first, hydrate (+500–750 ml), and don't add hard leg work today.</p>
      <button class="btn ${dd.sport ? 'ghost' : 'primary'} full mt" data-a="toggle-activity" data-k="${k}" data-kind="sport">${dd.sport ? icon('check', 18) + ' Logged — tap to undo' : 'Mark session done'}</button></div>`;
  } else if (info.kind === 'cardio') {
    plan = `<div class="card plan" style="--plan:${info.color}"><div class="eyebrow">Today</div><h2>${icon('walk', 24)} Easy cardio</h2><p class="muted">20–30 min easy cycling or brisk walking — you should be able to talk.</p>
      <button class="btn ${dd.cardio ? 'ghost' : 'primary'} full mt" data-a="toggle-activity" data-k="${k}" data-kind="cardio">${dd.cardio ? icon('check', 18) + ' Logged' : 'Mark done'}</button></div>`;
  } else {
    plan = `<div class="card plan" style="--plan:${info.color}"><div class="row between"><div class="eyebrow">Today</div><button class="linkish small muted" data-a="day-sheet" data-k="${k}">Change</button></div>
      <h2>${icon('bed', 24)} Rest day</h2><p class="muted">Recovery is when muscle is built. A relaxed walk toward your step goal is perfect.</p></div>`;
  }

  // ---- week strip
  const ws = weekStart(k);
  const strip = [...Array(7)].map((_, i) => {
    const d = addDays(ws, i), tp = dayType(d), inf = dayTypeInfo(tp);
    const dn = workoutsOn(d).length > 0 || (inf.kind === 'sport' && store.s.days[d]?.sport) || (inf.kind === 'cardio' && store.s.days[d]?.cardio);
    const lbl = inf.tpl ? (inf.tpl.short || tp) : inf.kind === 'sport' ? icon('ball', 14) : inf.kind === 'rest' ? '·' : inf.kind === 'cardio' ? icon('walk', 14) : 'R';
    return `<button class="wd ${d === k ? 'today' : ''} ${dn ? 'done' : ''} ${d < k && !dn && inf.kind === 'lift' && d >= (store.s.profile.startDate || d) ? 'miss' : ''}" data-a="day-sheet" data-k="${d}" style="--c:${inf.color}">
      <span>${DOW[parseKey(d).getDay()][0]}</span><b>${dn ? icon('check', 14) : lbl}</b></button>`;
  }).join('');

  // ---- trackers
  const avgW = avgWeightAround(k, 7);
  const tracker = (ic, label, val, unit, target, act, extra = '') => `<button class="tracker" data-a="${act}">
    <div class="row between"><span class="tr-ic">${icon(ic, 18)}</span>${extra}</div>
    <div class="tr-val tnum">${val}<small>${unit}</small></div><div class="muted small">${label}</div>${target ? bar(target[0], target[1], 'var(--accent)', 4) : ''}</button>`;

  const nudges = [];
  const wl = waistSeries(); const lw = wl[wl.length - 1];
  if (!lw || daysBetween(lw.k, k) >= 14) nudges.push(`<button class="nudge" data-a="go" data-to="progress?tab=body">${icon('ruler', 18)}<span class="grow">Waist measurement due (every 2 weeks)</span>${icon('right', 16)}</button>`);
  if (!p.lastPhoto || daysBetween(p.lastPhoto, k) >= 30) nudges.push(`<button class="nudge" data-a="go" data-to="progress?tab=photos">${icon('camera', 18)}<span class="grow">Monthly progress photo due</span>${icon('right', 16)}</button>`);
  if (recalDue()) nudges.unshift(`<button class="nudge accent" data-a="recal-open">${icon('sync', 18)}<span class="grow">Monthly check-in: recalibrate food & training</span>${icon('right', 16)}</button>`);
  if (!dd.weight && h < 13) nudges.unshift(`<button class="nudge accent" data-a="log-weight">${icon('scale', 18)}<span class="grow">Log this morning's weight</span>${icon('plus', 16)}</button>`);

  const tip = TIPS[(parseKey(k).getTime() / 86400000 | 0) % TIPS.length];

  return {
    title: `${greet}${(p.name || ui.viewerName) ? ', ' + (p.name || ui.viewerName) : ''}`, eyebrow: fmtDate(k, { full: true }), tab: 'today',
    html: `${setupPrompt()}${deloadBanner()}${todayDietCard()}${plan}${todayRankCard()}
      <div class="weekstrip">${strip}</div>
      <div class="card summary" data-a="go" data-to="food" role="button">
        <div class="card-h"><h3>${icon('flame', 18)} Nutrition</h3><span class="muted small">tap to log ${icon('right', 14)}</span></div>
        <div class="row center gap">${ring(t.kcal, T.kcal, { label: fmt(Math.abs(T.kcal - t.kcal)), sub: T.kcal - t.kcal >= 0 ? 'kcal left' : 'kcal over', size: 112, stroke: 11 })}
          <div class="grow">${macroRow('Protein', t.p, T.protein, 'var(--protein)')}${macroRow('Carbs', t.c, T.carbs, 'var(--carbs)')}${macroRow('Fat', t.f, T.fat, 'var(--fat)')}</div></div>
      </div>
      <div class="trackers">
        ${tracker('drop', 'Water', num((dd.water || 0) / 1000, 2), ' L', [dd.water || 0, T.water], 'water-quick', `<span class="mini-plus" >+250</span>`)}
        ${tracker('steps', 'Steps', dd.steps ? fmt(dd.steps) : '–', '', [dd.steps || 0, T.steps], 'log-steps')}
        ${tracker('moon', 'Sleep', dd.sleep ? num(dd.sleep, 1) : '–', ' h', [dd.sleep || 0, T.sleep], 'log-sleep')}
        ${tracker('scale', 'Weight · 7d avg ' + (avgW ? num(avgW, 1) : '–'), dd.weight ? num(dd.weight, 1) : '–', ' kg', null, 'log-weight')}
      </div>
      ${nudges.join('')}
      ${checklistCard()}
      <div class="card tip">${icon('sparkle', 18)}<p>${esc(tip)}</p></div>`
  };
});
A['water-quick'] = () => { const k = todayKey(); const dd = store.s.days[k] = store.s.days[k] || {}; dd.water = (dd.water || 0) + 250; save(); render(); toast(`${icon('drop', 16)} +250 ml · ${num(dd.water / 1000, 2)} L today`); };
A['log-steps'] = () => { const k = todayKey(); numberSheet({ title: 'Steps today', sub: 'Copy from your phone\'s health app. Goal: 8,000–10,000.', unit: 'steps', value: store.s.days[k]?.steps || 8000, step: 500, decimals: 0, onSave: v => { (store.s.days[k] = store.s.days[k] || {}).steps = v; } }); };
A['log-sleep'] = () => { const k = todayKey(); numberSheet({ title: 'Sleep last night', sub: 'Aim for 7–9 hours.', unit: 'hours', value: store.s.days[k]?.sleep || 7.5, step: 0.25, decimals: 2, onSave: v => { (store.s.days[k] = store.s.days[k] || {}).sleep = v; } }); };

function checklistCard() {
  const k = todayKey(), T = store.s.targets;
  const ws = weekStart(k);
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const elapsed = days.filter(d => d <= k);
  const liftDays = days.filter(d => { const i = dayTypeInfo(dayType(d)); return i.tpl && dayType(d) !== 'R'; });
  const wk = store.s.workouts.filter(w => days.includes(w.date) && w.templateId !== 'R');
  const items = liftDays.map(d => {
    const tp = dayType(d);
    const ok = wk.some(w => w.templateId === tp) || workoutsOn(d).some(w => w.templateId !== 'R');
    return { ok, text: `${DOW[parseKey(d).getDay()]} — ${dayTypeInfo(tp).label}` };
  });
  const foodDays = elapsed.filter(d => foodOn(d).length);
  const pHit = foodDays.filter(d => totals(foodOn(d)).p >= T.protein * 0.9).length;
  const avgK = foodDays.length ? foodDays.reduce((a, d) => a + totals(foodOn(d)).kcal, 0) / foodDays.length : 0;
  const sportPlanned = days.filter(d => DAY_TYPES[dayType(d)]?.kind === 'sport').length;
  const sportDone = days.filter(d => store.s.days[d]?.sport).length;
  const stepsArr = elapsed.map(d => store.s.days[d]?.steps).filter(Boolean);
  const sleepArr = elapsed.map(d => store.s.days[d]?.sleep).filter(Boolean);
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  items.push(
    { ok: foodDays.length > 0 && pHit === foodDays.length, text: `~${T.protein} g protein daily`, sub: `${pHit}/${foodDays.length} days` },
    { ok: foodDays.length > 0 && Math.abs(avgK - T.kcal) <= T.kcal * 0.07, text: 'Near calorie target on average', sub: foodDays.length ? `${fmt(avgK)} avg` : 'no logs' },
    { ok: sportPlanned > 0 && sportDone >= sportPlanned, text: 'Planned sport sessions', sub: `${sportDone}/${sportPlanned}` },
    { ok: stepsArr.length > 0 && mean(stepsArr) >= 8000, text: 'Daily step target', sub: stepsArr.length ? `${fmt(mean(stepsArr))} avg` : '–' },
    { ok: sleepArr.length > 0 && mean(sleepArr) >= 7, text: 'Sleep 7–9 hours', sub: sleepArr.length ? `${num(mean(sleepArr), 1)} h avg` : '–' }
  );
  const n = items.filter(i => i.ok).length;
  return `<div class="card"><div class="card-h"><h3>${icon('check', 18)} Weekly habits</h3><span class="tnum muted">${n}/${items.length}</span></div>
    ${bar(n, items.length, 'var(--accent)', 6)}
    <div class="checklist">${items.map(i => `<div class="ck ${i.ok ? 'ok' : ''}"><span class="cb">${icon('check', 13)}</span><span class="grow">${esc(i.text)}</span>${i.sub ? `<span class="muted small">${esc(i.sub)}</span>` : ''}</div>`).join('')}</div></div>`;
}

function setupPrompt() {
  const p = store.s.profile;
  if (p.setupDone || p.setupDismissed) return '';
  return `<div class="card setup-cta"><div class="row between"><div class="eyebrow">${icon('sparkle', 14)} ${p.setupSkipped ? 'Finish setting up' : 'New'}</div><button class="iconbtn sm" data-a="setup-dismiss" aria-label="Dismiss">${icon('x', 16)}</button></div>
    <h3>Personalise your calories & nutrients</h3>
    <p class="muted small">Tell the app your job, training, sports and target weight — it works out your maintenance calories, protein and daily needs from NIH, WHO and sports-nutrition guidelines. Takes about 2 minutes.</p>
    <button class="btn primary full mt-s" data-a="setup-open">Set up my profile</button></div>`;
}
A['setup-dismiss'] = () => { store.s.profile.setupDismissed = true; save(); render(); toast('You can set it up any time: More → Profile'); };

// ====================================================================== MORE
view('more', () => {
  if (ui.account?.admin && !ui.people) loadPeople();
  const p = store.s.profile, s = store.sync;
  const item = (to, ic, label, sub = '') => `<button class="listrow" data-a="go" data-to="${to}"><span class="li-ic">${icon(ic, 20)}</span><div class="grow"><div>${label}</div>${sub ? `<div class="muted small">${sub}</div>` : ''}</div>${icon('right', 18)}</button>`;
  return {
    title: 'More', tab: 'more',
    html: `<div class="card profile-card"><div class="avatar">${esc(initials(p.name || ui.viewerName))}</div><div class="grow"><b>${esc(p.name || ui.viewerName || 'Your profile')}</b><div class="muted small">${p.height} cm · start ${num(p.startWeight, 1)} kg → ${num(p.targetWeight, 1)} kg</div></div><button class="iconbtn" data-a="go" data-to="profile">${icon('edit', 20)}</button></div>
      ${HOSTED ? hostedAccountCard() : ''}
      ${ui.account?.admin ? inviteCard() : ''}
      <div class="card" ${HOSTED ? 'hidden' : ''}><div class="card-h"><h3>${icon('globe', 18)} My account link</h3>${USER ? `<span class="pill accent">${esc(USER)}</span>` : '<span class="pill">no account</span>'}</div>
        ${USER ? `<p class="muted small">${lanInfo?.publicUrl ? 'Works on any network — mobile data or any Wi-Fi.' : 'Internet link not active yet (optional: run tools/setup_tunnel.py on the PC) — this one works on your home Wi-Fi.'} Keep it private: the link is the password.</p>
        <div class="linkbox tnum" id="acct-link">${esc(accountLink())}</div>
        <div class="row gap-s mt-s"><button class="btn primary grow sm" data-a="copy-link">${icon('copy', 16)} Copy link</button><button class="btn ghost sm" data-a="account-sheet">Switch</button></div>`
      : `<p class="muted small">Create a personal account to get your own link (handy if family also uses this app).</p><button class="btn primary full mt-s sm" data-a="account-sheet">Create my account</button>`}</div>
      <div class="card flush">
        ${item('profile', 'target', 'Profile & nutrition targets', `${fmt(store.s.targets.kcal)} kcal · ${store.s.targets.protein} g protein`)}
        <button class="listrow" data-a="recal-open"><span class="li-ic">${icon('sync', 20)}</span><div class="grow"><div>Recalibrate food & training</div><div class="muted small">${p.lastCalibrated ? `Last check-in ${fmtDate(p.lastCalibrated)}` : 'Monthly check-in — answers + your logs'}</div></div>${icon('right', 18)}</button>
        ${item('diet?from=more', 'flame', 'Auto diet', 'Weekly calorie updates · diet breaks · 12-month plan')}
        ${item('rank?from=more', 'trophy', 'Ranked', 'Your strength rank per muscle group')}
        ${item('schedule', 'calendar', 'Weekly schedule')}
        ${item('train?tab=plans', 'dumbbell', 'Edit workouts')}
        ${item('guide', 'book', 'Programme guide', 'Strategy, principles, abs, recovery')}
      </div>
      <div class="card flush">
        ${item('settings', 'gear', 'Settings', 'Rest timer, increments, theme')}
        ${item('data', 'sync', 'Data & sync', s.status === 'ok' ? 'Synced with PC ✓' : s.status === 'error' ? 'PC not reachable' : s.status)}
        ${item('install', 'phone', 'Install on your phone')}
      </div>
      <p class="muted small center-text">Recomp · runs on your PC · works offline</p>`
  };
});

function inviteCard() {
  const list = ui.people;
  const rows = !list ? '<p class="muted small">Loading…</p>'
    : list.filter(a => a.slug !== USER).map((a, i) => `<div class="listrow"><span class="li-ic">${esc(initials(a.name))}</span><div class="grow"><div>${esc(a.name)}</div><div class="muted small">has their own private data</div></div>
        <button class="btn ghost sm" data-a="copy-text" data-i="${i}">${icon('copy', 16)} Link</button></div>`).join('') || '<p class="muted small">Nobody invited yet.</p>';
  return `<div class="card"><div class="card-h"><h3>${icon('plus', 18)} Invite people</h3><span class="muted small">you're the owner</span></div>
    <p class="muted small">Each person gets their own link. They just tap it: no sign-up, no install, and nobody sees anyone else's logs.</p>
    <div class="mt-s">${rows}</div>
    <button class="btn primary full mt-s sm" data-a="invite">${icon('plus', 16)} Invite someone</button></div>`;
}
async function loadPeople() {
  try { const r = await fetch(api('/api/accounts')); if (r.ok) { ui.people = await r.json(); if (location.hash.startsWith('#/more')) render(); } } catch { }
}
async function copyText(text, el) {
  try { await navigator.clipboard.writeText(text); toast('Link copied ✓'); }
  catch { if (el) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } toast('Link selected — copy it'); }
}
A['copy-text'] = d => {
  const others = (ui.people || []).filter(a => a.slug !== USER);
  const p = others[Number(d.i)]; if (p) copyText(p.link);
};
A.invite = () => {
  sheet(`<h3 class="sheet-title">Invite someone</h3>
    <p class="muted small">They get their own account with the full programme. You can tailor their targets later from their phone.</p>
    <label class="label mt" for="invite-name">Their name</label><input class="input" id="invite-name" data-name placeholder="e.g. Ahmad" autocomplete="off">
    <div data-out></div>
    <button class="btn primary full mt" data-ok>Create invite link</button>`, {
    onMount: (b) => {
      const inp = b.querySelector('[data-name]'); setTimeout(() => inp.focus(), 250);
      b.querySelector('[data-ok]').onclick = async () => {
        const name = inp.value.trim(); if (!name) return toast('Enter their name');
        try {
          const r = await fetch(api('/api/accounts'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
          const j = await r.json(); if (!r.ok) throw new Error(j.error);
          b.querySelector('[data-out]').innerHTML = `<div class="label mt">${j.created ? 'Invite link for ' : 'Existing link for '}${esc(j.name)}</div>
            <div class="linkbox tnum" id="invite-link">${esc(j.link)}</div>
            <button class="btn ghost full mt-s sm" data-copy>${icon('copy', 16)} Copy link</button>
            <p class="muted small mt-s">Send it on WhatsApp or Telegram. The link is their password, so send it only to them.</p>`;
          b.querySelector('[data-copy]').onclick = () => copyText(j.link, b.querySelector('#invite-link'));
          b.querySelector('[data-ok]').hidden = true;
          ui.people = null; loadPeople();
        } catch (e) { toast(esc(e.message || 'Could not create the invite')); }
      };
    }
  });
};
function hostedAccountCard() {
  const st = store.sync.status;
  const synced = st === 'ok' || st === 'syncing';
  return `<div class="card"><div class="card-h"><h3>${icon('globe', 18)} Your link</h3><span class="pill ${synced ? 'ok' : ''}">${synced ? 'synced' : 'this device'}</span></div>
    <p class="muted small">${synced ? 'Your data is saved privately to your claude.ai account, so it follows you to any phone or computer where you sign in.' : 'Your data is saved in this browser. Sign in to claude.ai to keep it in sync across devices.'} Nobody else who opens this link can see your logs.</p>
    ${window.RECOMP_LINK ? `<div class="linkbox tnum mt-s" id="acct-link">${esc(window.RECOMP_LINK)}</div>
    <button class="btn primary full mt-s sm" data-a="copy-link">${icon('copy', 16)} Copy link to share</button>` : ''}</div>`;
}
function initials(name) {
  const parts = String(name || 'Me').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || 'M') + (parts.length > 1 ? parts[parts.length - 1][0] : (parts[0]?.[1] || 'e'))).toUpperCase();
}
function accountLink() {
  if (HOSTED) return window.RECOMP_LINK || location.href.split('#')[0];
  const q = `/?u=${USER}&k=${KEY_SECRET}`;
  if (lanInfo?.publicUrl) return lanInfo.publicUrl + q;
  if (location.protocol === 'https:' && !location.port) return location.origin + q;   // already on a public address
  const host = (['localhost', '127.0.0.1'].includes(location.hostname) && lanInfo?.primary) || location.hostname;
  return `https://${host}:${lanInfo?.https || 8443}${q}`;
}
A['copy-link'] = async () => {
  const link = accountLink();
  try { await navigator.clipboard.writeText(link); toast('Link copied ✓'); }
  catch {
    const r = document.createRange(); r.selectNodeContents(document.getElementById('acct-link'));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast('Link selected — copy it');
  }
};
A['account-sheet'] = () => {
  sheet(`<h3 class="sheet-title">${USER ? 'Switch or create account' : 'Create my account'}</h3>
    <p class="muted small">Each account has its own workouts, food logs and photos on the PC. Enter a name to open (or create) that account.</p>
    <label class="label mt">Name</label><input class="input" data-name placeholder="e.g. Alex Tan" value="">
    <button class="btn primary full mt" data-ok>Open account</button>`, {
    onMount: (b, close) => b.querySelector('[data-ok]').onclick = async () => {
      const name = b.querySelector('[data-name]').value.trim();
      if (!name) return toast('Enter a name');
      try {
        const r = await fetch('/api/accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error);
        try { localStorage.setItem('recomp.user', j.slug); localStorage.setItem('recomp.key', j.key); } catch { }
        location.href = `${location.pathname}?u=${encodeURIComponent(j.slug)}&k=${encodeURIComponent(j.key)}#/today`;
      } catch (e) { toast(esc(e.message || 'Needs the PC to be reachable')); }
    }
  });
};

view('profile', () => {
  const p = store.s.profile, T = store.s.targets;
  const f = (k, label, type = 'number', step = 'any', obj = 'profile') => `<div><label class="label">${label}</label><input class="input" type="${type}" step="${step}" inputmode="${type === 'number' ? 'decimal' : 'text'}" value="${esc((obj === 'profile' ? p : T)[k] ?? '')}" data-c="pf" data-o="${obj}" data-k="${k}"></div>`;
  const macroK = T.protein * 4 + T.carbs * 4 + T.fat * 9;
  const plan = p.job ? energyPlan() : null;
  const drift = plan && ['kcal', 'protein', 'fat', 'carbs', 'fibre'].some(k => Math.abs((T[k] || 0) - plan.targets[k]) > (k === 'kcal' ? 25 : 2));
  const head = plan ? `<div class="card"><div class="card-h"><h3>${icon('target', 18)} Your profile</h3><button class="btn ghost sm" data-a="setup-open">${icon('edit', 16)} Edit</button></div>
      <div class="kv"><span>Body</span><b>${p.sex === 'female' ? 'Female' : 'Male'} · ${p.age} y · ${p.height} cm · ${num(avgWeightAround(todayKey(), 7) || p.startWeight, 1)} kg${p.bodyFat ? ` · ${p.bodyFat}% fat` : ''}</b></div>
      <div class="kv"><span>Daily life</span><b>${esc(plan.job.label)}</b></div>
      <div class="kv"><span>Training</span><b>${p.lifting?.days ? `Weights ${p.lifting.days}× ${p.lifting.min} min` : 'No weights'}${plan.exercise.lines.filter(l => l.label !== 'Weight training').map(l => ` · ${esc(l.label)} ${l.days}×`).join('')}</b></div>
      <div class="kv"><span>Workouts</span><b>${esc(programmeLabel(p.equipment, p.focus))}</b></div>
      <div class="kv"><span>Goal</span><b>${plan.goal === 'maintain' ? `Recomp at ${num(p.targetWeight, 1)} kg` : `${num(p.targetWeight, 1)} kg · ${num(plan.rate, 2)} kg/week`}</b></div>
    </div>
    <button class="btn primary full" data-a="recal-open">${icon('sync', 18)} Recalibrate (check-in)</button>
    <div class="card mt"><h3>Calories, worked out</h3>${breakdown(plan)}
      ${drift ? `<div class="hint">${icon('info', 16)}<span>Your targets below differ from this calculation (you or the calorie coach changed them, or your weight moved). <button class="linkish accent-text" data-a="recalc-targets">Use ${fmt(plan.targets.kcal)} kcal · ${plan.targets.protein} g protein</button></span></div>` : ''}</div>`
    : `<div class="card setup-cta"><h3>${icon('sparkle', 18)} Personalise your plan</h3><p class="muted small">Answer a few questions (job, training, sports, target weight) to get calorie and nutrient targets worked out for you from NIH, WHO and sports-nutrition guidelines.</p>
      <button class="btn primary full mt-s" data-a="setup-open">Set up my profile</button></div>
      <div class="card"><h3>Profile</h3><div class="grid2 mt-s">${f('age', 'Age')}${f('height', 'Height (cm)')}${f('startWeight', 'Start weight (kg)')}${f('targetWeight', 'Goal weight (kg)')}</div>
      <div class="stats3 mt"><div><span class="muted small">BMR</span><b class="tnum">${fmt(bmr())}</b></div><div><span class="muted small">Maintenance</span><b class="tnum">${fmt(tdee())}</b></div><div><span class="muted small">Deficit</span><b class="tnum">${fmt(tdee() - T.kcal)}</b></div></div></div>`;
  return {
    title: 'Profile & targets', back: 'more', tab: 'more',
    html: `${head}
      <div class="card"><h3>Daily targets</h3>
      <p class="muted small">Fine-tune any number. Auto diet (More → Auto diet) also updates calories every week from your weight, food logs and lifts.</p>
      <div class="grid2 mt-s">${f('kcal', 'Calories (kcal)', 'number', '1', 't')}${f('protein', 'Protein (g)', 'number', '1', 't')}${f('fat', 'Fat (g)', 'number', '1', 't')}${f('carbs', 'Carbs (g)', 'number', '1', 't')}${f('fibre', 'Fibre (g)', 'number', '1', 't')}${f('sugar', 'Sugars, max (g)', 'number', '1', 't')}${f('water', 'Water (ml)', 'number', '50', 't')}${f('steps', 'Steps', 'number', '500', 't')}${f('sleep', 'Sleep (h)', 'number', '0.5', 't')}</div>
      <div class="hint mt-s">${icon('info', 16)}<span>Macros add up to ${fmt(macroK)} kcal vs ${fmt(T.kcal)} target. <button class="linkish accent-text" data-a="fill-carbs">Auto-fill carbs</button></span></div>
      ${plan ? `<button class="btn ghost full mt-s" data-a="recalc-targets">Recalculate from my profile</button>` : `<button class="btn ghost full mt-s" data-a="reset-targets">Restore programme targets (2,450 / 150 g)</button>`}</div>
      <div class="card"><h3>Programme</h3><div class="grid2 mt-s">${f('name', 'Name', 'text')}${f('startDate', 'Start date', 'date')}</div></div>
      ${sourcesCard()}`
  };
});
C.pf = el => {
  const obj = el.dataset.o === 'profile' ? store.s.profile : store.s.targets;
  const v = el.type === 'number' || el.dataset.k === 'activity' ? Number(el.value) : el.value;
  obj[el.dataset.k] = v; save(); render();
};
A['fill-carbs'] = () => { const T = store.s.targets; T.carbs = Math.max(0, Math.round((T.kcal - T.protein * 4 - T.fat * 9) / 4)); save(); render(); toast(`Carbs set to ${T.carbs} g`); };
A['reset-targets'] = () => { Object.assign(store.s.targets, { kcal: 2450, protein: 150, fat: 70, carbs: 290, fibre: 30, water: 3000, steps: 9000, sleep: 8 }); save(); render(); toast('Programme targets restored'); };
A['recalc-targets'] = () => { const pl = energyPlan(); Object.assign(store.s.targets, pl.targets); store.s.profile.activity = pl.effPal; save(); render(); toast(`Targets set to ${fmt(pl.targets.kcal)} kcal · ${pl.targets.protein} g protein`); };

view('settings', () => {
  const s = store.s.settings;
  const sel = (k, opts) => `<select data-c="st" data-k="${k}">${opts.map(([v, l]) => `<option value="${v}" ${String(s[k]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return {
    title: 'Settings', back: 'more', tab: 'more',
    html: `<div class="card"><h3>Workout</h3>
      <div class="setrow2"><span>Rest — big lifts</span>${sel('restCompound', [[60, '60 s'], [90, '90 s'], [120, '2 min'], [150, '2.5 min'], [180, '3 min']])}</div>
      <div class="setrow2"><span>Rest — isolation</span>${sel('rest', [[45, '45 s'], [60, '60 s'], [75, '75 s'], [90, '90 s'], [120, '2 min']])}</div>
      <div class="setrow2"><span>Dumbbell jump</span>${sel('increment', [[1, '1 kg'], [1.25, '1.25 kg'], [2, '2 kg'], [2.5, '2.5 kg']])}</div>
      <div class="setrow2"><span>Barbell jump</span>${sel('incBarbell', [[2.5, '2.5 kg'], [5, '5 kg']])}</div>
      <div class="setrow2"><span>Machine / cable jump</span>${sel('incMachine', [[2.5, '2.5 kg'], [5, '5 kg'], [10, '10 kg']])}</div>
      <label class="toggle setrow2"><span>Include optional add-ons</span><input type="checkbox" data-c="st-b" data-k="showOptional" ${s.showOptional ? 'checked' : ''}><span></span></label></div>
      <div class="card"><h3>Appearance</h3><div class="setrow2"><span>Theme</span>${sel('theme', [['dark', 'Dark'], ['light', 'Light'], ['system', 'Match phone']])}</div></div>`
  };
});
C.st = el => { const v = isNaN(Number(el.value)) ? el.value : Number(el.value); store.s.settings[el.dataset.k] = v; save(); applyTheme(); render(); };
C['st-b'] = el => { store.s.settings[el.dataset.k] = el.checked; save(); };

view('data', () => {
  const s = store.sync;
  const last = s.last ? new Date(s.last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'never';
  const nW = store.s.workouts.length, nF = Object.values(store.s.food).reduce((a, x) => a + x.length, 0);
  return {
    title: 'Data & sync', back: 'more', tab: 'more',
    html: `<div class="card"><div class="card-h"><h3>${icon('sync', 18)} ${HOSTED ? 'Sync' : 'Sync with PC'}</h3><span class="pill ${s.status === 'ok' ? 'ok' : 'miss'}">${esc(s.status)}</span></div>
      <p class="muted small">${HOSTED ? 'Everything is saved on this device first, then to your private space in your claude.ai account when you are signed in.' : 'Everything is saved on this device first (works offline), then copied to your PC whenever it\'s reachable. Daily backups are kept on the PC in <code>data/backups</code>.'}</p>
      <div class="muted small">Last sync: ${last}${s.error ? ' · ' + esc(s.error) : ''}</div>
      <button class="btn primary full mt-s" data-a="sync-now">Sync now</button></div>
      <div class="card"><h3>Your data</h3><p class="muted small">${nW} workouts · ${nF} food entries · ${Object.keys(store.s.days).length} days tracked</p>
      <div class="row gap-s mt-s"><button class="btn ghost grow" data-a="export">${icon('download', 18)} Export</button>
      <label class="btn ghost grow">${icon('upload', 18)} Import<input type="file" accept="application/json,.json" hidden data-c="import"></label></div></div>
      <div class="card"><h3>Danger zone</h3><button class="btn ghost danger full mt-s" data-a="reset-all">Erase all data on this device</button></div>`
  };
});
A.export = async () => {
  if (HOSTED) {
    const dl = await window.claude?.use?.('downloads');
    if (!dl) return toast('Saving files isn\'t available in this view');
    try { await dl.save({ filename: `recomp-backup-${todayKey()}.json`, data: JSON.stringify(store.s, null, 1) }); toast('Backup saved ✓'); }
    catch { toast('Backup not saved'); }
    return;
  }
  const blob = new Blob([JSON.stringify(store.s, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `recomp-backup-${todayKey()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
C.import = async el => {
  const f = el.files[0]; if (!f) return;
  try {
    const obj = JSON.parse(await f.text());
    if (!obj.templates || !obj.targets) throw new Error('Not a Recomp backup');
    if (!await confirmSheet('Import backup?', 'This replaces the data on this device (and then the PC).', 'Import')) return;
    obj.updatedAt = Date.now(); replaceState(obj); save(); toast('Backup imported ✓');
  } catch (e) { toast('Import failed: ' + esc(e.message)); }
};
A['reset-all'] = async () => {
  if (!await confirmSheet('Erase everything?', 'All workouts, food logs and measurements on this device will be deleted. The PC copy will be overwritten on next sync. Export first if unsure.', 'Erase')) return;
  resetAll(); go('today');
};

view('guide', () => ({
  title: 'Programme guide', back: 'more', tab: 'more',
  html: GUIDE.map(g => `<div class="card guide"><h3>${icon(g.icon, 18)} ${esc(g.title)}</h3>
    ${(g.body || []).map(b => `<p>${esc(b)}</p>`).join('')}
    ${g.table ? `<div class="kv">${g.table.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>` : ''}
    ${g.list ? `<ul class="bullets">${g.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${g.footer ? `<p class="footer-quote">${esc(g.footer)}</p>` : ''}</div>`).join('')
}));

view('install', () => {
  if (HOSTED) return {
    title: 'Install on phone', back: 'more', tab: 'more',
    html: `<div class="card"><h3>${icon('globe', 18)} Open the link on your phone</h3>
        <p class="muted small">It works on any Wi-Fi or mobile data, with nothing to set up.</p>
        ${window.RECOMP_LINK ? `<div class="linkbox tnum mt-s" id="acct-link">${esc(window.RECOMP_LINK)}</div><button class="btn ghost full mt-s sm" data-a="copy-link">${icon('copy', 16)} Copy link</button>` : ''}</div>
      <div class="card"><h3>Add it to your home screen</h3>
        <div class="label">Android (Chrome)</div><p class="small">Menu ⋮ → <b>Add to Home screen</b>.</p>
        <div class="label">iPhone (Safari)</div><p class="small">Share button → <b>Add to Home Screen</b>.</p>
        <p class="muted small mt-s">Signed in to claude.ai, your logs sync across devices. Without signing in, they stay in this browser.</p></div>`
  };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const link = USER ? accountLink() : null;
  const pub = lanInfo?.publicUrl;
  const host = (['localhost', '127.0.0.1'].includes(location.hostname) && lanInfo?.primary) || location.hostname;
  const httpUrl = `http://${host}:${lanInfo?.http || 8080}`;
  return {
    title: 'Install on phone', back: 'more', tab: 'more',
    html: `${standalone ? `<div class="card note-ok">${icon('check', 18)} You're using the installed app.</div>` : ''}
      ${deferredPrompt ? `<button class="btn primary full mb" data-a="install">${icon('download', 18)} Install Recomp</button>` : ''}
      <div class="card"><h3>${icon('globe', 18)} 1 · Open your personal link</h3>
        ${pub ? `<p class="muted small">Works from anywhere — mobile data or any Wi-Fi. No certificate needed.</p>` : `<div class="hint">${icon('info', 16)}<span>The internet link isn't active yet. On the PC run <code>tools/setup_tunnel.py</code> once (see the README) — then this page shows a link that works from anywhere.</span></div>`}
        ${link ? `<div class="linkbox tnum mt-s" id="acct-link">${esc(link)}</div><button class="btn ghost full mt-s sm" data-a="copy-link">${icon('copy', 16)} Copy link</button>` : '<p class="muted small mt-s">Create your account first (More → My account link).</p>'}
        <p class="muted small mt-s">Send it to your phone (e.g. WhatsApp it to yourself) and open it in <b>Chrome</b> (Android) or <b>Safari</b> (iPhone).</p></div>
      <div class="card"><h3>2 · Add to home screen</h3>
        <div class="label">Android (Chrome)</div><p class="small">Menu ⋮ → <b>Install app</b> (or Add to Home screen).</p>
        <div class="label">iPhone (Safari)</div><p class="small">Share button → <b>Add to Home Screen</b>.</p>
        <p class="muted small mt-s">Your data is saved on the phone (works offline at the gym) and synced to your PC whenever it's reachable.</p></div>
      <div class="card"><h3>Home Wi-Fi only (optional)</h3>
        <p class="muted small">On the same Wi-Fi as the PC you can also use <b>${esc(httpUrl)}</b>. Installing from the home address needs the PC's certificate:</p>
        <a class="btn ghost full mt-s sm" href="${esc(httpUrl)}/ca.crt">${icon('download', 16)} Download certificate</a>
        <p class="muted small mt-s">Android: Settings → Security → Encryption &amp; credentials → Install a certificate → CA certificate. iPhone: install the profile, then Settings → General → About → Certificate Trust Settings → enable “Recomp Local CA”.</p></div>`
  };
});
let deferredPrompt = null;
let lanInfo = null;
(HOSTED ? Promise.reject() : fetch('/api/info')).then(r => r.json()).then(j => { lanInfo = j; if (location.hash.includes('install')) render(); }).catch(() => { });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (location.hash.includes('install')) render(); });
A.install = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; render(); };

// ====================================================================== boot
const viewerTheme = document.documentElement.getAttribute('data-theme');   // stamped by the claude.ai viewer, if any
function applyTheme() {
  const t = store.s.settings.theme;
  if (t === 'system' && HOSTED) {
    if (viewerTheme) document.documentElement.setAttribute('data-theme', viewerTheme);
    else document.documentElement.removeAttribute('data-theme');   // CSS follows prefers-color-scheme
    return;
  }
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#0b0d10' : '#f5f6f8';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
applyTheme();
if (!store.s.profile.startDate) { store.s.profile.startDate = todayKey(); }
render();
// Auto diet: weekly update / diet break checks — after the first sync (so two phones don't both apply it)
// and whenever the app comes back to the screen. Never while a wizard or the workout logger is open.
function dietTick() {
  if (/^#\/(workout|setup|recal)/.test(location.hash)) return;
  try {
    const e = runScheduled();
    if (e) { render(); if (e.kind !== 'hold' && e.from && e.to) toast(e.kind === 'break' ? `Diet break started: ${fmt(e.to.kcal)} kcal for 7 days` : `Auto diet updated: ${fmt(e.from.kcal)} → ${fmt(e.to.kcal)} kcal`, 3500); }
  } catch (err) { console.warn('auto diet', err); }
}
syncNow().finally(() => {
  // brand-new account (nothing logged, never set up) → straight into the setup wizard
  const p = store.s.profile;
  if (!p.setupDone && !p.setupSkipped && !p.setupDismissed && isFreshAccount() && !location.hash.startsWith('#/setup')) location.hash = '#/setup';
  dietTick();
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow().finally(dietTick); });
if (!HOSTED && USER) {
  fetch(api('/api/account')).then(r => r.ok ? r.json() : null).then(a => { if (a) { ui.account = a; if (location.hash.startsWith('#/more')) render(); } }).catch(() => { });
}
if (HOSTED && window.claude?.use) {
  // greet the signed-in viewer by their claude.ai name (never stored; resolved each visit)
  window.claude.use('user').then(u => u && u.me()).then(me => { if (me?.name) { ui.viewerName = me.name; render(); } }).catch(() => { });
}
setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60000);

if (!HOSTED && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // Updates: check whenever the app comes back to the screen; when a new version takes over, reload —
  // straight away if nothing is being typed, otherwise as soon as you leave the workout / editor.
  const hadController = !!navigator.serviceWorker.controller;
  let updateReady = false;
  const busy = () => /^#\/(workout|setup|recal)|[?&]edit=1/.test(location.hash) || !!document.querySelector('.sheet-wrap');
  const applyUpdate = () => { if (updateReady && !busy()) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || updateReady) return;
    updateReady = true;
    if (busy()) toast('New version ready — it loads when you finish here', 5000); else applyUpdate();
  });
  window.addEventListener('hashchange', () => setTimeout(applyUpdate, 50));
  navigator.serviceWorker.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { }); });
  }).catch(e => console.warn('SW failed', e));
}
