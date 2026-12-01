// Food database.
//  • COMMON (data-common.js): everyday ingredients with full nutrient data from USDA FoodData Central.
//  • RAW below: local dishes & drinks that USDA doesn't cover — per-plate estimates (HPB Singapore /
//    MyFCD Malaysia style averages), macros + fibre/sugar/sodium only.
// Row: [id, name, category, kcal, protein, carbs, fat, fibre, sugar, sodium(mg), servings[[label, grams]], basis]
// basis 'g'  = nutrient values are per 100 g
// basis 's'  = nutrient values are per FIRST serving (converted to per-100 g on load)

const RAW = [
  // ---------------- Protein
  ['protein_bar', 'Protein bar', 'Protein', 200, 20, 22, 7, 5, 5, 150, [['1 bar', 60]], 's'],

  // ---------------- Dairy

  // ---------------- Carbs

  // ---------------- Fruit

  // ---------------- Vegetables
  ['greens_stirfry', 'Stir-fried greens (kailan / choy sum)', 'Veg', 60, 2, 4, 4, 2, 1, 300, [['1 plate', 150]], 'g'],

  // ---------------- Fats

  // ---------------- Hawker & local (per serving)
  ['nasi_lemak', 'Nasi lemak (egg, ikan bilis, sambal, peanuts)', 'Hawker', 500, 13, 60, 23, 4, 6, 750, [['1 plate', 250]], 's'],
  ['nasi_lemak_ayam', 'Nasi lemak with fried chicken', 'Hawker', 800, 35, 70, 42, 4, 6, 1300, [['1 plate', 380]], 's'],
  ['chicken_rice', 'Chicken rice (roasted)', 'Hawker', 600, 28, 75, 20, 2, 2, 1300, [['1 plate', 380]], 's'],
  ['chicken_rice_steam', 'Chicken rice (steamed, less rice)', 'Hawker', 480, 30, 55, 15, 2, 2, 1100, [['1 plate', 320]], 's'],
  ['economy_rice', 'Economy rice (1 meat, 2 veg)', 'Hawker', 700, 28, 85, 26, 5, 5, 1400, [['1 plate', 450]], 's'],
  ['char_kway_teow', 'Char kway teow', 'Hawker', 744, 23, 76, 38, 3, 4, 1460, [['1 plate', 380]], 's'],
  ['mee_goreng', 'Mee goreng mamak', 'Hawker', 660, 19, 81, 28, 4, 6, 1600, [['1 plate', 350]], 's'],
  ['nasi_goreng', 'Nasi goreng', 'Hawker', 640, 18, 80, 26, 3, 3, 1300, [['1 plate', 350]], 's'],
  ['wantan_mee', 'Wantan mee (dry)', 'Hawker', 410, 15, 59, 13, 2, 4, 1500, [['1 plate', 300]], 's'],
  ['curry_laksa', 'Curry laksa', 'Hawker', 590, 23, 54, 32, 4, 5, 1900, [['1 bowl', 550]], 's'],
  ['fish_soup_beehoon', 'Fish soup bee hoon (clear)', 'Hawker', 350, 26, 40, 9, 2, 2, 1800, [['1 bowl', 600]], 's'],
  ['yong_tau_foo', 'Yong tau foo soup (6 pcs)', 'Hawker', 350, 22, 30, 15, 3, 3, 1500, [['1 bowl', 500]], 's'],
  ['bak_kut_teh', 'Bak kut teh (no rice)', 'Hawker', 450, 33, 8, 32, 1, 2, 1600, [['1 bowl', 500]], 's'],
  ['satay', 'Chicken satay with peanut sauce (10 sticks)', 'Hawker', 480, 36, 20, 28, 2, 12, 900, [['10 sticks', 200]], 's'],
  ['roti_canai', 'Roti canai, plain', 'Hawker', 300, 6, 37, 14, 1.5, 2, 400, [['1 piece', 95]], 's'],
  ['thosai', 'Thosai, plain', 'Hawker', 180, 4, 30, 5, 1.5, 1, 300, [['1 piece', 100]], 's'],
  ['chapati', 'Chapati', 'Hawker', 200, 5, 30, 6, 3, 1, 260, [['1 piece', 60]], 's'],
  ['dhal', 'Dhal curry', 'Hawker', 160, 8, 20, 5, 6, 2, 450, [['1 serving', 150]], 's'],
  ['fried_chicken', 'Fried chicken', 'Hawker', 330, 24, 10, 21, 0.5, 0, 600, [['1 piece', 130]], 's'],
  ['curry_puff', 'Curry puff', 'Hawker', 250, 4, 25, 15, 1, 3, 250, [['1 piece', 70]], 's'],
  ['kaya_toast', 'Kaya butter toast', 'Hawker', 310, 6, 40, 13, 1.5, 15, 330, [['1 set (2 slices)', 80]], 's'],
  ['sambal', 'Sambal', 'Hawker', 40, 0.5, 2, 3.5, 0.5, 1.5, 200, [['1 tbsp', 15]], 's'],

  // ---------------- Drinks
  ['teh_tarik', 'Teh tarik', 'Drinks', 150, 3, 25, 4, 0, 24, 60, [['1 cup', 250]], 's'],
  ['kopi', 'Kopi (with condensed milk)', 'Drinks', 110, 2, 18, 3.5, 0, 18, 40, [['1 cup', 250]], 's'],
  ['kopi_o_kosong', 'Kopi-O kosong / black coffee', 'Drinks', 5, 0.3, 0.6, 0, 0, 0, 5, [['1 cup', 250]], 's'],
  ['milo', 'Milo with milk', 'Drinks', 200, 7, 30, 6, 1, 25, 120, [['1 cup', 250]], 's'],
  ['bubble_tea', 'Bubble milk tea with pearls', 'Drinks', 350, 2, 70, 7, 0, 50, 60, [['1 cup (500 ml)', 500]], 's'],
  ['coke', 'Soft drink (regular)', 'Drinks', 139, 0, 35, 0, 0, 35, 15, [['1 can', 330]], 's'],
  ['beer', 'Beer', 'Drinks', 145, 1.2, 12, 0, 0, 0, 14, [['1 can', 330]], 's'],
  ['isotonic', 'Isotonic sports drink', 'Drinks', 26, 0, 6.4, 0, 0, 6, 45, [['1 bottle', 500]], 'g'],

  // ---------------- Fast food & snacks
  ['pizza', 'Pizza slice', 'Other', 285, 12, 36, 10, 2.5, 4, 640, [['1 slice', 107]], 's'],
  ['cheeseburger', 'Cheeseburger', 'Other', 300, 15, 33, 13, 2, 7, 680, [['1 burger', 115]], 's'],
  ['fries', 'French fries (medium)', 'Other', 340, 4, 44, 16, 4, 0, 230, [['1 medium', 110]], 's'],
  ['instant_noodles', 'Instant noodles with seasoning', 'Other', 380, 8, 52, 15, 2, 2, 1600, [['1 pack', 400]], 's'],
  ['biscuits', 'Plain biscuits (Marie / cream cracker)', 'Other', 440, 7.5, 72, 13, 2.5, 20, 400, [['3 pieces', 25]], 'g']
];

import { COMMON } from './data-common.js';

const LOCAL = RAW.map(r => {
  const [id, name, cat, kcal, p, c, f, fib, sug, na, servings, basis] = r;
  const k = basis === 's' ? 100 / servings[0][1] : 1;
  const round = v => Math.round(v * k * 100) / 100;
  return { id, name, cat, kcal: round(kcal), p: round(p), c: round(c), f: round(f), fib: round(fib), sug: round(sug), na: round(na), servings, builtin: true, src: 'est' };
});

export const FOODS = [...COMMON.map(f => ({ ...f, builtin: true, src: 'usda' })), ...LOCAL];

export const FOOD_CATS = ['Protein', 'Legumes', 'Dairy', 'Carbs', 'Fruit', 'Veg', 'Fats', 'Hawker', 'Drinks', 'Other'];
