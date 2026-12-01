// Energy + nutrition target engine used by the setup wizard and the profile page.
// Every number traces to a published source (see SOURCES at the bottom).
// Pure functions: no imports from the store, so they are easy to test.

// ---------------------------------------------------------------- daily life (job)
// Physical activity level (PAL) for daily life WITHOUT planned exercise. Anchored to the
// FAO/WHO/UNU (2001) lifestyle bands: sedentary/light 1.40–1.69, active 1.70–1.99, vigorous 2.00–2.40.
// Planned exercise is added on top from MET values, so these sit at the low end of each band.
export const JOBS = [
  { id: 'desk', label: 'Mostly sitting', sub: 'Office, student, driver, working from home', pal: 1.40 },
  { id: 'mixed', label: 'Sitting & standing', sub: 'Teacher, lab work, retail, light walking', pal: 1.55 },
  { id: 'feet', label: 'On my feet all day', sub: 'Nurse, waiter, warehouse, delivery on foot', pal: 1.70 },
  { id: 'heavy', label: 'Heavy physical work', sub: 'Construction, farming, moving, labouring', pal: 1.90 }
];

// ---------------------------------------------------------------- exercise (METs)
// 2024 Adult Compendium of Physical Activities (Herrmann et al., J Sport Health Sci 2024). Code in brackets.
export const LIFT_EFFORT = [
  { id: 'light', label: 'Light', sub: 'Machines, long rests', met: 3.5, code: '02054' },
  { id: 'hard', label: 'Hard', sub: 'Compound lifts, 1–2 reps in reserve', met: 5.0, code: '02052' },
  { id: 'vigorous', label: 'Very hard', sub: 'Bodybuilding pace, short rests', met: 6.0, code: '02050' }
];
export const SPORTS = [
  { id: 'pickleball', label: 'Pickleball', met: 4.5, code: '15685', note: 'no adult entry; doubles tennis used' },
  { id: 'badminton', label: 'Badminton', met: 5.5, code: '15030' },
  { id: 'badminton_comp', label: 'Badminton (competitive)', met: 7.0, code: '15020' },
  { id: 'futsal', label: 'Futsal', met: 7.8, code: '15195' },
  { id: 'football', label: 'Football (casual)', met: 7.0, code: '15610' },
  { id: 'basketball', label: 'Basketball', met: 7.5, code: '15055' },
  { id: 'tennis', label: 'Tennis', met: 6.8, code: '15675' },
  { id: 'table_tennis', label: 'Table tennis', met: 4.0, code: '15660' },
  { id: 'volleyball', label: 'Volleyball', met: 4.0, code: '15710' },
  { id: 'squash', label: 'Squash', met: 7.3, code: '15652' },
  { id: 'netball', label: 'Netball', met: 7.0, code: '15477' },
  { id: 'jogging', label: 'Jogging', met: 7.5, code: '12020' },
  { id: 'running', label: 'Running (10 km/h)', met: 9.3, code: '12050' },
  { id: 'walking', label: 'Brisk walking', met: 4.8, code: '17200' },
  { id: 'hiking', label: 'Hiking', met: 5.3, code: '17082' },
  { id: 'cycling', label: 'Cycling', met: 7.0, code: '01014' },
  { id: 'spin', label: 'Spin class', met: 9.0, code: '01270' },
  { id: 'swimming', label: 'Swimming laps', met: 5.8, code: '18240' },
  { id: 'hiit', label: 'HIIT', met: 7.0, code: '02210' },
  { id: 'circuit', label: 'Circuit training', met: 7.5, code: '02040' },
  { id: 'martial', label: 'Martial arts / Muay Thai', met: 10.3, code: '15430' },
  { id: 'boxing_bag', label: 'Boxing (bag work)', met: 5.8, code: '15110' },
  { id: 'climbing', label: 'Rock climbing', met: 8.0, code: '15533' },
  { id: 'yoga', label: 'Yoga', met: 2.3, code: '02150' },
  { id: 'pilates', label: 'Pilates', met: 2.8, code: '02105' },
  { id: 'zumba', label: 'Zumba / dance class', met: 6.5, code: '02310' },
  { id: 'rowing', label: 'Rowing machine', met: 7.3, code: '02070' },
  { id: 'elliptical', label: 'Elliptical', met: 5.0, code: '02048' },
  { id: 'skipping', label: 'Skipping rope', met: 11.0, code: '02068' }
];
export const sportById = id => SPORTS.find(s => s.id === id);

// ---------------------------------------------------------------- goal pace
// Loss: NIH/CDC advise ≤ 0.5–1 kg/week; for lifters, 0.5–1 % of body weight/week protects muscle
// (Helms et al. 2014). The slowest option is a recomposition pace.
// Gain: 0.25–0.5 %/week limits fat gain for trained lifters (Iraki et al. 2019).
export const PACES = {
  lose: [
    { id: 'gentle', label: 'Recomp', pct: 0.25, sub: 'Keeps and builds the most muscle' },
    { id: 'steady', label: 'Steady', pct: 0.5, sub: 'Good balance of speed and strength' },
    { id: 'fast', label: 'Faster', pct: 0.75, sub: 'Harder — hunger, slower recovery' }
  ],
  gain: [
    { id: 'gentle', label: 'Lean', pct: 0.15, sub: 'Least fat gain' },
    { id: 'steady', label: 'Steady', pct: 0.25, sub: 'Recommended for most lifters' },
    { id: 'fast', label: 'Faster', pct: 0.5, sub: 'Beginners, or if you gain slowly' }
  ]
};
export const KCAL_PER_KG = 7700;   // ≈ energy in 1 kg of body weight change (widely used; NIH Body Weight Planner uses a dynamic version)

// ---------------------------------------------------------------- helpers
const r5 = v => Math.round(v / 5) * 5;
const r10 = v => Math.round(v / 10) * 10;
export const bmiOf = (kg, cm) => kg / ((cm / 100) ** 2);
export const kgAtBmi = (bmi, cm) => bmi * (cm / 100) ** 2;

/** weekly net exercise energy: (MET − 1) × kg × hours. BMR already covers the resting "1". */
export function exerciseKcalWeek(p, kg) {
  const lines = [];
  const L = p.lifting || {};
  if (L.days > 0 && L.min > 0) {
    const eff = LIFT_EFFORT.find(e => e.id === L.effort) || LIFT_EFFORT[1];
    lines.push({ label: 'Weight training', days: L.days, min: L.min, met: eff.met, kcal: (eff.met - 1) * kg * (L.min / 60) * L.days });
  }
  for (const s of p.sports || []) {
    const d = sportById(s.id); if (!d || !(s.days > 0) || !(s.min > 0)) continue;
    lines.push({ label: d.label, days: s.days, min: s.min, met: d.met, kcal: (d.met - 1) * kg * (s.min / 60) * s.days });
  }
  return { lines, week: lines.reduce((a, l) => a + l.kcal, 0), hours: lines.reduce((a, l) => a + l.days * l.min / 60, 0) };
}

/** Basal metabolic rate. Mifflin-St Jeor (1990); Katch-McArdle when body-fat % is known. */
export function bmrOf(p, kg) {
  if (p.bodyFat > 3 && p.bodyFat < 60) {
    const lbm = kg * (1 - p.bodyFat / 100);
    return { value: Math.round(370 + 21.6 * lbm), method: 'Katch-McArdle (uses your body-fat %)' };
  }
  return { value: Math.round(10 * kg + 6.25 * p.height - 5 * p.age + (p.sex === 'female' ? -161 : 5)), method: 'Mifflin-St Jeor' };
}

/**
 * Full plan from a profile.
 * p: { sex, age, height, weight, targetWeight, bodyFat?, job, lifting:{days,min,effort}, sports:[{id,days,min}], pace, special? }
 */
export function computePlan(p) {
  const kg = Number(p.weight) || 70;
  const age = Number(p.age) || 30, female = p.sex === 'female', teen = age < 18;
  const warnings = [];

  // ---- energy out
  const bmr = bmrOf(p, kg);
  const job = JOBS.find(j => j.id === p.job) || JOBS[0];
  const ex = exerciseKcalWeek(p, kg);
  const daily = Math.round(bmr.value * job.pal);
  const exDay = Math.round(ex.week / 7);
  const tdeeFormula = daily + exDay;
  // Personal correction learned at a recalibration: real intake vs real weight change (energy balance).
  const tdeeOffset = Math.round(Number(p.tdeeOffset) || 0);
  const tdee = tdeeFormula + tdeeOffset;

  // ---- goal
  const goalKg = Number(p.targetWeight) || kg;
  const diff = goalKg - kg;
  let goal = Math.abs(diff) < 1 ? 'maintain' : diff < 0 ? 'lose' : 'gain';
  if (p.special) goal = 'maintain';
  const paces = PACES[goal] || [];
  let pace = paces.find(x => x.id === p.pace) || paces[1] || null;
  if (teen && goal === 'lose') pace = paces[0];
  const rate = pace ? +(kg * pace.pct / 100).toFixed(2) : 0;   // kg/week, positive
  const signed = goal === 'lose' ? -rate : goal === 'gain' ? rate : 0;
  let kcal = tdee + Math.round(signed * KCAL_PER_KG / 7);

  // Pregnancy / breastfeeding (IOM Estimated Energy Requirements): no deficit.
  if (p.special === 'pregnant') { kcal = tdee + 340; warnings.push('Pregnancy: +340 kcal applies from the 2nd trimester (+450 in the 3rd), none in the 1st. Please plan with your doctor or midwife — weight-loss targets are switched off.'); }
  if (p.special === 'breastfeeding') { kcal = tdee + 330; warnings.push('Breastfeeding: +330 kcal (first 6 months). Weight-loss targets are switched off — check with your doctor before cutting.'); }

  // Safety floor: NHLBI — below 1,200 (women) / 1,500 (men) kcal needs medical supervision.
  const floor = female ? 1200 : 1500;
  if (kcal < floor) { kcal = floor; warnings.push(`Raised to ${floor} kcal — eating less than that without medical supervision isn't recommended (NIH).`); }
  if (kcal < bmr.value && goal === 'lose') warnings.push('This is below your BMR. Consider a slower pace so training and recovery don\'t suffer.');
  kcal = r10(kcal);
  const actualRate = goal === 'maintain' ? 0 : Math.abs(kcal - tdee) * 7 / KCAL_PER_KG;
  if (teen) warnings.push('Under 18: you\'re still growing, so the app limits weight loss to the slowest pace. Talk to a doctor before dieting.');

  const goalBmi = bmiOf(goalKg, p.height);
  if (goalBmi < 18.5) warnings.push(`A goal of ${goalKg} kg is a BMI of ${goalBmi.toFixed(1)}, below the healthy range (WHO: 18.5). Consider at least ${Math.ceil(kgAtBmi(18.5, p.height))} kg.`);

  // ---- protein (ISSN position stand 2017: 1.4–2.0 g/kg; Morton et al. 2018: 1.6, up to 2.2 g/kg;
  //      during a deficit lifters do best near the top of that range — Helms et al. 2014)
  const lifts = (p.lifting?.days || 0) >= 2;
  const active = ex.hours >= 2.5;   // WHO: 150 min/week moderate activity
  let gPerKg = lifts ? (goal === 'lose' ? 2.0 : 1.8) : active ? 1.4 : (age >= 65 ? 1.2 : 1.0);
  if (p.special) gPerKg = Math.max(gPerKg, 1.1);   // RDA in pregnancy/lactation
  // With a high BMI, base protein on a healthier reference weight so it isn't inflated by fat mass.
  const refKg = bmiOf(kg, p.height) > 27 ? Math.max(goalKg, kgAtBmi(25, p.height)) : kg;
  const protein = r5(Math.min(gPerKg * refKg, kg * 2.2));

  // ---- fat: 25 % of calories (IOM AMDR 20–35 %), at least 0.6 g/kg for hormones
  const fat = r5(Math.max(kcal * 0.25 / 9, kg * 0.6));
  // ---- carbs: the rest (RDA minimum 130 g/day)
  const carbs = Math.max(0, r5((kcal - protein * 4 - fat * 9) / 4));
  if (carbs < 130) warnings.push('Carbs come out under 130 g/day (the RDA minimum). Training will feel harder — a slower pace would fix this.');

  // ---- fibre: IOM Adequate Intake 14 g per 1,000 kcal
  const fibre = Math.round(kcal / 1000 * 14);
  // ---- sugars: under 10 % of calories (Dietary Guidelines for Americans 2020–2025, WHO)
  const sugar = r5(kcal * 0.10 / 4);
  // ---- sodium: under 2,300 mg (NASEM 2019 Chronic Disease Risk Reduction intake)
  const sodium = 2300;
  // ---- water from drinks: NASEM AI total water 3.7 L men / 2.7 L women (14–18: 3.3 / 2.3), ~80 % from drinks,
  //      plus ~0.5 L per hour of exercise (ACSM fluid replacement guidance), averaged per day
  const baseWater = teen ? (female ? 1800 : 2600) : (female ? 2200 : 3000);
  const water = Math.round((baseWater + ex.hours / 7 * 500) / 250) * 250;
  // ---- sleep: AASM — teens 8–10 h, adults 7+ h (NSF 7–9); 65+: 7–8 h
  const sleep = teen ? 9 : age >= 65 ? 7.5 : 8;
  // ---- steps: Paluch et al. 2022 (Lancet Public Health) — benefit levels off at 8–10k (<60 y) / 6–8k (60+)
  const steps = age >= 60 ? 7000 : 9000;

  const weeks = goal === 'maintain' || !actualRate ? 0 : Math.abs(diff) / actualRate;
  return {
    bmr: bmr.value, bmrMethod: bmr.method, job, pal: job.pal, daily, exercise: ex, exDay, tdee, tdeeFormula, tdeeOffset,
    goal, goalKg, diff, pace, rate: +actualRate.toFixed(2), weeks,
    targets: { kcal, protein, fat, carbs, fibre, sugar, sodium, water, steps, sleep },
    gPerKg, refKg, warnings, effPal: +(tdee / bmr.value).toFixed(2)
  };
}

/** kcal for each pace option (for the pace picker) */
export function paceOptions(p) {
  const kg = Number(p.weight) || 70, diff = (Number(p.targetWeight) || kg) - kg;
  const goal = Math.abs(diff) < 1 ? 'maintain' : diff < 0 ? 'lose' : 'gain';
  return (PACES[goal] || []).map(x => ({ ...x, plan: computePlan({ ...p, pace: x.id }) }));
}

export const SOURCES = [
  ['BMR', 'Mifflin-St Jeor equation (Am J Clin Nutr 1990) — rated most accurate by the Academy of Nutrition and Dietetics; Katch-McArdle if body-fat % is entered', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
  ['Daily life', 'FAO/WHO/UNU Human Energy Requirements (2001) — physical activity level bands', 'https://www.fao.org/4/y5686e/y5686e00.htm'],
  ['Exercise', '2024 Adult Compendium of Physical Activities — MET value for each activity', 'https://pacompendium.com/adult-compendium/'],
  ['Weight change', 'CDC / NIH — lose about 0.5–1 kg a week; NHLBI calorie floors of 1,200 / 1,500 kcal', 'https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html'],
  ['Protein', 'International Society of Sports Nutrition position stand (2017): 1.4–2.0 g/kg for people who exercise', 'https://pubmed.ncbi.nlm.nih.gov/28642676/'],
  ['Fat, carbs, fibre, water', 'National Academies Dietary Reference Intakes — fat 20–35 %, carbs ≥ 130 g, fibre 14 g per 1,000 kcal, water AI', 'https://www.ncbi.nlm.nih.gov/books/NBK545442/'],
  ['Sugar & sodium', 'Dietary Guidelines for Americans 2020–2025 — added sugars < 10 % of calories, sodium < 2,300 mg', 'https://www.dietaryguidelines.gov/'],
  ['Vitamins & minerals', 'NIH Office of Dietary Supplements — RDA/AI by age and sex', 'https://ods.od.nih.gov/HealthInformation/nutrientrecommendations.aspx'],
  ['Sleep', 'American Academy of Sleep Medicine — 7+ hours for adults, 8–10 for teens', 'https://aasm.org/seven-or-more-hours-of-sleep-per-night-a-health-necessity-for-adults/'],
  ['Steps', 'Paluch et al., Lancet Public Health 2022 — meta-analysis of daily steps and mortality', 'https://pubmed.ncbi.nlm.nih.gov/35247352/'],
  ['Recalibration', 'Hall 2008 — energy balance: intake minus the energy in weight change gives your real maintenance', 'https://pubmed.ncbi.nlm.nih.gov/17848938/'],
  ['Deload weeks', 'Bell et al. 2023 — international Delphi consensus on deloading in strength and physique training', 'https://pubmed.ncbi.nlm.nih.gov/37730925/'],
  ['Body weight', 'WHO BMI classification (healthy 18.5–24.9; for Asian populations WHO suggests extra risk from 23)', 'https://pubmed.ncbi.nlm.nih.gov/14726171/']
];
