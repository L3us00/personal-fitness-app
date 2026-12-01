// Food & nutrition tracker: daily log, food search, quantity entry, custom foods, saved meals, online lookup, barcode.
import { store, save, HOSTED, todayKey, addDays, fmtDate, allFoods, findFood, entryFrom, scaleFood, totals, foodOn, recentFoods, uid } from './store.js';
import { foodDietLine } from './views-diet.js';
import { MEALS, PLAN_MEALS } from './data-plan.js';
import { FOODS, FOOD_CATS } from './data-foods.js';
import { ALL_KEYS, MICROS, DETAIL, LABEL, UNIT, dailyNeed, stageLabel } from './nutrients.js';
import { ui, A, C, view, go, render, foodDate } from './core.js';
import { esc, icon, sheet, toast, confirmSheet, ring, macroRow, fmt, num, $ } from './ui.js';

const COL = { p: 'var(--protein)', c: 'var(--carbs)', f: 'var(--fat)' };

// ====================================================================== daily food log
view('food', r => {
  if (r.params.date) ui.foodDate = r.params.date;
  const k = foodDate();
  const entries = foodOn(k);
  const t = totals(entries), T = store.s.targets;
  const left = T.kcal - t.kcal;
  const dd = store.s.days[k] || {};
  const water = dd.water || 0;

  const meals = MEALS.map(m => {
    const items = entries.filter(e => e.meal === m.id);
    const mt = totals(items);
    const plan = PLAN_MEALS[m.id];
    const planKcal = plan ? Math.round(plan.items.reduce((a, [id, g]) => a + (findFood(id)?.kcal || 0) * g / 100, 0)) : 0;
    return `<div class="card meal">
      <div class="card-h"><div><h3>${m.label}</h3><span class="muted small">${items.length ? `${fmt(mt.kcal)} kcal · ${num(mt.p)} g protein` : `~${m.time}`}</span></div>
        <div class="row gap-s">${items.length ? `<button class="iconbtn sm" data-a="meal-menu" data-m="${m.id}" aria-label="Meal options">${icon('more', 20)}</button>` : ''}
        <button class="iconbtn sm accent" data-a="go" data-to="add?meal=${m.id}" aria-label="Add food">${icon('plus', 20)}</button></div></div>
      ${items.map(e => `<button class="foodrow" data-a="edit-entry" data-id="${e.id}"><div class="grow"><div>${esc(e.name)}</div><div class="muted small">${e.grams ? fmt(e.grams) + ' g · ' : ''}P ${num(e.p)} · C ${num(e.c)} · F ${num(e.f)}</div></div><b class="tnum">${fmt(e.kcal)}</b></button>`).join('')}
      ${(store.s.drafts[m.id] || []).length ? `<button class="planbtn draft" data-a="go" data-to="add?meal=${m.id}">${icon('scale', 16)}<span class="grow left-text"><b>Continue calculator</b><span class="muted small block">${store.s.drafts[m.id].length} ingredient${store.s.drafts[m.id].length === 1 ? '' : 's'} not logged yet</span></span>${icon('right', 18)}</button>` : ''}
      ${!items.length && plan ? `<button class="planbtn" data-a="log-plan" data-m="${m.id}">${icon('bolt', 16)}<span class="grow left-text"><b>Log programme meal</b><span class="muted small block">${esc(plan.name)} · ~${planKcal} kcal</span></span>${icon('plus', 18)}</button>` : ''}
    </div>`;
  }).join('');

  const cups = [...Array(12)].map((_, i) => `<button class="cup ${water >= (i + 1) * 250 ? 'full' : ''}" data-a="water-set" data-v="${(i + 1) * 250}" aria-label="${(i + 1) * 250} ml">${icon('drop', 18)}</button>`).join('');

  return {
    title: 'Nutrition', eyebrow: `${fmt(T.kcal)} kcal · ${T.protein} g protein`, tab: 'food',
    html: `<div class="row between center mb">
        <button class="iconbtn" data-a="food-day" data-d="-1" aria-label="Previous day">${icon('left')}</button>
        <button class="linkish center-text" data-a="food-today"><b>${fmtDate(k)}</b><div class="muted small">${fmtDate(k, { full: true })}</div></button>
        <button class="iconbtn" data-a="food-day" data-d="1" aria-label="Next day">${icon('right')}</button></div>
      <div class="card summary">
        <div class="row center gap">
          ${ring(t.kcal, T.kcal, { label: fmt(Math.abs(left)), sub: left >= 0 ? 'kcal left' : 'kcal over', size: 124 })}
          <div class="grow">${macroRow('Protein', t.p, T.protein, COL.p)}${macroRow('Carbs', t.c, T.carbs, COL.c)}${macroRow('Fat', t.f, T.fat, COL.f)}</div>
        </div>
        <div class="minis">
          <div><span class="muted small">Eaten</span><b class="tnum">${fmt(t.kcal)}</b></div>
          <div><span class="muted small">Fibre</span><b class="tnum ${t.fib >= T.fibre ? 'ok' : ''}">${num(t.fib)}<small>/${T.fibre} g</small></b></div>
          <div><span class="muted small">Sugar</span><b class="tnum ${t.sug > T.sugar ? 'warn' : ''}">${num(t.sug)}<small> g</small></b></div>
          <div><span class="muted small">Sodium</span><b class="tnum ${t.na > T.sodium ? 'warn' : ''}">${fmt(t.na)}<small> mg</small></b></div>
        </div>
        ${proteinHint(t, T)}
      </div>
      ${k === todayKey() ? foodDietLine() : ''}
      ${entries.length ? microCard(t, entries.length) : ''}
      <div class="card"><div class="card-h"><h3>${icon('drop', 18)} Water</h3><span class="tnum"><b>${num(water / 1000, 2)}</b><span class="muted"> / ${T.water / 1000} L</span></span></div>
        <div class="cups">${cups}</div>
        <div class="row gap-s mt-s"><button class="chip" data-a="water-add" data-v="-250">−250 ml</button><button class="chip" data-a="water-add" data-v="250">+250 ml</button><button class="chip" data-a="water-add" data-v="500">+500 ml</button><button class="chip" data-a="water-add" data-v="750">+750 ml</button></div></div>
      ${meals}
      <div class="row gap-s"><button class="btn ghost grow" data-a="copy-day">${icon('copy', 18)} Copy yesterday</button><button class="btn ghost grow" data-a="quick-add" data-m="snack">${icon('bolt', 18)} Quick add</button></div>`
  };
});

function microCard(t, count) {
  const P = store.s.profile, T = store.s.targets;
  const rows = MICROS.map(m => ({ m, p: Math.round((t[m.k] || 0) / dailyNeed(m.k, P, T) * 100) }));
  const low = rows.filter(r => r.p < 50).sort((a, b) => a.p - b.p).slice(0, 2);
  const met = rows.filter(r => r.p >= 100).length;
  return `<details class="card micro" ${ui.microOpen ? 'open' : ''} data-c="micro-open">
    <summary><div class="card-h"><div><h3>${icon('sparkle', 18)} Vitamins & minerals</h3><span class="muted small">${met} of ${rows.length} daily needs met${low.length ? ` · lowest: ${low.map(r => r.m.label.replace('Vitamin', 'Vit')).join(', ')}` : ''}</span></div>${icon('down', 18)}</div>
    <div class="micro-dots">${rows.map(r => `<span class="mdot ${r.p >= 100 ? 'met' : r.p >= 50 ? 'mid' : ''}" title="${r.m.label} ${r.p}%"><i><s style="height:${Math.min(100, r.p)}%"></s></i><b>${r.m.label.replace('Vitamin ', '').replace('Potassium', 'Pot').replace('Calcium', 'Ca').replace('Magnesium', 'Mg').replace('Iron', 'Fe').replace('Zinc', 'Zn').replace('Folate', 'B9')}</b></span>`).join('')}</div></summary>
    <div class="micro-body">${nutrientPanel(t, { count, title: 'Today in detail', tiles: false })}
      ${low.map(r => `<div class="hint">${icon('info', 16)}<span><b>${r.m.label} ${r.p}%</b> — ${r.m.why} Good sources: ${r.m.top}.</span></div>`).join('')}</div>
  </details>`;
}
C['micro-open'] = el => { ui.microOpen = el.open; };
document.addEventListener('toggle', e => { if (e.target.matches?.('details.micro')) ui.microOpen = e.target.open; }, true);

function proteinHint(t, T) {
  const k = foodDate();
  if (k !== todayKey() || !t.kcal) return '';
  const h = new Date().getHours();
  const pLeft = T.protein - t.p;
  if (pLeft <= 5) return `<div class="hint ok">${icon('check', 16)} Protein target reached — great work.</div>`;
  if (h >= 15) return `<div class="hint">${icon('info', 16)} ${fmt(pLeft)} g protein to go. Easy wins: Greek yoghurt (20 g), a whey shake (24 g), a can of tuna (30 g) or 150 g chicken (46 g).</div>`;
  return '';
}

A['food-day'] = d => { ui.foodDate = addDays(foodDate(), Number(d.d)); render(); };
A['food-today'] = () => { ui.foodDate = todayKey(); render(); };
A['water-add'] = d => { const k = foodDate(); const dd = store.s.days[k] = store.s.days[k] || {}; dd.water = Math.max(0, (dd.water || 0) + Number(d.v)); save(); render(); };
A['water-set'] = d => { const k = foodDate(); const dd = store.s.days[k] = store.s.days[k] || {}; const v = Number(d.v); dd.water = dd.water === v ? v - 250 : v; save(); render(); };

function addEntries(list, k = foodDate()) {
  store.s.food[k] = [...(store.s.food[k] || []), ...list];
  save();
}
A['log-plan'] = d => {
  const plan = PLAN_MEALS[d.m];
  const list = plan.items.map(([id, g]) => { const f = findFood(id); return f ? entryFrom(f, g, d.m) : null; }).filter(Boolean);
  addEntries(list); render();
  toast(`Logged ${esc(plan.name)} · ${fmt(totals(list).kcal)} kcal`);
};
A['copy-day'] = async () => {
  const k = foodDate(), y = addDays(k, -1);
  const src = foodOn(y);
  if (!src.length) return toast('Nothing logged the day before');
  if (foodOn(k).length && !await confirmSheet('Copy yesterday?', `This adds ${src.length} items to ${fmtDate(k)} (existing items are kept).`, 'Copy', false)) return;
  addEntries(src.map(e => ({ ...e, id: uid() }))); render(); toast(`Copied ${src.length} items`);
};

A['meal-menu'] = d => {
  const k = foodDate();
  const items = foodOn(k).filter(e => e.meal === d.m);
  const label = MEALS.find(m => m.id === d.m).label;
  sheet(`<h3 class="sheet-title">${label}</h3>
    <button class="listrow" data-m="save">${icon('star', 18)} Save as a meal for quick logging</button>
    <button class="listrow" data-m="copy">${icon('copy', 18)} Copy to tomorrow</button>
    <button class="listrow danger" data-m="clear">${icon('trash', 18)} Clear this meal</button>`, {
    onMount: (b, close) => b.addEventListener('click', async e => {
      const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
      close();
      if (m === 'save') {
        const name = `${label} · ${items.map(i => i.name.split(',')[0]).slice(0, 3).join(', ')}`;
        store.s.savedMeals.push({ id: uid(), name, meal: d.m, items: items.map(i => ({ ...i, id: undefined })) });
        save(); toast('Meal saved — find it under “Meals” when adding food');
      }
      if (m === 'copy') { addEntries(items.map(i => ({ ...i, id: uid() })), addDays(k, 1)); toast('Copied to tomorrow'); }
      if (m === 'clear') { store.s.food[k] = foodOn(k).filter(e => e.meal !== d.m); save(); render(); }
    })
  });
};

A['edit-entry'] = d => {
  const k = foodDate();
  const e = foodOn(k).find(x => x.id === d.id); if (!e) return;
  const food = e.foodId ? findFood(e.foodId) : null;
  if (food) return qtySheet(food, { entry: e });
  // quick-add entry: edit raw values
  quickAddSheet(e.meal, e);
};

// ====================================================================== meal calculator (add food)
// Build a meal ingredient by ingredient: search → add → type the weight → nutrients add up live.
// Everyday foods + the full USDA FoodData Central database (7,000+ foods, loaded on first search).

const parseMeal = () => new URLSearchParams(location.hash.split('?')[1] || '').get('meal') || 'snack';
const mealLabel = m => MEALS.find(x => x.id === m)?.label || 'Food';
const draft = meal => (store.s.drafts[meal] = store.s.drafts[meal] || []);
const itemNutr = it => scaleFood(it.food, it.portion ? (Number(it.qty) || 0) * 100 : (Number(it.grams) || 0));
const SRC_TAG = { usda: '<span class="src usda">USDA</span>', est: '<span class="src est">estimate</span>', mine: '<span class="src mine">mine</span>', off: '<span class="src mine">label</span>' };
const srcOf = f => f.src === 'usda' || f.fdc ? 'usda' : f.src === 'est' ? 'est' : String(f.id).startsWith('off_') ? 'off' : 'mine';

// ---------------------------------------------------------------- USDA database (lazy)
let USDA = null, usdaLoading = null, usdaError = '';
function loadUSDA() {
  if (USDA) return Promise.resolve(USDA);
  if (!usdaLoading) usdaLoading = fetch('data/usda.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    const keys = d.keys;
    const commonFdc = new Set(allFoods().filter(f => f.fdc).map(f => f.fdc));
    USDA = d.foods.filter(r => !commonFdc.has(r[0])).map(([fdc, name, cat, vals, portions]) => {
      const f = { id: 'fdc_' + fdc, fdc, name, usda: name, cat: d.cats[cat] || 'USDA', src: 'usda', servings: portions.slice(0, 3), lc: name.toLowerCase() };
      keys.forEach((k, i) => { if (vals[i] != null) f[k] = vals[i]; });
      return f;
    });
    usdaError = '';
    return USDA;
  }).catch(e => { usdaLoading = null; usdaError = 'Could not load the USDA database — check your connection.'; throw e; });
  return usdaLoading;
}

// ---------------------------------------------------------------- search
const stem = w => (w.length > 3 && w.endsWith('es') && !w.endsWith('ses') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
const SYN = { kangkung: 'spinach', sotong: 'squid', 'ikan bilis': 'anchov', taugeh: 'bean sprout', brinjal: 'eggplant', 'lady finger': 'okra', capsicum: 'pepper', santan: 'coconut milk', yam: 'taro', prawn: 'shrimp', mince: 'ground', 'bell pepper': 'pepper' };
function terms(q) {
  let t = q.toLowerCase().trim();
  for (const [a, b] of Object.entries(SYN)) if (t.includes(a)) t = t.replace(a, b);
  return t.split(/[\s,]+/).filter(Boolean).map(stem);
}
function rank(list, words, nameOf = f => (f.lc || (f.lc = f.name.toLowerCase()))) {
  const out = [];
  for (const f of list) {
    const n = nameOf(f);
    if (!words.every(w => n.includes(w))) continue;
    let s = 0;
    if (n.startsWith(words[0])) s += 40;
    words.forEach((w, i) => { const at = n.search(new RegExp('(^|[^a-z])' + w.replace(/[^a-z0-9]/g, '\\$&'))); if (at >= 0) s += 12 - Math.min(at / 8, 8) + (i === 0 ? 4 : 0); });
    if (/\braw\b/.test(n)) s += 2;
    if (/(with salt|frozen|canned|imported|industrial|babyfood|school lunch|includes foods for)/.test(n)) s -= 8;
    s -= n.length / 12;
    out.push([s, f]);
  }
  return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

function calcResults(meal) {
  const q = ui.addQ.trim();
  if (!q) return '';
  const words = terms(q);
  const mine = rank(store.s.customFoods, words);
  const everyday = rank(FOODS, words);
  let html = '';
  const group = (title, list, note = '') => list.length ? `<div class="label mt-s">${title}${note}</div><div class="card flush">${list.map(f => resultRow(f, meal)).join('')}</div>` : '';
  html += group('Everyday foods', everyday.slice(0, 12));
  html += group('My foods', mine.slice(0, 8));
  if (USDA) {
    const hits = rank(USDA, words);
    ui.usdaShown = ui.usdaShown || 25;
    html += group('USDA FoodData Central', hits.slice(0, ui.usdaShown), ` <span class="muted">· ${hits.length} match${hits.length === 1 ? '' : 'es'}</span>`);
    if (hits.length > ui.usdaShown) html += `<button class="btn ghost full mt-s" data-a="usda-more">Show more USDA results</button>`;
    if (!hits.length && !everyday.length && !mine.length) html += `<p class="muted pad-x">No match for “${esc(q)}”. Try a simpler word (e.g. “chicken”, “rice”), search packaged foods online, or create the food from its label.</p>`;
  } else {
    html += `<p class="muted small pad-x" id="usda-status">${usdaError ? esc(usdaError) + ' <button class="linkish" data-a="usda-retry">Retry</button>' : 'Searching the full USDA database…'}</p>`;
    loadUSDA().then(() => refreshResults()).catch(() => refreshResults());
  }
  if (!HOSTED) html += onlineSection(meal);
  return html;
}
function resultRow(f, meal) {
  const g = 100;
  return `<div class="foodrow" role="button" tabindex="0" data-a="calc-add" data-id="${esc(f.id)}" data-m="${meal}">
    <div class="grow"><div class="rname">${esc(f.name)} ${SRC_TAG[srcOf(f)]}</div>
    <div class="muted small">per ${g} g · <b class="tnum">${fmt(f.kcal)}</b> kcal · P ${num(f.p, 1)} · C ${num(f.c, 1)} · F ${num(f.f, 1)}${f.fib ? ` · fibre ${num(f.fib, 1)}` : ''}</div></div>
    <span class="iconbtn sm accent" aria-hidden="true">${icon('plus', 18)}</span></div>`;
}
function calcHome(meal) {
  const rec = recentFoods(12);
  const plan = PLAN_MEALS[meal];
  const saved = store.s.savedMeals;
  const cats = FOOD_CATS;
  const browse = ui.addCat && ui.addCat !== 'All' ? FOODS.filter(f => f.cat === ui.addCat) : [];
  return `
    ${rec.length ? `<div class="label mt-s">Recent</div><div class="chips wrap">${rec.map(r => `<button class="chip" data-a="calc-add" data-id="${esc(r.food.id)}" data-g="${r.grams}" data-m="${meal}">${icon('plus', 14)} ${esc(short(r.food.name))}</button>`).join('')}</div>` : ''}
    <div class="label mt">Browse everyday foods</div>
    <div class="chips scroll">${cats.map(c => `<button class="chip sm ${ui.addCat === c ? 'on' : ''}" data-a="calc-cat" data-c="${c}">${c}</button>`).join('')}</div>
    ${browse.length ? `<div class="card flush">${browse.map(f => resultRow(f, meal)).join('')}</div>` : ''}
    <div class="label mt">Meals</div>
    <div class="card flush">
      ${plan ? `<div class="foodrow" role="button" data-a="calc-load" data-id="plan:${meal}" data-m="${meal}"><div class="grow"><div>${esc(plan.name)}</div><div class="muted small">Programme meal · load the ingredients, then adjust weights</div></div>${icon('plus', 18)}</div>` : ''}
      ${saved.map(s => `<div class="foodrow" role="button" data-a="calc-load" data-id="saved:${s.id}" data-m="${meal}"><div class="grow"><div>${esc(s.name)}</div><div class="muted small">${s.items.length} items · ${fmt(totals(s.items).kcal)} kcal</div></div><button class="iconbtn sm" data-a="del-saved" data-id="${s.id}" aria-label="Delete saved meal">${icon('trash', 16)}</button>${icon('plus', 18)}</div>`).join('')}
      ${!plan && !saved.length ? `<p class="muted small pad">Saved meals appear here. Build a meal, then tap ${icon('star', 14)} Save.</p>` : ''}
    </div>
    <div class="row gap-s mt wrap">
      <button class="btn ghost grow" data-a="quick-add" data-m="${meal}">${icon('bolt', 18)} Quick add kcal</button>
      <button class="btn ghost grow" data-a="new-food" data-m="${meal}">${icon('edit', 18)} Create from label</button>
    </div>`;
}
const short = n => n.length > 26 ? n.split(',')[0].slice(0, 26) : n;

function refreshResults() {
  if (!location.hash.startsWith('#/add')) return;
  const meal = parseMeal(), q = !!ui.addQ.trim();
  const box = document.getElementById('food-results'), home = document.getElementById('calc-home');
  if (box) box.innerHTML = q ? calcResults(meal) : '';
  if (home) { home.hidden = q; if (!q) home.innerHTML = calcHome(meal); }
}

// ---------------------------------------------------------------- view
view('add', r => {
  const meal = r.params.meal || 'snack';
  const items = draft(meal);
  return {
    title: `${mealLabel(meal)} calculator`, back: 'food', tab: 'food',
    right: hasBarcode() ? `<button class="iconbtn" data-a="scan" data-m="${meal}" aria-label="Scan barcode">${icon('barcode', 22)}</button>` : '',
    html: `<div class="search">${icon('search', 18)}<input class="input" id="food-q" type="search" enterkeyhint="search" placeholder="Add ingredient — e.g. chicken breast" value="${esc(ui.addQ)}" data-i="food-q" autocomplete="off">${ui.addQ ? `<button class="iconbtn sm" data-a="q-clear" aria-label="Clear">${icon('x', 16)}</button>` : ''}</div>
      <div id="food-results">${ui.addQ.trim() ? calcResults(meal) : ''}</div>
      <div id="calc-basket">${basketHTML(meal)}</div>
      <div id="calc-home" ${ui.addQ.trim() ? 'hidden' : ''}>${calcHome(meal)}</div>
      <div id="calc-sum">${items.length ? summaryHTML(meal) : ''}</div>
      <p class="muted tiny mt pad-x">Nutrient values per 100 g from <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">USDA FoodData Central</a> (U.S. Dept. of Agriculture — the same data used by Google's nutrition panels). Daily needs from the NIH Office of Dietary Supplements. Local dishes marked <i>estimate</i> are per-plate averages.</p>
      <div class="calcbar" id="calc-bar" ${items.length ? '' : 'hidden'}>${barHTML(meal)}</div>`,
    mount: () => { if (ui.focusGrams) { const el = document.querySelector(`[data-i="ing-g"][data-id="${ui.focusGrams}"]`); ui.focusGrams = null; if (el) { el.focus({ preventScroll: true }); el.select(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } }
  };
});
const hasBarcode = () => !HOSTED && 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;

function basketHTML(meal) {
  const items = draft(meal);
  if (!items.length) return `<div class="card calc-empty"><div class="row gap center">${icon('scale', 28)}<div><b>Build your ${mealLabel(meal).toLowerCase()}</b><div class="muted small">Search an ingredient, add it, then type its weight in grams. Calories, protein, fibre, vitamins and minerals are calculated for you.</div></div></div></div>`;
  return `<div class="card flush basket"><div class="card-h pad-h"><h3>${mealLabel(meal)} · ${items.length} ingredient${items.length === 1 ? '' : 's'}</h3><button class="linkish small" data-a="calc-clear" data-m="${meal}">Clear</button></div>
    ${items.map(it => ingHTML(it, meal)).join('')}</div>`;
}
function ingHTML(it, meal) {
  const n = itemNutr(it), f = it.food;
  const sv = (f.servings || []).filter(s => s[1] > 0).slice(0, 3);
  return `<div class="ing" data-ing="${it.id}">
    <div class="row gap-s center"><button class="grow ing-name" data-a="ing-info" data-id="${it.id}" data-m="${meal}">${esc(f.name)} ${SRC_TAG[srcOf(f)]}</button>
      <button class="iconbtn sm" data-a="ing-del" data-id="${it.id}" data-m="${meal}" aria-label="Remove">${icon('x', 16)}</button></div>
    <div class="row gap-s center mt-xs">
      <div class="gramfield"><button data-a="ing-step" data-id="${it.id}" data-m="${meal}" data-d="-1" aria-label="Less">${icon('minus', 16)}</button>
        <input class="tnum" inputmode="decimal" enterkeyhint="done" data-i="ing-g" data-id="${it.id}" data-m="${meal}" value="${it.portion ? it.qty : it.grams}" aria-label="Amount">
        <span class="unit">${it.portion ? '× portion' : 'g'}</span>
        <button data-a="ing-step" data-id="${it.id}" data-m="${meal}" data-d="1" aria-label="More">${icon('plus', 16)}</button></div>
      <div class="grow right-text"><b class="tnum" data-ing-k>${fmt(n.kcal)}</b> <span class="muted small">kcal</span></div>
    </div>
    <div class="muted small mt-xs" data-ing-m>${ingMacros(n)}</div>
    ${!it.portion && sv.length ? `<div class="chips scroll mt-xs">${sv.map(s => `<button class="chip xs ${Number(it.grams) === s[1] ? 'on' : ''}" data-a="ing-set" data-id="${it.id}" data-m="${meal}" data-g="${s[1]}">${esc(s[0])} · ${num(s[1], 1)} g</button>`).join('')}</div>` : ''}
  </div>`;
}
const ingMacros = n => `<span style="color:var(--protein)">P ${num(n.p, 1)}</span> · <span style="color:var(--carbs)">C ${num(n.c, 1)}</span> · <span style="color:var(--fat)">F ${num(n.f, 1)}</span> · fibre ${num(n.fib, 1)} g`;

function barHTML(meal) {
  const t = totals(draft(meal).map(itemNutr));
  return `<button class="btn ghost" data-a="calc-save" data-m="${meal}" aria-label="Save as meal">${icon('star', 18)}</button>
    <button class="btn primary grow" data-a="calc-log" data-m="${meal}">${icon('check', 18)} Log to ${mealLabel(meal)} · <span class="tnum">${fmt(t.kcal)}</span> kcal</button>`;
}

const nf = v => { v = Number(v) || 0; const a = Math.abs(v); return a >= 100 ? fmt(v) : a >= 10 ? num(v, 1) : String(Math.round(v * 100) / 100); };
// ---------------------------------------------------------------- nutrition panel (shared with day view & ingredient info)
export function nutrientPanel(t, { count = 0, grams = 0, compact = false, tiles = true, details = true, title = 'Nutrition', sub = '' } = {}) {
  const T = store.s.targets, P = store.s.profile;
  const pct = k => { const need = dailyNeed(k, P, T); return need ? Math.round((t[k] || 0) / need * 100) : null; };
  const row = (k, kind) => {
    const v = t[k] || 0, p = pct(k), miss = t.missing?.[k] || 0;
    const cls = kind === 'limit' ? (p > 100 ? 'over' : '') : (p >= 100 ? 'met' : '');
    return `<div class="nrow ${cls}"><span class="nl">${LABEL[k]}${miss && count ? `<sup title="${miss} item(s) without data">*</sup>` : ''}</span><span class="nv tnum">${nf(v)} ${UNIT[k]}</span>
      <span class="nb"><i style="width:${Math.min(100, p || 0)}%"></i></span><span class="np tnum">${p == null ? '' : p + '%'}</span></div>`;
  };
  const missing = Math.max(0, ...MICROS.map(m => t.missing?.[m.k] || 0));
  const tile = (k, label, color) => { const p = pct(k); return `<div style="--c:${color}"><b class="tnum">${k === 'kcal' ? fmt(t.kcal) : num(t[k], 1)}</b><span>${label}</span>${p != null ? `<em class="tnum">${p}%</em>` : ''}</div>`; };
  return `<div class="card nutr">
    <div class="card-h"><h3>${title}</h3><span class="muted small">${sub || (grams ? fmt(grams) + ' g total' : '')}</span></div>
    ${tiles ? `<div class="qty-prev">${tile('kcal', 'kcal', 'var(--accent)')}${tile('p', 'protein', COL.p)}${tile('c', 'carbs', COL.c)}${tile('f', 'fat', COL.f)}</div>
    <div class="muted tiny center-text">% of your daily target</div>` : ''}
    ${details ? `<div class="nrows mt-s">${DETAIL.map(d => row(d.k, d.kind)).join('')}</div>` : ''}
    ${compact ? '' : `<div class="label mt">Vitamins & minerals <span class="muted">· % of daily need</span></div>
    <div class="nrows">${MICROS.map(m => row(m.k, 'need')).join('')}</div>
    ${missing && count ? `<p class="muted tiny mt-s">* ${missing} of ${count} item${count === 1 ? '' : 's'} (local-dish estimates or quick adds) ${missing === 1 ? 'has' : 'have'} no vitamin/mineral data, so those totals are lower than actual.</p>` : ''}
    <p class="muted tiny mt-s">Needs for ${P.sex === 'female' ? 'women' : 'men'} aged ${stageLabel(P.age)} (NIH RDA/AI). Sodium limit 2,300 mg; saturated fat &lt; 10 % of calories.</p>`}
  </div>`;
}

function summaryHTML(meal) {
  const items = draft(meal);
  const t = totals(items.map(itemNutr));
  const grams = items.reduce((a, it) => a + (it.portion ? 0 : Number(it.grams) || 0), 0);
  const k = foodDate(), T = store.s.targets;
  const day = totals(foodOn(k));
  const kLeft = T.kcal - day.kcal - t.kcal, pLeft = T.protein - day.p - t.p;
  const fibTop = items.map(it => [it.food.name, itemNutr(it).fib || 0]).sort((a, b) => b[1] - a[1])[0];
  return `${nutrientPanel(t, { count: items.length, grams, title: `This ${mealLabel(meal).toLowerCase()}` })}
    <div class="hint ${kLeft < 0 ? 'warn' : ''}">${icon('info', 16)}<span>After logging this you'll have <b>${fmt(Math.abs(kLeft))} kcal ${kLeft < 0 ? 'over' : 'left'}</b> and <b>${pLeft > 0 ? fmt(pLeft) + ' g protein to go' : 'hit your protein target'}</b> for ${k === todayKey() ? 'today' : fmtDate(k)}.${t.fib < 5 && items.length ? ' Low in fibre — add vegetables, beans, fruit or oats.' : fibTop && fibTop[1] >= 2 ? ` Most fibre from ${esc(short(fibTop[0]))}.` : ''}</span></div>`;
}

// live update after a weight change (keeps the keyboard open)
function refreshCalc(meal, itemId) {
  const items = draft(meal);
  if (itemId) {
    const it = items.find(x => x.id === itemId), el = document.querySelector(`[data-ing="${itemId}"]`);
    if (it && el) {
      const n = itemNutr(it);
      el.querySelector('[data-ing-k]').textContent = fmt(n.kcal);
      el.querySelector('[data-ing-m]').innerHTML = ingMacros(n);
      el.querySelectorAll('[data-a="ing-set"]').forEach(c => c.classList.toggle('on', Number(c.dataset.g) === Number(it.grams)));
    }
  }
  const sum = document.getElementById('calc-sum'); if (sum) sum.innerHTML = items.length ? summaryHTML(meal) : '';
  const bar = document.getElementById('calc-bar'); if (bar) { bar.hidden = !items.length; bar.innerHTML = barHTML(meal); }
}

// ---------------------------------------------------------------- actions
let searchT;
C['food-q'] = el => {
  const had = !!ui.addQ;
  ui.addQ = el.value; ui.usdaShown = 25;
  clearTimeout(searchT);
  searchT = setTimeout(() => {
    refreshResults();
    if (had !== !!ui.addQ) { const s = el.parentElement; const x = s.querySelector('[data-a="q-clear"]'); if (ui.addQ && !x) s.insertAdjacentHTML('beforeend', `<button class="iconbtn sm" data-a="q-clear" aria-label="Clear">${icon('x', 16)}</button>`); if (!ui.addQ && x) x.remove(); }
  }, 120);
  if (ui.addQ.trim().length >= 2) loadUSDA().catch(() => { });
};
A['q-clear'] = () => { ui.addQ = ''; render(); setTimeout(() => $('#food-q')?.focus(), 30); };
A['usda-more'] = () => { ui.usdaShown += 40; refreshResults(); };
A['usda-retry'] = () => { usdaError = ''; refreshResults(); };
A['calc-cat'] = d => { ui.addCat = ui.addCat === d.c ? 'All' : d.c; refreshResults(); };

function findAny(id) {
  return findFood(id) || USDA?.find(f => f.id === id) || onlineState.items.find(f => f.id === id);
}
function addToDraft(meal, food, grams) {
  const it = { id: uid(), food: cleanFood(food), grams: Math.round((grams || food.servings?.[0]?.[1] || 100) * 10) / 10 };
  draft(meal).push(it);
  save();
  return it;
}
const cleanFood = f => { const { lc, builtin, ...rest } = f; return rest; };

A['calc-add'] = d => {
  const f = findAny(d.id); if (!f) return;
  keepOnline(f);
  const it = addToDraft(d.m, f, Number(d.g) || 0);
  ui.addQ = ''; ui.focusGrams = it.id;
  render();
  toast(`Added ${esc(short(f.name))} — set the weight`);
};
A['ing-del'] = d => { store.s.drafts[d.m] = draft(d.m).filter(x => x.id !== d.id); save(); render(); };
A['calc-clear'] = async d => { if (!await confirmSheet('Clear this meal?', 'Removes all ingredients from the calculator.', 'Clear')) return; store.s.drafts[d.m] = []; save(); render(); };
A['ing-step'] = d => {
  const it = draft(d.m).find(x => x.id === d.id); if (!it) return;
  const dir = Number(d.d);
  if (it.portion) it.qty = Math.max(0, Math.round(((Number(it.qty) || 0) + dir * 0.5) * 10) / 10);
  else { const g = Number(it.grams) || 0; const step = g < 20 ? 1 : g < 100 ? 5 : 10; it.grams = Math.max(0, Math.round((g + dir * step) / step) * step); }
  const inp = document.querySelector(`[data-i="ing-g"][data-id="${d.id}"]`); if (inp) inp.value = it.portion ? it.qty : it.grams;
  save(); refreshCalc(d.m, d.id);
};
A['ing-set'] = d => {
  const it = draft(d.m).find(x => x.id === d.id); if (!it) return;
  it.grams = Number(d.g);
  const inp = document.querySelector(`[data-i="ing-g"][data-id="${d.id}"]`); if (inp) inp.value = it.grams;
  save(); refreshCalc(d.m, d.id);
};
C['ing-g'] = el => {
  const it = draft(el.dataset.m).find(x => x.id === el.dataset.id); if (!it) return;
  const v = Math.max(0, Number(el.value.replace(',', '.')) || 0);
  if (it.portion) it.qty = v; else it.grams = v;
  save('typing'); refreshCalc(el.dataset.m, it.id);
};
document.addEventListener('focusin', e => { if (e.target.matches?.('[data-i="ing-g"]')) e.target.select(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('[data-i="ing-g"]')) e.target.blur(); });

A['calc-log'] = d => {
  const items = draft(d.m).filter(it => (it.portion ? Number(it.qty) : Number(it.grams)) > 0);
  if (!items.length) return toast('Enter a weight for at least one ingredient');
  const list = items.map(it => {
    const f = it.food;
    if (!findFood(f.id) && f.id) store.s.foodCache[f.id] = f;   // remember USDA foods so the entry can be edited later
    if (it.portion) return { id: uid(), meal: d.m, foodId: null, name: f.name, grams: 0, ...itemNutr(it) };
    return entryFrom(f, Number(it.grams), d.m);
  });
  store.s.drafts[d.m] = [];
  addEntries(list);
  ui.addQ = '';
  toast(`Logged ${list.length} item${list.length === 1 ? '' : 's'} · ${fmt(totals(list).kcal)} kcal`);
  go('food');
};
A['calc-save'] = d => {
  const items = draft(d.m); if (!items.length) return;
  const def = `${mealLabel(d.m)} · ${items.map(i => short(i.food.name).split(',')[0]).slice(0, 3).join(', ')}`;
  sheet(`<h3 class="sheet-title">Save as a meal</h3><p class="muted small">Load it again any time from the calculator and adjust the weights.</p>
    <label class="label">Name</label><input class="input" data-name value="${esc(def)}">
    <div class="row gap-s mt"><button class="btn ghost grow" data-close>Cancel</button><button class="btn primary grow" data-ok>Save</button></div>`, {
    onMount: (b, close) => b.querySelector('[data-ok]').onclick = () => {
      const list = items.map(it => {
        const f = it.food;
        if (!findFood(f.id) && f.id) store.s.foodCache[f.id] = f;
        const e = it.portion ? { meal: d.m, foodId: null, name: f.name, grams: 0, ...itemNutr(it) } : entryFrom(f, Number(it.grams) || 0, d.m);
        delete e.id; return e;
      });
      store.s.savedMeals.unshift({ id: uid(), name: b.querySelector('[data-name]').value.trim() || def, meal: d.m, items: list });
      save(); close(); toast('Meal saved'); refreshResults();
    }
  });
};
A['calc-load'] = d => {
  const [type, id] = d.id.split(':');
  const src = type === 'plan'
    ? PLAN_MEALS[id].items.map(([fid, g]) => ({ foodId: fid, grams: g }))
    : (store.s.savedMeals.find(s => s.id === id)?.items || []);
  for (const e of src) {
    const f = e.foodId && findFood(e.foodId);
    if (f && e.grams > 0) { addToDraft(d.m, f, e.grams); continue; }
    // entry without a food record: rebuild a per-100 g food from its totals
    const vals = Object.fromEntries(Object.entries(e).filter(([k]) => ALL_KEYS.includes(k)));
    if (e.grams > 0) {
      const per = Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, v * 100 / e.grams]));
      addToDraft(d.m, { id: e.foodId || 'x_' + uid(), name: e.name, ...per, servings: [] }, e.grams);
    } else draft(d.m).push({ id: uid(), food: { id: null, name: e.name, ...vals, src: 'mine', servings: [] }, portion: true, qty: 1 });
  }
  save(); render(); toast(`Loaded ${src.length} ingredients — adjust the weights`);
};
A['del-saved'] = async d => {
  if (!await confirmSheet('Delete saved meal?', 'This only removes the shortcut.', 'Delete')) return;
  store.s.savedMeals = store.s.savedMeals.filter(s => s.id !== d.id); save(); render();
};

// ingredient details: every nutrient for this amount + per 100 g, and the USDA source
A['ing-info'] = d => {
  const it = draft(d.m).find(x => x.id === d.id); if (!it) return;
  foodInfoSheet(it.food, it.portion ? null : Number(it.grams));
};
function foodInfoSheet(f, grams) {
  const per = scaleFood(f, 100);
  const amt = grams ? scaleFood(f, grams) : null;
  const t = amt || per;
  const keys = ALL_KEYS.filter(k => per[k] != null);
  const cell = (o, k) => o[k] == null ? '–' : nf(o[k]);
  sheet(`<h3 class="sheet-title">${esc(f.name)}</h3>
    ${f.usda && f.usda !== f.name ? `<p class="muted small">USDA: ${esc(f.usda)}</p>` : ''}
    ${nutrientPanel(totals([t]), { title: grams ? `${fmt(grams)} g` : 'Per 100 g', compact: true, details: false })}
    <table class="ntable"><thead><tr><th>Nutrient</th>${amt ? `<th>${fmt(grams)} g</th>` : ''}<th>100 g</th><th>% need</th></tr></thead><tbody>
      ${keys.map(k => { const need = dailyNeed(k, store.s.profile, store.s.targets); return `<tr><td>${LABEL[k]}</td>${amt ? `<td class="tnum">${cell(amt, k)} ${UNIT[k]}</td>` : ''}<td class="tnum">${cell(per, k)} ${UNIT[k]}</td><td class="tnum muted">${need ? Math.round(t[k] / need * 100) + '%' : ''}</td></tr>`; }).join('')}
    </tbody></table>
    <p class="muted tiny mt-s">${f.fdc ? `Source: USDA FoodData Central (SR Legacy) · <a href="https://fdc.nal.usda.gov/food-details/${f.fdc}/nutrients" target="_blank" rel="noopener">FDC #${f.fdc}</a>` : f.src === 'est' ? 'Source: per-plate estimate for a typical Malaysian/Singapore serving (HPB / MyFCD averages). Vitamins & minerals not available.' : 'Source: your own entry / product label.'}</p>
    <button class="btn ghost full mt-s" data-close>Close</button>`, { tall: true });
}

// ---------------------------------------------------------------- quantity sheet
function qtySheet(food, { meal = 'snack', grams, entry } = {}) {
  const servings = [...(food.servings || []), ['100 g', 100]];
  let unit = entry ? 'g' : 0;      // index into servings or 'g'
  let amount = entry ? entry.grams : 1;
  let curMeal = entry ? entry.meal : meal;
  if (!entry && grams) {
    const idx = servings.findIndex(s => s[1] === grams);
    if (idx >= 0) { unit = idx; amount = 1; } else { unit = 'g'; amount = grams; }
  }
  const gramsNow = () => unit === 'g' ? Number(amount) || 0 : (Number(amount) || 0) * servings[unit][1];
  const preview = () => {
    const g = gramsNow(), k = g / 100;
    return `<div class="qty-prev"><div><b class="tnum">${fmt(food.kcal * k)}</b><span>kcal</span></div><div style="--c:var(--protein)"><b class="tnum">${num(food.p * k, 1)}</b><span>protein</span></div><div style="--c:var(--carbs)"><b class="tnum">${num(food.c * k, 1)}</b><span>carbs</span></div><div style="--c:var(--fat)"><b class="tnum">${num(food.f * k, 1)}</b><span>fat</span></div></div>
      <div class="muted small center-text">${fmt(g)} g · fibre ${num(food.fib * k, 1)} g · sugar ${num(food.sug * k, 1)} g · sodium ${fmt(food.na * k)} mg</div>`;
  };
  const unitChips = () => servings.map((s, i) => `<button class="chip ${unit === i ? 'on' : ''}" data-u="${i}">${esc(s[0])}</button>`).join('') + `<button class="chip ${unit === 'g' ? 'on' : ''}" data-u="g">grams</button>`;
  const mealChips = () => MEALS.map(m => `<button class="chip sm ${curMeal === m.id ? 'on' : ''}" data-meal="${m.id}">${m.label}</button>`).join('');
  sheet(`<h3 class="sheet-title">${esc(food.name)}</h3>
    <div data-prev>${preview()}</div>
    <button class="linkish small center-text full" data-allnut>${icon('info', 14)} All nutrients — vitamins, minerals & source</button>
    <div class="label mt">Amount</div>
    <div class="row gap-s center"><button class="iconbtn" data-step="-1">${icon('minus')}</button><input class="input big center-text tnum" inputmode="decimal" data-amt value="${amount}"><button class="iconbtn" data-step="1">${icon('plus')}</button></div>
    <div class="chips wrap mt-s" data-units>${unitChips()}</div>
    <div class="label mt">Meal</div><div class="chips wrap" data-meals>${mealChips()}</div>
    <div class="row gap-s mt">${entry ? `<button class="btn ghost danger" data-del>${icon('trash', 18)}</button>` : ''}<button class="btn primary grow" data-ok>${entry ? 'Save' : 'Add'}</button></div>
    ${!food.builtin ? `<button class="btn ghost full mt-s" data-editfood>${icon('edit', 16)} Edit this food</button>` : ''}`, {
    onMount: (b, close) => {
      const amt = b.querySelector('[data-amt]');
      const refresh = () => { b.querySelector('[data-prev]').innerHTML = preview(); };
      amt.addEventListener('input', () => { amount = amt.value.replace(',', '.'); refresh(); });
      amt.addEventListener('focus', () => amt.select());
      b.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.step) {
          const step = unit === 'g' ? 10 : 0.5;
          amount = Math.max(0, Math.round(((Number(amount) || 0) + Number(t.dataset.step) * step) * 10) / 10);
          amt.value = amount; refresh();
        } else if (t.dataset.u !== undefined) {
          const g = gramsNow();
          unit = t.dataset.u === 'g' ? 'g' : Number(t.dataset.u);
          amount = unit === 'g' ? Math.round(g) : Math.round((g / servings[unit][1]) * 10) / 10 || 1;
          amt.value = amount;
          b.querySelector('[data-units]').innerHTML = unitChips(); refresh();
        } else if (t.dataset.meal) {
          curMeal = t.dataset.meal; b.querySelector('[data-meals]').innerHTML = mealChips();
        } else if ('ok' in t.dataset) {
          const g = gramsNow();
          if (!(g > 0)) return toast('Enter an amount');
          const k = foodDate();
          const fresh = entryFrom(food, Math.round(g * 10) / 10, curMeal);
          if (entry) {
            const arr = store.s.food[k]; const i = arr.findIndex(x => x.id === entry.id);
            arr[i] = { ...fresh, id: entry.id };
            save(); close(); render(); toast('Updated');
          } else {
            addEntries([fresh]); close(); toast(`Added ${esc(food.name)} · ${fresh.kcal} kcal`);
            if (location.hash.startsWith('#/food')) render();
          }
        } else if ('del' in t.dataset) {
          const k = foodDate(); store.s.food[k] = foodOn(k).filter(x => x.id !== entry.id); save(); close(); render(); toast('Removed');
        } else if ('allnut' in t.dataset) {
          foodInfoSheet(food, gramsNow());
        } else if ('editfood' in t.dataset) {
          close(); foodEditor(curMeal, food);
        }
      });
    }
  });
}

// ---------------------------------------------------------------- quick add / custom food
A['quick-add'] = d => quickAddSheet(d.m);
function quickAddSheet(meal, entry) {
  const v = entry || { name: '', kcal: '', p: '', c: '', f: '' };
  sheet(`<h3 class="sheet-title">${entry ? 'Edit quick entry' : 'Quick add'}</h3>
    <p class="muted small">For restaurant meals or anything without a label — estimate is better than nothing.</p>
    <label class="label">Description</label><input class="input" data-f="name" value="${esc(v.name)}" placeholder="e.g. Office lunch">
    <div class="grid2 mt-s">
      <div><label class="label">Calories (kcal)</label><input class="input" inputmode="decimal" data-f="kcal" value="${esc(v.kcal)}"></div>
      <div><label class="label">Protein (g)</label><input class="input" inputmode="decimal" data-f="p" value="${esc(v.p)}"></div>
      <div><label class="label">Carbs (g)</label><input class="input" inputmode="decimal" data-f="c" value="${esc(v.c)}"></div>
      <div><label class="label">Fat (g)</label><input class="input" inputmode="decimal" data-f="f" value="${esc(v.f)}"></div>
    </div>
    <div class="label mt">Meal</div><div class="chips wrap">${MEALS.map(m => `<button class="chip sm ${(entry?.meal || meal) === m.id ? 'on' : ''}" data-meal="${m.id}">${m.label}</button>`).join('')}</div>
    <div class="row gap-s mt">${entry ? `<button class="btn ghost danger" data-del>${icon('trash', 18)}</button>` : ''}<button class="btn primary grow" data-ok>${entry ? 'Save' : 'Add'}</button></div>`, {
    onMount: (b, close) => {
      let curMeal = entry?.meal || meal;
      b.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.meal) { curMeal = t.dataset.meal; b.querySelectorAll('[data-meal]').forEach(x => x.classList.toggle('on', x === t)); }
        const k = foodDate();
        if ('del' in t.dataset) { store.s.food[k] = foodOn(k).filter(x => x.id !== entry.id); save(); close(); render(); }
        if ('ok' in t.dataset) {
          const g = f => Number(b.querySelector(`[data-f="${f}"]`).value.replace(',', '.')) || 0;
          const p = g('p'), c = g('c'), f = g('f');
          let kcal = g('kcal'); if (!kcal) kcal = Math.round(p * 4 + c * 4 + f * 9);
          if (!kcal) return toast('Enter calories or macros');
          const name = b.querySelector('[data-f="name"]').value.trim() || 'Quick add';
          const obj = { id: entry?.id || uid(), meal: curMeal, name, kcal: Math.round(kcal), p, c, f, fib: 0, sug: 0, na: 0, grams: 0 };
          if (entry) { const arr = store.s.food[k]; arr[arr.findIndex(x => x.id === entry.id)] = obj; } else store.s.food[k] = [...foodOn(k), obj];
          save(); close(); render(); toast(entry ? 'Updated' : `Added ${obj.kcal} kcal`);
        }
      });
    }
  });
}

A['new-food'] = d => foodEditor(d.m);
function foodEditor(meal, existing) {
  const f = existing || { name: '', kcal: '', p: '', c: '', f: '', fib: '', sug: '', na: '', servings: [['1 serving', 100]] };
  const s = f.servings?.[0] || ['1 serving', 100];
  sheet(`<h3 class="sheet-title">${existing ? 'Edit food' : 'Create food'}</h3>
    <p class="muted small">Copy the values <b>per 100 g</b> from the nutrition label.</p>
    <label class="label">Name</label><input class="input" data-f="name" value="${esc(f.name)}" placeholder="e.g. Brand protein yoghurt">
    <div class="grid2 mt-s">
      ${[['kcal', 'Calories (kcal)'], ['p', 'Protein (g)'], ['c', 'Carbs (g)'], ['f', 'Fat (g)'], ['fib', 'Fibre (g)'], ['sug', 'Sugar (g)'], ['na', 'Sodium (mg)']].map(([k, l]) => `<div><label class="label">${l}</label><input class="input" inputmode="decimal" data-f="${k}" value="${esc(f[k])}"></div>`).join('')}
    </div>
    <div class="grid2 mt-s"><div><label class="label">Serving name</label><input class="input" data-f="sname" value="${esc(s[0])}"></div><div><label class="label">Serving size (g)</label><input class="input" inputmode="decimal" data-f="sg" value="${esc(s[1])}"></div></div>
    <div class="row gap-s mt">${existing ? `<button class="btn ghost danger" data-del>${icon('trash', 18)}</button>` : ''}<button class="btn primary grow" data-ok>Save food</button></div>`, {
    tall: true,
    onMount: (b, close) => b.addEventListener('click', async e => {
      const t = e.target.closest('button'); if (!t) return;
      if ('del' in t.dataset) {
        store.s.customFoods = store.s.customFoods.filter(x => x.id !== existing.id); save(); close(); render(); return;
      }
      if (!('ok' in t.dataset)) return;
      const v = k => b.querySelector(`[data-f="${k}"]`).value.trim();
      const n = k => Number(v(k).replace(',', '.')) || 0;
      if (!v('name')) return toast('Give it a name');
      const food = { id: existing?.id || 'u_' + uid(), name: v('name'), cat: 'Mine', kcal: n('kcal') || Math.round(n('p') * 4 + n('c') * 4 + n('f') * 9), p: n('p'), c: n('c'), f: n('f'), fib: n('fib'), sug: n('sug'), na: n('na'), servings: [[v('sname') || '1 serving', n('sg') || 100]] };
      if (existing) store.s.customFoods[store.s.customFoods.findIndex(x => x.id === existing.id)] = food;
      else store.s.customFoods.unshift(food);
      save(); close();
      if (!existing && location.hash.startsWith('#/add')) { const it = addToDraft(meal, food, food.servings[0][1]); ui.focusGrams = it.id; }
      render();
    })
  });
}

// ---------------------------------------------------------------- online search (Open Food Facts — packaged foods)
let onlineState = { q: '', items: [], loading: false, error: '' };
function onlineSection(meal) {
  const q = ui.addQ.trim();
  if (onlineState.q !== q || (!onlineState.items.length && !onlineState.loading && !onlineState.error))
    return `<button class="btn ghost full mt-s" data-a="online-go" data-m="${meal}">${icon('globe', 18)} Search packaged foods online for “${esc(q)}”</button>`;
  if (onlineState.loading) return `<p class="muted small pad-x">Searching Open Food Facts…</p>`;
  if (onlineState.error) return `<p class="muted small pad-x">${esc(onlineState.error)}</p>`;
  return `<div class="label mt-s">Packaged foods <span class="muted">· Open Food Facts, from product labels</span></div><div class="card flush">${onlineState.items.map(f => resultRow(f, meal)).join('')}</div>`;
}
A['online-go'] = () => onlineSearch();
function offToFood(p) {
  const n = p.nutriments || {};
  const kcal = n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : null);
  if (kcal == null) return null;
  const name = [p.brands?.split(',')[0], p.product_name].filter(Boolean).join(' · ') || 'Unnamed product';
  const sg = parseFloat(p.serving_quantity) || 100;
  const opt = (v, mult = 1) => (v == null || v === '' ? undefined : Math.round(Number(v) * mult * 100) / 100);
  return {
    id: 'off_' + (p.code || uid()), name, cat: 'Mine', kcal: Math.round(kcal), p: +(n.proteins_100g || 0), c: +(n.carbohydrates_100g || 0), f: +(n.fat_100g || 0),
    fib: +(n.fiber_100g || 0), sug: +(n.sugars_100g || 0), na: Math.round((n.sodium_100g || 0) * 1000),
    sat: opt(n['saturated-fat_100g']), chol: opt(n.cholesterol_100g, 1000), k: opt(n.potassium_100g, 1000), ca: opt(n.calcium_100g, 1000), fe: opt(n.iron_100g, 1000),
    vc: opt(n['vitamin-c_100g'], 1000), servings: [[p.serving_size || '1 serving', sg]]
  };
}
async function onlineSearch() {
  const q = ui.addQ.trim();
  if (!q) return;
  onlineState = { q, items: [], loading: true, error: '' };
  refreshResults();
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=25&fields=code,product_name,brands,nutriments,serving_size,serving_quantity`;
    const r = await fetch(url);
    const j = await r.json();
    onlineState.items = (j.products || []).map(offToFood).filter(Boolean);
    if (!onlineState.items.length) onlineState.error = 'No packaged foods found online.';
  } catch (e) {
    onlineState.error = 'Could not reach Open Food Facts. Check your internet connection.';
  }
  onlineState.loading = false;
  refreshResults();
}
const keepOnline = f => { if (f && String(f.id).startsWith('off_') && !store.s.customFoods.find(x => x.id === f.id)) { store.s.customFoods.unshift(cleanFood(f)); save(); } };

// ---------------------------------------------------------------- barcode scanner
A.scan = d => {
  let stream, raf, stopped = false;
  const stop = () => { stopped = true; cancelAnimationFrame(raf); stream && stream.getTracks().forEach(t => t.stop()); };
  sheet(`<h3 class="sheet-title">Scan barcode</h3>
    <div class="scanbox"><video playsinline muted></video><div class="scanline"></div></div>
    <p class="muted small center-text" data-msg>Point the camera at the barcode</p>
    <div class="row gap-s mt"><input class="input grow" inputmode="numeric" placeholder="or type the barcode" data-code><button class="btn primary" data-go>Look up</button></div>`, {
    onClose: stop,
    onMount: async (b, close) => {
      const msg = b.querySelector('[data-msg]');
      const lookup = async code => {
        msg.textContent = 'Looking up ' + code + '…';
        try {
          const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,brands,nutriments,serving_size,serving_quantity`);
          const j = await r.json();
          const f = j.product && offToFood({ ...j.product, code });
          if (!f) { msg.textContent = 'Product not found — try “Create food”.'; return; }
          keepOnline(f);
          close(); const it = addToDraft(d.m, f, f.servings?.[0]?.[1] || 100); ui.focusGrams = it.id; render(); toast(`Added ${esc(short(f.name))}`);
        } catch { msg.textContent = 'Lookup failed — check internet connection.'; }
      };
      b.querySelector('[data-go]').onclick = () => { const c = b.querySelector('[data-code]').value.trim(); if (c) { stop(); lookup(c); } };
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = b.querySelector('video'); v.srcObject = stream; await v.play();
        const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
        const loop = async () => {
          if (stopped) return;
          try { const codes = await det.detect(v); if (codes.length) { stop(); return lookup(codes[0].rawValue); } } catch { }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch (e) { msg.textContent = 'Camera unavailable (needs the HTTPS address). Type the barcode instead.'; }
    }
  });
};
