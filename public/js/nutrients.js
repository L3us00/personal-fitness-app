// Nutrient definitions + daily needs.
// Daily needs: NIH Office of Dietary Supplements — Dietary Reference Intakes (RDA / AI) by age and sex (m / w below = 19–50).
//   https://ods.od.nih.gov/HealthInformation/nutrientrecommendations.aspx
// Limits: sodium < 2300 mg (NASEM CDRR), saturated fat < 10 % of calories (Dietary Guidelines for Americans 2020–2025).

export const MACRO_KEYS = ['kcal', 'p', 'c', 'f', 'fib', 'sug', 'na'];

// kind: 'need' = aim to reach, 'limit' = stay under, 'info' = shown without a target
export const DETAIL = [
  { k: 'fib', label: 'Fibre', unit: 'g', kind: 'need' },
  { k: 'sug', label: 'Sugars', unit: 'g', kind: 'limit' },
  { k: 'sat', label: 'Saturated fat', unit: 'g', kind: 'limit' },
  { k: 'chol', label: 'Cholesterol', unit: 'mg', kind: 'info' },
  { k: 'na', label: 'Sodium', unit: 'mg', kind: 'limit' }
];

export const MICROS = [
  { k: 'vc', label: 'Vitamin C', unit: 'mg', m: 90, w: 75, why: 'Immunity, collagen for tendons & joints, iron absorption.', top: 'guava, capsicum, kiwi, broccoli, papaya, orange' },
  { k: 'va', label: 'Vitamin A', unit: 'µg', m: 900, w: 700, why: 'Vision, skin and immune health.', top: 'sweet potato, carrot, spinach, pumpkin, kale' },
  { k: 'vk', label: 'Vitamin K', unit: 'µg', m: 120, w: 90, why: 'Blood clotting and bone health.', top: 'kale, spinach, kailan, broccoli, bok choy' },
  { k: 'fol', label: 'Folate', unit: 'µg', m: 400, w: 400, why: 'Making new cells and red blood cells.', top: 'lentils, chickpeas, spinach, asparagus, edamame' },
  { k: 'vd', label: 'Vitamin D', unit: 'µg', m: 15, w: 15, why: 'Bones, muscle function. Sunlight is the main source.', top: 'salmon, sardines, mackerel, egg yolk, fortified milk' },
  { k: 've', label: 'Vitamin E', unit: 'mg', m: 15, w: 15, why: 'Antioxidant that protects cells.', top: 'almonds, sunflower seeds, peanut butter, avocado' },
  { k: 'b6', label: 'Vitamin B6', unit: 'mg', m: 1.3, w: 1.3, why: 'Protein metabolism and energy.', top: 'chicken, salmon, tuna, potato, banana, chickpeas' },
  { k: 'b12', label: 'Vitamin B12', unit: 'µg', m: 2.4, w: 2.4, why: 'Nerves and red blood cells. Only in animal foods.', top: 'salmon, tuna, beef, eggs, milk, Greek yoghurt' },
  { k: 'k', label: 'Potassium', unit: 'mg', m: 3400, w: 2600, why: 'Muscle contraction, fluid balance, offsets sodium.', top: 'potato, banana, spinach, beans, salmon, yoghurt' },
  { k: 'ca', label: 'Calcium', unit: 'mg', m: 1000, w: 1000, why: 'Bones, muscle contraction.', top: 'milk, yoghurt, cheese, firm tofu, sardines with bone' },
  { k: 'mg', label: 'Magnesium', unit: 'mg', m: 420, w: 320, why: 'Muscle and nerve function, sleep, energy.', top: 'pumpkin seeds, almonds, spinach, black beans, oats' },
  { k: 'fe', label: 'Iron', unit: 'mg', m: 8, w: 18, why: 'Carries oxygen to working muscles.', top: 'beef, lentils, spinach, tofu, chickpeas, pumpkin seeds' },
  { k: 'zn', label: 'Zinc', unit: 'mg', m: 11, w: 8, why: 'Immunity, testosterone and recovery.', top: 'beef, pumpkin seeds, chickpeas, cashews, yoghurt' }
];

export const ALL_KEYS = [...MACRO_KEYS, 'sat', 'chol', ...MICROS.map(m => m.k)];
export const LABEL = Object.fromEntries([
  ['kcal', 'Calories'], ['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat'],
  ...DETAIL.map(d => [d.k, d.label]), ...MICROS.map(m => [m.k, m.label])
]);
export const UNIT = Object.fromEntries([
  ['kcal', 'kcal'], ['p', 'g'], ['c', 'g'], ['f', 'g'],
  ...DETAIL.map(d => [d.k, d.unit]), ...MICROS.map(m => [m.k, m.unit])
]);

// NIH ODS / National Academies DRI tables by life stage: 14–18, 19–30, 31–50, 51–70, 71+  [men, women]
const DRI = {
  vc: [[75, 65], [90, 75], [90, 75], [90, 75], [90, 75]],
  va: [[900, 700], [900, 700], [900, 700], [900, 700], [900, 700]],
  vk: [[75, 75], [120, 90], [120, 90], [120, 90], [120, 90]],
  fol: [[400, 400], [400, 400], [400, 400], [400, 400], [400, 400]],
  vd: [[15, 15], [15, 15], [15, 15], [15, 15], [20, 20]],
  ve: [[15, 15], [15, 15], [15, 15], [15, 15], [15, 15]],
  b6: [[1.3, 1.2], [1.3, 1.3], [1.3, 1.3], [1.7, 1.5], [1.7, 1.5]],
  b12: [[2.4, 2.4], [2.4, 2.4], [2.4, 2.4], [2.4, 2.4], [2.4, 2.4]],
  k: [[3000, 2300], [3400, 2600], [3400, 2600], [3400, 2600], [3400, 2600]],
  ca: [[1300, 1300], [1000, 1000], [1000, 1000], [1000, 1200], [1200, 1200]],
  mg: [[410, 360], [400, 310], [420, 320], [420, 320], [420, 320]],
  fe: [[11, 15], [8, 18], [8, 18], [8, 8], [8, 8]],
  zn: [[11, 9], [11, 8], [11, 8], [11, 8], [11, 8]]
};
export const lifeStage = age => { const a = Number(age) || 30; return a < 19 ? 0 : a < 31 ? 1 : a < 51 ? 2 : a < 71 ? 3 : 4; };
export const stageLabel = age => ['14–18', '19–30', '31–50', '51–70', '71+'][lifeStage(age)];

/** Daily target for any nutrient key, given profile (sex, age) + targets. */
export function dailyNeed(k, profile = {}, T = {}) {
  const female = profile.sex === 'female';
  if (DRI[k]) return DRI[k][lifeStage(profile.age)][female ? 1 : 0];
  return ({
    kcal: T.kcal, p: T.protein, c: T.carbs, f: T.fat, fib: T.fibre, sug: T.sugar, na: T.sodium || 2300,
    sat: Math.round((T.kcal || 2000) * 0.1 / 9), chol: 300
  })[k];
}

/** Rounding used when scaling nutrient values. */
export function roundNutrient(k, v) {
  if (k === 'kcal') return Math.round(v);
  if (Math.abs(v) >= 100) return Math.round(v);
  if (Math.abs(v) >= 10) return Math.round(v * 10) / 10;
  return Math.round(v * 100) / 100;
}
