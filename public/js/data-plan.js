// Programme data derived from body_recomposition_programme.md (+ a few recommended additions, marked optional).

const ex = (id, sets, min, max, extra = {}) => ({ id, sets, min, max, ...extra });

export const DEFAULT_TEMPLATES = {
  A: {
    name: 'Full Body A', short: 'A', color: '#c6f432', focus: 'Push emphasis · squat',
    exercises: [
      ex('db_bench', 3, 8, 12),
      ex('one_arm_row', 3, 10, 12),
      ex('goblet_squat', 3, 10, 12),
      ex('db_shoulder_press', 3, 8, 12),
      ex('lateral_raise', 3, 12, 15),
      ex('plank', 3, 45, 60),
      ex('band_face_pull', 2, 15, 20, { optional: true, note: 'Recommended add-on for shoulder health' })
    ]
  },
  B: {
    name: 'Full Body B', short: 'B', color: '#5ab0ff', focus: 'Hinge · pull · single-leg',
    exercises: [
      ex('db_rdl', 3, 8, 12),
      ex('pullup', 3, 6, 12, { note: 'Leave 1–3 reps in reserve. Band pulldown if needed.' }),
      ex('incline_db_press', 3, 10, 12),
      ex('bulgarian_split_squat', 3, 8, 10),
      ex('db_curl', 3, 10, 12),
      ex('hanging_knee_raise', 3, 12, 15, { note: 'No safe setup? Use reverse crunches.' }),
      ex('weighted_crunch', 3, 12, 15, { optional: true, note: 'Ab add-on, as recovery permits' }),
      ex('calf_raise', 2, 12, 20, { optional: true, note: 'Recommended for court footwork' })
    ]
  },
  C: {
    name: 'Full Body C', short: 'C', color: '#ffb547', focus: 'Glutes · back · arms',
    exercises: [
      ex('db_floor_press', 3, 10, 12),
      ex('cs_db_row', 3, 10, 12),
      ex('db_hip_thrust', 3, 10, 12),
      ex('reverse_lunge', 3, 8, 10),
      ex('lateral_raise', 3, 12, 15),
      ex('hammer_curl', 3, 10, 12),
      ex('oh_tri_ext', 3, 10, 12),
      ex('reverse_crunch', 3, 12, 15),
      ex('side_plank', 3, 30, 45, { optional: true, note: 'Ab add-on, as recovery permits' })
    ]
  },
  R: {
    name: 'Recovery & Mobility', short: 'R', color: '#a78bfa', focus: '15-min mobility + walk',
    exercises: [
      ex('brisk_walk', 1, 1200, 2700, { note: '20–45 min easy walk' }),
      ex('cat_camel', 1, 10, 10),
      ex('worlds_greatest', 1, 5, 5),
      ex('hip_90_90', 1, 10, 10),
      ex('thoracic_rotation', 1, 8, 8),
      ex('band_dislocate', 1, 15, 15),
      ex('couch_stretch', 1, 45, 60),
      ex('dead_hang', 2, 30, 45)
    ]
  }
};

// Day types used in the weekly schedule
export const DAY_TYPES = {
  A: { label: 'Full Body A', kind: 'lift' },
  B: { label: 'Full Body B', kind: 'lift' },
  C: { label: 'Full Body C', kind: 'lift' },
  R: { label: 'Recovery & walk', kind: 'recovery' },
  SPORT: { label: 'Sport / Pickleball', kind: 'sport', color: '#2dd4bf' },
  CARDIO: { label: 'Easy cardio', kind: 'cardio', color: '#f472b6' },
  REST: { label: 'Rest / light activity', kind: 'rest', color: '#6b7280' }
};

export const DEFAULT_SCHEDULE = { 1: 'A', 2: 'SPORT', 3: 'B', 4: 'R', 5: 'C', 6: 'SPORT', 0: 'REST' };

export const WARMUP = [
  { name: 'Jumping jacks or brisk march', dose: '2–3 min' },
  { name: 'Arm circles + band pull-aparts', dose: '15 reps' },
  { name: 'Bodyweight squats', dose: '10 reps' },
  { name: 'Hip hinges / glute bridges', dose: '10 reps' },
  { name: 'World\'s greatest stretch', dose: '3 / side' },
  { name: 'Warm-up sets for the first lift', dose: '~50% × 8, ~75% × 4' }
];

export const DEFAULT_TARGETS = {
  kcal: 2450, protein: 150, fat: 70, carbs: 290, fibre: 30, sugar: 60, sodium: 2300,
  water: 3000, steps: 9000, sleep: 8
};

export const DEFAULT_PROFILE = {
  name: '', sex: 'male', age: 27, height: 177, startWeight: 74.1, targetWeight: 70,
  activity: 1.55, startDate: null, sport: 'Pickleball',
  // set by the setup wizard (energy.js)
  job: '', bodyFat: null, special: '', pace: 'gentle',
  equipment: 'home', focus: 'balanced',   // workout programme (programmes.js)
  lifting: { days: 3, min: 60, effort: 'hard' }, sports: [],
  setupDone: null, setupSkipped: false
};

export const MEALS = [
  { id: 'breakfast', label: 'Breakfast', time: '8:00' },
  { id: 'lunch', label: 'Lunch', time: '12:30' },
  { id: 'snack', label: 'Snack', time: '16:00' },
  { id: 'dinner', label: 'Dinner', time: '19:00' },
  { id: 'evening', label: 'Evening', time: '21:00' }
];

// Programme example meals — one-tap logging. [foodId, grams]
export const PLAN_MEALS = {
  breakfast: { name: 'Eggs, toast, banana & milk', items: [['egg', 150], ['bread_wholemeal', 70], ['banana', 118], ['milk_lowfat', 250]] },
  lunch: { name: 'Chicken, rice & broccoli', items: [['chicken_breast', 150], ['rice_white', 200], ['broccoli', 100], ['olive_oil', 5]] },
  snack: { name: 'Greek yoghurt, oats, berries & almonds', items: [['greek_yog_2', 200], ['oats', 40], ['berries', 80], ['almonds', 15]] },
  dinner: { name: 'Salmon, rice & vegetables', items: [['salmon', 150], ['rice_white', 200], ['mixed_veg', 150]] },
  evening: { name: 'Whey shake & fruit', items: [['whey', 30], ['apple', 182]] }
};

export const TIMELINE = [
  { from: 0, to: 2, title: 'Months 1–2', text: 'Establish consistency, learn calorie needs, improve training performance.' },
  { from: 2, to: 5, title: 'Months 3–5', text: 'Continue gradual fat loss and maintain or improve strength.' },
  { from: 5, to: 8, title: 'Months 5–8', text: 'Work towards ~70 kg; reassess waist and body composition.' },
  { from: 8, to: 24, title: 'Months 9–24+', text: 'Prioritise muscle development at maintenance or a small surplus.' }
];

export const TIPS = [
  'Keep 1–3 good reps in reserve on most sets.',
  'When every set hits the top of the rep range with good form, add a little weight.',
  'Weigh yourself after the bathroom, before eating — and judge by the 7-day average.',
  'Protein first: aim for ~150 g every day, spread over 4–5 meals.',
  'Ab exercises build the muscle; a modest deficit reveals it. You can\'t spot-reduce belly fat.',
  'Don\'t train through sharp or worsening pain.',
  'Rest 1–3 minutes between working sets — longer for big lifts.',
  'Sleep 7–9 hours. It\'s when the muscle actually gets built.',
  'No food is banned. Watch sugary drinks, fried food, sauces and alcohol.',
  'Avoid hard leg training right before or after a demanding sports session.',
  'A smaller waist and stronger lifts = success, even if the scale moves slowly.',
  'Treat 70 kg as a milestone, not the finish line.',
  'Warm up 5–10 min and do lighter sets before your first big lift.',
  'Fatigue piling up? Cut sets for a week, then build back.',
  'Hawker tip: ask for less oil/gravy, more veg, and add an extra egg or chicken for protein.'
];

export const GUIDE = [
  {
    title: 'Overall strategy', icon: 'target', body: [
      'Body recomposition: gradually reduce body fat while maintaining or building muscle. Avoid an aggressive deficit — training performance and recovery matter.',
      'Track waist, strength and progress photos as well as scale weight.'
    ],
    table: [['Reach 70 kg', '≈ 4–7 months'], ['Noticeable physique change', '≈ 3–6 months'], ['Potentially visible abs', '≈ 4–12+ months'], ['+20% skeletal muscle', '≈ 1.5–3+ years']]
  },
  {
    title: 'Nutrition targets', icon: 'food', body: [
      'Start with ~2,450 kcal/day for two weeks, then adjust using the average morning weight and training performance.',
      'Total calories and protein are the main priorities; macros don\'t need to be exact every day.'
    ],
    table: [['Calories', '~2,450 kcal'], ['Protein', '~150 g'], ['Fat', '65–75 g'], ['Carbs', '275–310 g'], ['Steps', '8,000–10,000'], ['Water', '2.5–3.5 L'], ['Sleep', '7–9 h']]
  },
  {
    title: 'How to adjust calories', icon: 'scale', list: [
      'Weigh in the morning after the bathroom, before eating.',
      'Record daily and compare 7-day averages.',
      'After 2–3 weeks, if the average isn\'t trending down with consistent adherence, cut 100–150 kcal/day.',
      'Aim for slow loss: ~0.1–0.3 kg/week while keeping strength.',
      'If weight drops fast, energy/performance suffers or recovery is poor, add calories back.'
    ]
  },
  {
    title: 'Training principles', icon: 'dumbbell', list: [
      'Warm up 5–10 minutes with lighter warm-up sets before demanding exercises.',
      'Rest ~1–3 minutes between working sets.',
      'Keep ~1–3 good reps in reserve on most sets.',
      'Controlled technique, comfortable range of motion.',
      'Hit the top of the rep range on all sets → add load or use a harder variation (double progression).',
      'Record loads, reps and any pain or unusual fatigue.',
      'Don\'t train through sharp or worsening pain.',
      'If fatigue builds, reduce working sets for a week, then resume. A fixed deload is optional.'
    ]
  },
  {
    title: 'Abs & definition', icon: 'flame', body: [
      'Visible abs need both developed abdominal muscles and low enough overall body fat. Ab exercises can\'t burn belly fat selectively.',
      'Rotate hanging knee raises, weighted crunches, side planks and reverse crunches across the week. Add weighted crunches and side planks to 1–2 sessions as recovery permits, and progress them like any lift.'
    ]
  },
  {
    title: 'Cardio, sports & recovery', icon: 'heart', list: [
      '8,000–10,000 steps per day.',
      'Keep 2–3 sports sessions if recovery and lifting stay good.',
      'Optional: 20–30 min easy cycling or walking 1–2× per week.',
      'At least one low-intensity or full rest day.',
      'Adjust volume if sport performance, sleep or lifting declines.'
    ]
  },
  {
    title: 'Recommended additions', icon: 'sparkle', list: [
      'Band face pulls (Full Body A): balance pressing, protect shoulders for overhead shots.',
      'Calf raises (Full Body B): ankle resilience and quicker court footwork.',
      'Thursday mobility flow: 15 minutes for hips, upper back and shoulders, plus a walk.',
      'Hawker-friendly food database: track nasi lemak, chicken rice, roti canai & more honestly rather than skipping logs.',
      'Deload signal: if the same lift stalls for 3 sessions or sleep/energy dips, drop one set per exercise for a week.',
      'Protein timing: 25–40 g per meal across 4–5 meals is an easy way to hit 150 g.'
    ]
  },
  {
    title: 'Final priorities', icon: 'star', list: [
      'Three progressive resistance sessions each week.',
      'Enough protein and a modest, adjustable calorie deficit.',
      'Keep sports enjoyable, but manage fatigue so lifting can progress.',
      'Measure waist, strength and average weight — not daily fluctuations.',
      '70 kg is a milestone, not the only measure of success.',
      'The 20% muscle goal is long-term; it may take several years.'
    ],
    footer: 'The objective is a stronger, leaner and more defined physique — not simply a lower body weight.'
  }
];
