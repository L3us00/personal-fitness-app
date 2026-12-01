// Progress: weight trend + calorie coach, waist, strength, nutrition history, progress photos, timeline.
import {
  store, save, api, HOSTED, todayKey, addDays, daysBetween, weekStart, parseKey, fmtDate, MON, weightSeries, waistSeries, weightAvg,
  avgWeightAround, weightTrend, exerciseHistory, totals, foodOn, fmtKg, tdee, energyPlan, isWeighted, setVolume
} from './store.js';
import { EX } from './data-exercises.js';
import { TIMELINE } from './data-plan.js';
import { ui, A, C, view, go, render } from './core.js';
import { esc, icon, sheet, toast, confirmSheet, lineChart, barChart, num, fmt, bar } from './ui.js';
import { todayRankCard } from './views-rank.js';
import { progressDietCard } from './views-diet.js';

view('progress', r => {
  const tab = r.params.tab || ui.progTab; ui.progTab = tab;
  const tabs = [['body', 'Body'], ['strength', 'Strength'], ['nutrition', 'Nutrition'], ['photos', 'Photos']];
  const seg = `<div class="seg sticky">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-a="go" data-to="progress?tab=${k}">${l}</button>`).join('')}</div>`;
  const body = { body: bodyTab, strength: strengthTab, nutrition: nutritionTab, photos: photosTab }[tab]();
  return { title: 'Progress', eyebrow: 'Stronger · leaner · defined', tab: 'progress', html: seg + body, mount: tab === 'photos' ? loadPhotos : null };
});

// ---------------------------------------------------------------- body
function bodyTab() {
  const p = store.s.profile, t = todayKey();
  const ws = weightSeries();
  const avg = weightAvg(ws);
  const cur = avgWeightAround(t, 7);
  const trend = weightTrend(21);
  const lost = cur != null ? p.startWeight - cur : 0;
  const dir = p.targetWeight < p.startWeight ? -1 : p.targetWeight > p.startWeight ? 1 : 0;   // -1 lose, +1 gain
  const toGo = cur != null ? (p.targetWeight - cur) * dir : Math.abs(p.targetWeight - p.startWeight);
  const span = Math.abs(p.startWeight - p.targetWeight);
  const pct = span ? Math.max(0, Math.min(100, ((cur ?? p.startWeight) - p.startWeight) * dir / span * 100)) : 100;
  let eta = '';
  if (trend && dir && trend.perWeek * dir > 0.03 && toGo > 0) {
    const weeks = toGo / Math.abs(trend.perWeek);
    const d = parseKey(addDays(t, Math.round(weeks * 7)));
    eta = `at this pace ≈ ${MON[d.getMonth()]} ${d.getFullYear()}`;
  }
  const waist = waistSeries();
  const lastWaist = waist[waist.length - 1];
  const waistDue = !lastWaist || daysBetween(lastWaist.k, t) >= 14;
  const monthIdx = daysBetween(p.startDate || t, t) / 30.4;

  return `
  <div class="card">
    <div class="stats3">
      <div><span class="muted small">7-day avg</span><b class="tnum">${cur != null ? num(cur, 1) + ' kg' : '–'}</b></div>
      <div><span class="muted small">Change</span><b class="tnum ${lost * -dir > 0 ? 'ok' : ''}">${cur != null ? (lost > 0 ? '−' : '+') + num(Math.abs(lost), 1) + ' kg' : '–'}</b></div>
      <div><span class="muted small">Trend</span><b class="tnum">${trend ? (trend.perWeek > 0 ? '+' : '') + num(trend.perWeek, 2) + '/wk' : '–'}</b></div>
    </div>
    <div class="goalbar mt">
      <div class="row between small"><span>${num(p.startWeight, 1)} kg</span><span class="muted">${!dir ? 'Holding steady — recomp' : toGo > 0.05 ? num(toGo, 1) + ' kg to go' : 'Target reached 🎉'}</span><span>${num(p.targetWeight, 1)} kg</span></div>
      ${bar(pct, 100, 'var(--accent)', 10)}
      ${eta ? `<div class="muted small mt-s">${eta}</div>` : ''}
    </div>
    <div class="mt">${lineChart({ series: [{ label: 'Daily', color: 'var(--text-3)', points: ws, dots: true, line: false, r: 2.5, opacity: .8 }, { label: '7-day average', color: 'var(--accent)', points: avg, width: 2.5 }], goal: p.targetWeight, unit: ' kg' })}</div>
    <button class="btn primary full mt-s" data-a="log-weight">${icon('scale', 18)} Log morning weight</button>
  </div>
  ${progressDietCard()}
  <div class="card">
    <div class="card-h"><h3>${icon('ruler', 18)} Waist</h3>${waistDue ? '<span class="pill accent">Due</span>' : `<span class="muted small">next ${fmtDate(addDays(lastWaist.k, 14))}</span>`}</div>
    ${waist.length ? `<div class="stats3"><div><span class="muted small">Latest</span><b class="tnum">${num(lastWaist.v, 1)} cm</b></div><div><span class="muted small">Start</span><b class="tnum">${num(waist[0].v, 1)} cm</b></div><div><span class="muted small">Change</span><b class="tnum ${lastWaist.v < waist[0].v ? 'ok' : ''}">${num(lastWaist.v - waist[0].v, 1)} cm</b></div></div>
      ${waist.length > 1 ? lineChart({ series: [{ label: 'Waist', color: 'var(--protein)', points: waist, dots: true }], unit: ' cm', height: 140 }) : ''}` : `<p class="muted small">Measure every 2 weeks at the navel, relaxed, after breathing out — same time of day.</p>`}
    <button class="btn ghost full mt-s" data-a="log-waist">Log waist</button>
  </div>
  <div class="card"><div class="card-h"><h3>${icon('calendar', 18)} Your timeline</h3><span class="muted small">month ${Math.floor(monthIdx) + 1}</span></div>
    <div class="timeline">${TIMELINE.map(ph => { const on = monthIdx >= ph.from && monthIdx < ph.to, past = monthIdx >= ph.to; return `<div class="tl ${on ? 'on' : ''} ${past ? 'past' : ''}"><i></i><div><b>${ph.title}</b><p class="muted small">${ph.text}</p></div></div>`; }).join('')}</div>
    <p class="muted small">Started ${fmtDate(store.s.profile.startDate || t, { full: true })}. The timeline is flexible — don't force the scale if waist, strength and health say otherwise.</p>
  </div>`;
}

export function logWeightSheet(k = todayKey()) {
  const cur = store.s.days[k]?.weight || avgWeightAround(k, 7) || store.s.profile.startWeight;
  numberSheet({ title: 'Morning weight', sub: 'After the bathroom, before eating or drinking.', unit: 'kg', value: cur, step: 0.1, onSave: v => { (store.s.days[k] = store.s.days[k] || {}).weight = v; } });
}
A['log-weight'] = () => logWeightSheet();
A['log-waist'] = () => {
  const w = waistSeries(); const last = w[w.length - 1]?.v || 80;
  numberSheet({ title: 'Waist circumference', sub: 'At the navel, relaxed, after a normal exhale.', unit: 'cm', value: last, step: 0.5, onSave: v => { const k = todayKey(); (store.s.days[k] = store.s.days[k] || {}).waist = v; } });
};

export function numberSheet({ title, sub, unit, value, step, onSave, min = 0, decimals = 1, clear = true }) {
  let v = Number(value) || 0;
  sheet(`<h3 class="sheet-title">${esc(title)}</h3><p class="muted small">${esc(sub || '')}</p>
    <div class="row gap-s center mt"><button class="iconbtn lg" data-st="-1">${icon('minus')}</button>
      <div class="bignum"><input class="input big center-text tnum" inputmode="decimal" value="${num(v, decimals)}" data-v><span>${unit}</span></div>
      <button class="iconbtn lg" data-st="1">${icon('plus')}</button></div>
    <div class="row gap-s mt">${clear ? '<button class="btn ghost" data-clear>Clear</button>' : ''}<button class="btn primary grow" data-ok>Save</button></div>`, {
    onMount: (b, close) => {
      const inp = b.querySelector('[data-v]');
      inp.addEventListener('focus', () => inp.select());
      b.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.st) { v = Math.max(min, Math.round(((Number(inp.value.replace(',', '.')) || 0) + Number(t.dataset.st) * step) * 100) / 100); inp.value = num(v, decimals); }
        if ('ok' in t.dataset) { const n = Number(inp.value.replace(',', '.')); if (!(n >= min)) return toast('Enter a number'); onSave(n); save(); close(); render(); toast('Saved ✓'); }
        if ('clear' in t.dataset) { onSave(undefined); save(); close(); render(); }
      });
    }
  });
}

// ---------------------------------------------------------------- strength
function strengthTab() {
  const ids = [...new Set(store.s.workouts.flatMap(w => w.exercises.map(x => x.exId)))].filter(id => EX[id] && !['Mobility', 'Cardio'].includes(EX[id].cat));
  if (!ids.length) return `<div class="empty">${icon('trophy', 40)}<p>Log a few workouts and your strength trends show up here.</p></div>`;
  // weekly volume last 8 weeks
  const t = todayKey(), w0 = weekStart(t);
  const weeks = [...Array(8)].map((_, i) => addDays(w0, -7 * (7 - i)));
  const vol = weeks.map(ws => {
    const v = store.s.workouts.filter(w => w.date >= ws && w.date < addDays(ws, 7)).reduce((a, w) => a + w.exercises.reduce((b, x) => b + x.sets.reduce((c, s) => c + setVolume(s), 0), 0), 0);
    const d = parseKey(ws); return { label: `${d.getDate()}/${d.getMonth() + 1}`, v: Math.round(v), dim: ws === w0 };
  });
  const sessions = weeks.map(ws => store.s.workouts.filter(w => w.date >= ws && w.date < addDays(ws, 7) && w.templateId !== 'R').length);
  const rows = ids.map(id => {
    const h = exerciseHistory(id); if (!h.length) return null;
    const ex = EX[id], isLoad = isWeighted(ex) && ex.type === 'reps';
    const first = h[0], last = h[h.length - 1];
    const metric = x => isLoad ? x.e1rm : x.reps;
    const ch = metric(last) - metric(first);
    const spark = sparkline(h.map(metric));
    return { id, html: `<button class="listrow" data-a="go" data-to="exercise/${id}"><div class="grow"><div>${esc(ex.name)}</div><div class="muted small">${isLoad ? `e1RM ${fmtKg(last.e1rm)} kg · top ${fmtKg(last.topW)} kg` : `${last.reps} total ${ex.type === 'time' ? 's' : 'reps'}`} · ${h.length}×</div></div>${spark}<span class="delta ${ch > 0 ? 'up' : ch < 0 ? 'down' : ''}">${ch > 0 ? '+' : ''}${num(ch, 1)}</span></button>`, n: h.length };
  }).filter(Boolean).sort((a, b) => b.n - a.n);
  return `${todayRankCard()}<div class="card"><div class="card-h"><h3>Weekly volume</h3><span class="muted small">kg lifted</span></div>${barChart({ bars: vol, unit: ' kg' })}
    <div class="row between small muted mt-s"><span>Sessions/week: ${sessions.join(' · ')}</span><span>target 3</span></div></div>
    <div class="card flush"><div class="card-h pad-top"><h3>Lifts</h3><span class="muted small">change since first</span></div>${rows.map(r => r.html).join('')}</div>
    <p class="muted small pad-x">e1RM = estimated one-rep max (Epley). It rises whenever you add reps or weight, so it's a fair way to compare sessions.</p>`;
}
function sparkline(vals) {
  if (vals.length < 2) return '';
  const W = 60, H = 22, lo = Math.min(...vals), hi = Math.max(...vals), r = hi - lo || 1;
  const pts = vals.slice(-10).map((v, i, a) => `${(i / (a.length - 1)) * W},${H - 2 - ((v - lo) / r) * (H - 4)}`).join(' ');
  return `<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- nutrition
function nutritionTab() {
  const t = todayKey(), T = store.s.targets;
  const days = [...Array(14)].map((_, i) => addDays(t, i - 13));
  const tot = days.map(k => ({ k, ...totals(foodOn(k)), n: foodOn(k).length }));
  const lab = k => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][parseKey(k).getDay()];
  const logged = tot.filter(d => d.n > 0 && d.k !== t);
  const avg = f => logged.length ? logged.reduce((a, d) => a + d[f], 0) / logged.length : 0;
  const pHit = logged.filter(d => d.p >= T.protein * 0.9).length;
  const water = days.map(k => store.s.days[k]?.water || 0).filter(Boolean);
  const steps = days.map(k => store.s.days[k]?.steps || 0).filter(Boolean);
  const sleep = days.map(k => store.s.days[k]?.sleep || 0).filter(Boolean);
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  return `<div class="card"><div class="card-h"><h3>Calories · 14 days</h3><span class="muted small">line = target</span></div>
    ${barChart({ bars: tot.map(d => ({ label: lab(d.k), v: d.kcal, dim: d.k === t, color: d.kcal > T.kcal * 1.08 ? 'var(--warn)' : 'var(--accent)' })), target: T.kcal, unit: ' kcal' })}
    <div class="stats3 mt-s"><div><span class="muted small">Avg kcal</span><b class="tnum">${fmt(avg('kcal'))}</b></div><div><span class="muted small">Days logged</span><b class="tnum">${logged.length}/13</b></div><div><span class="muted small">Avg vs target</span><b class="tnum">${logged.length ? (avg('kcal') - T.kcal > 0 ? '+' : '') + fmt(avg('kcal') - T.kcal) : '–'}</b></div></div></div>
  <div class="card"><div class="card-h"><h3>Protein · 14 days</h3><span class="muted small">${T.protein} g target</span></div>
    ${barChart({ bars: tot.map(d => ({ label: lab(d.k), v: d.p, dim: d.k === t, color: 'var(--protein)' })), target: T.protein, unit: ' g' })}
    <div class="stats3 mt-s"><div><span class="muted small">Avg protein</span><b class="tnum">${fmt(avg('p'))} g</b></div><div><span class="muted small">Days ≥90%</span><b class="tnum">${pHit}/${logged.length}</b></div><div><span class="muted small">Avg fibre</span><b class="tnum">${num(avg('fib'))} g</b></div></div></div>
  <div class="card"><h3>Lifestyle averages · 14 days</h3>
    <div class="stats3 mt-s"><div><span class="muted small">Water</span><b class="tnum">${water.length ? num(mean(water) / 1000, 1) + ' L' : '–'}</b></div><div><span class="muted small">Steps</span><b class="tnum">${steps.length ? fmt(mean(steps)) : '–'}</b></div><div><span class="muted small">Sleep</span><b class="tnum">${sleep.length ? num(mean(sleep), 1) + ' h' : '–'}</b></div></div></div>`;
}

// ---------------------------------------------------------------- photos
function photosTab() {
  const ph = ui.photos;
  const grid = ph == null ? `<p class="muted pad-x">Loading photos from your PC…</p>`
    : ph.error ? `<div class="card note-warn">${icon('info', 18)} ${esc(ph.error)}</div>`
      : !ph.items.length ? `<div class="empty">${icon('photo', 40)}<p>No progress photos yet. Take one monthly — same lighting, distance and pose.</p></div>`
        : `<div class="photogrid">${ph.items.map(p => `<button class="ph" data-a="view-photo" data-n="${esc(p.name)}"><img src="${esc(p.url)}" loading="lazy" alt="Progress photo ${esc(p.date)}"><span>${esc(fmtDate(p.date, { full: true }))}${p.pose ? ' · ' + esc(p.pose) : ''}</span></button>`).join('')}</div>`;
  return `<div class="card"><div class="card-h"><h3>${icon('camera', 18)} Progress photos</h3><span class="muted small">${HOSTED ? 'private · this phone only' : 'stored on your PC'}</span></div>
    <p class="muted small">Front, side and back, relaxed and flexed. Monthly is enough.</p>
    <label class="btn primary full mt-s">${icon('camera', 18)} Add photo<input type="file" accept="image/*" capture="user" data-c="photo-file" hidden></label>
    <div class="chips wrap mt-s" id="pose-chips">${['Front', 'Side', 'Back', 'Flexed'].map((p, i) => `<button class="chip sm ${i === 0 ? 'on' : ''}" data-a="pose" data-p="${p}">${p}</button>`).join('')}</div></div>
    ${grid}
    ${ph?.items?.length >= 2 ? `<button class="btn ghost full" data-a="compare-photos">${icon('swap', 18)} Compare first vs latest</button>` : ''}`;
}
let pose = 'Front';
A.pose = (d, el) => { pose = d.p; document.querySelectorAll('#pose-chips .chip').forEach(c => c.classList.toggle('on', c === el)); };
// Hosted mode: photos never leave the phone (IndexedDB on this device only)
let idbP = null;
function idb() {
  if (!idbP) idbP = new Promise((res, rej) => {
    const r = indexedDB.open('recomp-photos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'name' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return idbP;
}
async function idbDo(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('photos', mode), req = fn(t.objectStore('photos'));
    t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error);
  });
}
async function loadPhotos() {
  if (ui.photos && !ui.photos.stale) return;
  if (HOSTED) {
    try { ui.photos = { items: ((await idbDo('readonly', s => s.getAll())) || []).sort((a, b) => b.name.localeCompare(a.name)) }; }
    catch { ui.photos = { items: [], error: 'This browser blocks on-device storage (private mode?), so photos can\'t be saved here.' }; }
    if (ui.progTab === 'photos' && location.hash.startsWith('#/progress')) render();
    return;
  }
  try {
    const r = await fetch(api('/api/photos'), { cache: 'no-store' });
    if (!r.ok) throw new Error();
    ui.photos = { items: await r.json() };
  } catch { ui.photos = { items: [], error: 'Can\'t reach your PC right now. Photos are stored on the PC, so connect to the same Wi-Fi to view or add them.' }; }
  if (ui.progTab === 'photos' && location.hash.startsWith('#/progress')) render();
}
C['photo-file'] = async el => {
  const file = el.files[0]; if (!file) return;
  toast('Uploading…', 5000);
  try {
    const dataUrl = await resizeImage(file, 1280, 0.82);
    const k = todayKey();
    if (HOSTED) {
      const name = `${k}_${Date.now()}`;
      await idbDo('readwrite', s => s.put({ name, url: dataUrl, date: k, pose, weight: avgWeightAround(k, 7) }));
      store.s.profile.lastPhoto = k; save();
      ui.photos = null; toast('Photo saved on this phone ✓'); render(); loadPhotos();
      el.value = ''; return;
    }
    const r = await fetch(api('/api/photos'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl, date: k, pose, weight: avgWeightAround(k, 7) }) });
    if (!r.ok) throw new Error((await r.json()).error || 'upload failed');
    store.s.profile.lastPhoto = k; save();
    ui.photos = null; toast('Photo saved to your PC ✓'); render(); loadPhotos();
  } catch (e) { toast(HOSTED ? 'Couldn\'t save the photo on this device' : 'Upload failed — is the PC reachable?'); }
  el.value = '';
};
function resizeImage(file, max, q) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
A['view-photo'] = d => {
  const p = ui.photos.items.find(x => x.name === d.n); if (!p) return;
  sheet(`<img class="photo-full" src="${esc(p.url)}" alt=""><div class="row between center mt-s"><div><b>${esc(fmtDate(p.date, { full: true }))}</b><div class="muted small">${esc(p.pose || '')}${p.weight ? ' · ' + num(p.weight, 1) + ' kg avg' : ''}</div></div>
    <button class="btn ghost danger sm" data-delp>${icon('trash', 16)} Delete</button></div>`, {
    tall: true,
    onMount: (b, close) => b.querySelector('[data-delp]').onclick = async () => {
      close();
      if (!await confirmSheet('Delete photo?', 'It will be removed from your PC.', 'Delete')) return;
      if (HOSTED) await idbDo('readwrite', s => s.delete(p.name)).catch(() => { });
      else await fetch(api('/api/photos/' + encodeURIComponent(p.name)), { method: 'DELETE' }).catch(() => { });
      ui.photos = null; render(); loadPhotos();
    }
  });
};
A['compare-photos'] = () => {
  const items = [...ui.photos.items].sort((a, b) => a.date.localeCompare(b.date));
  const a = items[0], b = items[items.length - 1];
  sheet(`<h3 class="sheet-title">Before / after</h3><div class="compare"><figure><img src="${esc(a.url)}" alt=""><figcaption>${esc(fmtDate(a.date, { full: true }))}</figcaption></figure><figure><img src="${esc(b.url)}" alt=""><figcaption>${esc(fmtDate(b.date, { full: true }))}</figcaption></figure></div>`, { tall: true });
};
