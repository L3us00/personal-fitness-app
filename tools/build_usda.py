#!/usr/bin/env python3
"""Build public/data/usda.json from the USDA FoodData Central "SR Legacy" CSV release.

Source: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, SR Legacy (2018-04).
https://fdc.nal.usda.gov/download-datasets  (public domain / CC0)

Usage:  python3 tools/build_usda.py <path to FoodData_Central_sr_legacy_food_csv_2018-04 folder>
"""
import csv, json, os, sys
from collections import defaultdict

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'usda.json')

# key -> FDC nutrient id (all values per 100 g edible portion)
NUTRIENTS = [
    ('kcal', 1008), ('p', 1003), ('c', 1005), ('f', 1004), ('fib', 1079), ('sug', 2000), ('na', 1093),
    ('sat', 1258), ('chol', 1253), ('k', 1092), ('ca', 1087), ('fe', 1089), ('mg', 1090), ('zn', 1095),
    ('va', 1106), ('vc', 1162), ('vd', 1114), ('ve', 1109), ('vk', 1185), ('b6', 1175), ('b12', 1178), ('fol', 1190),
]
NID = {nid: i for i, (_, nid) in enumerate(NUTRIENTS)}
SKIP_CATS = {'3', '24', '26', '27'}   # baby foods, American Indian/Alaska Native, branded, QC materials
CAT_SHORT = {
    '1': 'Dairy & egg', '2': 'Spices & herbs', '4': 'Fats & oils', '5': 'Poultry', '6': 'Soups & sauces',
    '7': 'Sausages & deli', '8': 'Cereals', '9': 'Fruit', '10': 'Pork', '11': 'Vegetables', '12': 'Nuts & seeds',
    '13': 'Beef', '14': 'Beverages', '15': 'Fish & seafood', '16': 'Legumes & tofu', '17': 'Lamb & game',
    '18': 'Baked goods', '19': 'Sweets', '20': 'Grains & pasta', '21': 'Fast food', '22': 'Meals & sides',
    '23': 'Snacks', '25': 'Restaurant', '28': 'Alcohol',
}

def rows(name):
    with open(os.path.join(SRC, name), newline='', encoding='utf-8') as fh:
        yield from csv.DictReader(fh)

foods = {}
for r in rows('food.csv'):
    if r['food_category_id'] in SKIP_CATS: continue
    foods[r['fdc_id']] = {'name': r['description'], 'cat': r['food_category_id'], 'n': [None] * len(NUTRIENTS)}

for r in rows('food_nutrient.csv'):
    f = foods.get(r['fdc_id'])
    i = NID.get(int(r['nutrient_id']))
    if f is None or i is None or r['amount'] == '': continue
    f['n'][i] = float(r['amount'])

units = {r['id']: r['name'] for r in rows('measure_unit.csv')}
portions = defaultdict(list)
for r in rows('food_portion.csv'):
    if r['fdc_id'] not in foods: continue
    try: g = float(r['gram_weight']); amt = float(r['amount'] or 1)
    except ValueError: continue
    if g <= 0: continue
    unit = units.get(r['measure_unit_id'], '')
    unit = '' if unit in ('undetermined', '') else unit
    desc = ' '.join(x for x in [f'{amt:g}', unit, r['modifier'] or r['portion_description']] if x).strip()
    portions[r['fdc_id']].append((int(r['seq_num'] or 99), desc[:40], round(g, 1)))

def rnd(v):
    if v is None: return None
    if v == 0: return 0
    if abs(v) >= 100: return round(v)
    if abs(v) >= 10: return round(v, 1)
    return round(v, 2)

out = []
for fid, f in foods.items():
    n = f['n']
    if n[0] is None:
        if n[1] is None and n[2] is None and n[3] is None: continue
        n[0] = 4 * (n[1] or 0) + 4 * (n[2] or 0) + 9 * (n[3] or 0)
    ps = [[d, g] for _, d, g in sorted(portions.get(fid, []))[:4]]
    out.append([int(fid), f['name'], f['cat'], [rnd(v) for v in n], ps])

out.sort(key=lambda x: (len(x[1]), x[1]))
data = {
    'source': 'USDA FoodData Central — SR Legacy (April 2018). Values per 100 g edible portion.',
    'url': 'https://fdc.nal.usda.gov/',
    'keys': [k for k, _ in NUTRIENTS],
    'cats': CAT_SHORT,
    'foods': out,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as fh:
    json.dump(data, fh, separators=(',', ':'), ensure_ascii=False)
print(f'{len(out)} foods -> {os.path.abspath(OUT)} ({os.path.getsize(OUT) / 1e6:.2f} MB)')

# ---------------------------------------------------------------------------------------------
# Curated everyday foods: friendly name + the exact USDA entry it comes from.
# Ids that already existed in the app are kept so old logs / programme meals stay valid.
# (id, name, app category, fdc_id, servings[(label, grams)])
COMMON = [
    # Protein
    ('chicken_breast_raw', 'Chicken breast, raw', 'Protein', 171077, [('1 breast', 200), ('palm size', 150)]),
    ('chicken_breast', 'Chicken breast, cooked', 'Protein', 171477, [('palm size', 120), ('1 breast', 170)]),
    ('chicken_thigh_raw', 'Chicken thigh, skinless, raw', 'Protein', 173627, [('1 thigh', 120)]),
    ('chicken_thigh', 'Chicken thigh, skinless, cooked', 'Protein', 172388, [('1 thigh', 100)]),
    ('chicken_drumstick', 'Chicken drumstick, skinless, cooked', 'Protein', 172376, [('1 drumstick', 75)]),
    ('egg', 'Egg, whole', 'Protein', 171287, [('1 large', 50)]),
    ('egg_boiled', 'Egg, hard-boiled', 'Protein', 173424, [('1 large', 50)]),
    ('egg_fried', 'Egg, fried', 'Protein', 173423, [('1 large', 46)]),
    ('egg_white', 'Egg white', 'Protein', 172183, [('1 white', 33)]),
    ('beef_lean_raw', 'Lean beef mince 90%, raw', 'Protein', 174030, [('1 portion', 150)]),
    ('beef_lean', 'Lean beef mince 90%, cooked', 'Protein', 171793, [('1 portion', 120)]),
    ('beef_steak', 'Beef sirloin steak, lean, cooked', 'Protein', 168634, [('1 steak', 180)]),
    ('beef_eye_round_raw', 'Beef eye of round (lean), raw', 'Protein', 171819, [('1 portion', 150)]),
    ('lamb_leg', 'Lamb leg, lean, roasted', 'Protein', 172487, [('1 portion', 120)]),
    ('pork_tenderloin_raw', 'Pork tenderloin, raw', 'Protein', 168249, [('1 portion', 150)]),
    ('pork_tenderloin', 'Pork tenderloin, cooked', 'Protein', 168250, [('1 portion', 120)]),
    ('turkey_breast', 'Turkey breast, roasted', 'Protein', 171496, [('1 portion', 100)]),
    ('salmon_raw', 'Salmon, raw', 'Protein', 175167, [('1 fillet', 170)]),
    ('salmon', 'Salmon, cooked', 'Protein', 175168, [('1 fillet', 150)]),
    ('tuna_can', 'Tuna, canned in water (drained)', 'Protein', 171986, [('1 can', 120)]),
    ('tuna_fresh', 'Tuna steak (yellowfin), cooked', 'Protein', 172006, [('1 steak', 150)]),
    ('salmon_can', 'Salmon, canned pink (drained)', 'Protein', 175175, [('1 small can', 100)]),
    ('white_fish_raw', 'Tilapia / white fish, raw', 'Protein', 175176, [('1 fillet', 120)]),
    ('white_fish', 'Tilapia / white fish, cooked', 'Protein', 175177, [('1 fillet', 150)]),
    ('cod', 'Cod, cooked', 'Protein', 171956, [('1 fillet', 150)]),
    ('mackerel', 'Mackerel (Spanish / tenggiri), raw', 'Protein', 173673, [('1 steak', 150)]),
    ('catfish', 'Catfish (keli), cooked', 'Protein', 175166, [('1 fillet', 140)]),
    ('prawns_raw', 'Prawns / shrimp, raw', 'Protein', 175179, [('10 medium', 90)]),
    ('prawns', 'Prawns / shrimp, cooked', 'Protein', 175180, [('10 medium', 80)]),
    ('squid', 'Squid (sotong), raw', 'Protein', 174223, [('1 portion', 100)]),
    ('anchovies', 'Anchovies (ikan bilis), raw', 'Protein', 174182, [('1 tbsp', 10)]),
    ('sardines', 'Sardines in tomato sauce', 'Protein', 175140, [('1 small can', 155)]),
    ('tofu', 'Tofu, firm', 'Protein', 172475, [('1/2 block', 150)]),
    ('tempeh', 'Tempeh', 'Protein', 174272, [('1 slab', 100)]),
    ('whey', 'Whey protein powder', 'Protein', 173180, [('1 scoop', 30)]),
    ('whey_isolate', 'Whey protein isolate', 'Protein', 173177, [('1 scoop', 30)]),
    ('ham', 'Ham, sliced (lean deli)', 'Protein', 173863, [('1 slice', 13)]),
    # Legumes
    ('chickpeas', 'Chickpeas, cooked', 'Legumes', 173757, [('1 cup', 164), ('1/2 cup', 82)]),
    ('lentils', 'Lentils, cooked', 'Legumes', 172421, [('1 cup', 198), ('1/2 cup', 99)]),
    ('black_beans', 'Black beans, cooked', 'Legumes', 173735, [('1/2 cup', 86)]),
    ('kidney_beans', 'Kidney beans, cooked', 'Legumes', 175194, [('1/2 cup', 89)]),
    ('edamame', 'Edamame, cooked', 'Legumes', 168411, [('1 cup', 155)]),
    ('hummus', 'Hummus', 'Legumes', 174289, [('2 tbsp', 30)]),
    # Dairy
    ('greek_yog_2', 'Greek yoghurt, plain low-fat', 'Dairy', 170903, [('1 tub', 170), ('1 cup', 200)]),
    ('greek_yog_0', 'Greek yoghurt, plain non-fat', 'Dairy', 171312, [('1 tub', 170)]),
    ('yoghurt', 'Yoghurt, plain low-fat', 'Dairy', 170886, [('1 tub', 170)]),
    ('milk_skim', 'Milk, skim', 'Dairy', 171269, [('1 glass (250 ml)', 250)]),
    ('milk_lowfat', 'Milk, low-fat 1%', 'Dairy', 170872, [('1 glass (250 ml)', 250)]),
    ('milk_full', 'Milk, full cream', 'Dairy', 171265, [('1 glass (250 ml)', 250)]),
    ('soy_milk', 'Soy milk, plain', 'Dairy', 175218, [('1 glass (250 ml)', 250)]),
    ('cottage', 'Cottage cheese, low-fat', 'Dairy', 172182, [('1/2 cup', 113)]),
    ('cheddar', 'Cheddar cheese', 'Dairy', 170899, [('1 slice', 20)]),
    ('mozzarella', 'Mozzarella, part-skim', 'Dairy', 170847, [('1 oz', 28)]),
    # Carbs
    ('rice_white', 'White rice, cooked', 'Carbs', 168878, [('1 rice bowl', 200), ('1 cup', 158)]),
    ('rice_white_raw', 'White rice, uncooked', 'Carbs', 168877, [('1/4 cup', 46)]),
    ('rice_brown', 'Brown rice, cooked', 'Carbs', 169704, [('1 rice bowl', 200), ('1 cup', 202)]),
    ('rice_brown_raw', 'Brown rice, uncooked', 'Carbs', 169703, [('1/4 cup', 46)]),
    ('oats', 'Rolled oats, dry', 'Carbs', 173904, [('40 g', 40), ('1/2 cup', 40)]),
    ('oats_cooked', 'Oatmeal, cooked with water', 'Carbs', 173905, [('1 bowl', 234)]),
    ('bread_wholemeal', 'Wholemeal bread', 'Carbs', 172688, [('1 slice', 32)]),
    ('bread_white', 'White bread', 'Carbs', 174924, [('1 slice', 29)]),
    ('bread_multigrain', 'Multigrain bread', 'Carbs', 168013, [('1 slice', 32)]),
    ('pita', 'Wholemeal pita', 'Carbs', 174916, [('1 pita', 64)]),
    ('wrap', 'Wholemeal wrap / tortilla', 'Carbs', 174081, [('1 wrap', 41)]),
    ('potato', 'Potato, boiled', 'Carbs', 170438, [('1 medium', 170)]),
    ('sweet_potato', 'Sweet potato, baked', 'Carbs', 168483, [('1 medium', 150)]),
    ('pasta', 'Pasta, cooked', 'Carbs', 169737, [('1 cup', 140)]),
    ('egg_noodles', 'Egg noodles, cooked', 'Carbs', 169732, [('1 bowl', 200)]),
    ('bee_hoon', 'Rice noodles / bee hoon, cooked', 'Carbs', 168914, [('1 bowl', 200)]),
    ('soba', 'Soba noodles, cooked', 'Carbs', 168907, [('1 cup', 114)]),
    ('quinoa', 'Quinoa, cooked', 'Carbs', 168917, [('1 cup', 185)]),
    ('corn', 'Sweet corn, cooked', 'Carbs', 169999, [('1 ear', 90), ('1/2 cup', 82)]),
    ('cassava', 'Cassava (ubi kayu), raw', 'Carbs', 169985, [('1 cup', 206)]),
    ('taro', 'Taro (yam), raw', 'Carbs', 169308, [('1 cup', 104)]),
    ('granola', 'Granola', 'Carbs', 171646, [('1/2 cup', 60)]),
    ('rice_crackers', 'Rice crackers', 'Carbs', 173161, [('1 serving', 30)]),
    ('popcorn', 'Popcorn, air-popped', 'Carbs', 167959, [('1 cup', 8)]),
    # Fruit
    ('banana', 'Banana', 'Fruit', 173944, [('1 medium', 118)]),
    ('apple', 'Apple', 'Fruit', 171688, [('1 medium', 182)]),
    ('orange', 'Orange', 'Fruit', 169097, [('1 medium', 130)]),
    ('berries', 'Blueberries', 'Fruit', 171711, [('1 handful', 80), ('1 cup', 148)]),
    ('strawberries', 'Strawberries', 'Fruit', 167762, [('1 cup', 152)]),
    ('papaya', 'Papaya', 'Fruit', 169926, [('1 cup', 145)]),
    ('watermelon', 'Watermelon', 'Fruit', 167765, [('1 slice', 280)]),
    ('mango', 'Mango', 'Fruit', 169910, [('1 cup', 165)]),
    ('guava', 'Guava', 'Fruit', 173044, [('1 fruit', 200)]),
    ('pineapple', 'Pineapple', 'Fruit', 169124, [('1 cup', 165)]),
    ('grapes', 'Grapes', 'Fruit', 174683, [('1 cup', 151)]),
    ('kiwi', 'Kiwi', 'Fruit', 168153, [('1 fruit', 75)]),
    ('pear', 'Pear', 'Fruit', 169118, [('1 medium', 178)]),
    ('durian', 'Durian', 'Fruit', 168192, [('1 seed (flesh)', 30)]),
    ('jackfruit', 'Jackfruit (nangka)', 'Fruit', 174687, [('5 pods', 100)]),
    ('lychee', 'Lychee', 'Fruit', 169086, [('10 fruits', 100)]),
    ('longan', 'Longan', 'Fruit', 169089, [('10 fruits', 32)]),
    ('dates', 'Dates (medjool)', 'Fruit', 168191, [('1 date', 24)]),
    ('raisins', 'Raisins', 'Fruit', 168164, [('1 tbsp', 10)]),
    ('orange_juice', 'Orange juice, fresh', 'Fruit', 169098, [('1 glass', 250)]),
    # Vegetables
    ('broccoli_raw', 'Broccoli, raw', 'Veg', 170379, [('1 cup', 91)]),
    ('broccoli', 'Broccoli, cooked', 'Veg', 169967, [('1 cup', 156)]),
    ('kailan', 'Kailan / Chinese broccoli, cooked', 'Veg', 169392, [('1 cup', 88), ('1 plate', 150)]),
    ('bok_choy', 'Bok choy / pak choy, cooked', 'Veg', 170391, [('1 cup', 170)]),
    ('bok_choy_raw', 'Bok choy / pak choy, raw', 'Veg', 170390, [('1 cup', 70)]),
    ('spinach_raw', 'Spinach, raw', 'Veg', 168462, [('1 cup', 30), ('1 big handful', 60)]),
    ('spinach', 'Spinach, cooked', 'Veg', 168463, [('1 cup', 180)]),
    ('mixed_veg', 'Mixed vegetables, cooked', 'Veg', 170472, [('1 cup', 180)]),
    ('salad', 'Lettuce, romaine', 'Veg', 169247, [('1 bowl', 80)]),
    ('lettuce_iceberg', 'Lettuce, iceberg', 'Veg', 169248, [('1 cup', 72)]),
    ('kale', 'Kale, raw', 'Veg', 168421, [('1 cup', 21)]),
    ('cabbage', 'Cabbage, raw', 'Veg', 169975, [('1 cup', 89)]),
    ('napa_cabbage', 'Napa / Chinese cabbage, raw', 'Veg', 169979, [('1 cup', 76)]),
    ('cauliflower', 'Cauliflower, cooked', 'Veg', 170397, [('1 cup', 124)]),
    ('tomato', 'Tomato', 'Veg', 170457, [('1 medium', 120)]),
    ('cucumber', 'Cucumber', 'Veg', 168409, [('1/2 cucumber', 150)]),
    ('carrot', 'Carrot, raw', 'Veg', 170393, [('1 medium', 60)]),
    ('carrot_cooked', 'Carrot, cooked', 'Veg', 170394, [('1/2 cup', 78)]),
    ('long_beans', 'Long beans, cooked', 'Veg', 169223, [('1 cup', 104)]),
    ('green_beans', 'Green beans, raw', 'Veg', 169961, [('1 cup', 100)]),
    ('okra', "Okra (lady's finger), raw", 'Veg', 169260, [('1 cup', 100)]),
    ('eggplant', 'Eggplant (brinjal), cooked', 'Veg', 169229, [('1 cup', 99)]),
    ('bitter_gourd', 'Bitter gourd, cooked', 'Veg', 168394, [('1 cup', 124)]),
    ('bean_sprouts', 'Bean sprouts (taugeh)', 'Veg', 169957, [('1 cup', 104)]),
    ('mushrooms', 'Mushrooms, white button', 'Veg', 169251, [('1 cup', 70)]),
    ('shiitake', 'Shiitake mushrooms, cooked', 'Veg', 168437, [('1/2 cup', 73)]),
    ('enoki', 'Enoki mushrooms', 'Veg', 169382, [('1 pack', 100)]),
    ('capsicum_red', 'Red capsicum / bell pepper', 'Veg', 170108, [('1 medium', 120)]),
    ('capsicum_green', 'Green capsicum / bell pepper', 'Veg', 170427, [('1 medium', 120)]),
    ('onion', 'Onion', 'Veg', 170000, [('1 medium', 110)]),
    ('spring_onion', 'Spring onion', 'Veg', 170005, [('1 tbsp', 6)]),
    ('garlic', 'Garlic', 'Veg', 169230, [('1 clove', 3)]),
    ('ginger', 'Ginger', 'Veg', 169231, [('1 tsp', 2)]),
    ('chilli', 'Chilli, red', 'Veg', 170106, [('1 chilli', 15)]),
    ('peas', 'Green peas, cooked', 'Veg', 170017, [('1/2 cup', 80)]),
    ('asparagus', 'Asparagus', 'Veg', 168389, [('5 spears', 80)]),
    ('zucchini', 'Zucchini', 'Veg', 169291, [('1 cup', 124)]),
    ('pumpkin', 'Pumpkin, raw', 'Veg', 168448, [('1 cup', 116)]),
    ('beetroot', 'Beetroot', 'Veg', 169145, [('1 medium', 82)]),
    ('celery', 'Celery', 'Veg', 169988, [('1 stalk', 40)]),
    ('lotus_root', 'Lotus root, cooked', 'Veg', 168430, [('1/2 cup', 60)]),
    ('bamboo_shoots', 'Bamboo shoots, cooked', 'Veg', 169211, [('1/2 cup', 60)]),
    ('seaweed', 'Seaweed (nori / laver)', 'Veg', 168458, [('1 sheet', 2.6)]),
    ('avocado', 'Avocado', 'Fats', 171705, [('1/2 avocado', 100)]),
    # Fats, nuts & seeds
    ('olive_oil', 'Olive oil', 'Fats', 171413, [('1 tsp', 4.5), ('1 tbsp', 13.5)]),
    ('cooking_oil', 'Cooking oil (palm / vegetable)', 'Fats', 171015, [('1 tsp', 4.5), ('1 tbsp', 13.6)]),
    ('canola_oil', 'Canola oil', 'Fats', 172336, [('1 tbsp', 14)]),
    ('coconut_oil', 'Coconut oil', 'Fats', 171412, [('1 tbsp', 13.6)]),
    ('butter', 'Butter', 'Fats', 173410, [('1 tsp', 5)]),
    ('coconut_milk', 'Coconut milk (santan)', 'Fats', 170172, [('1/4 cup', 60)]),
    ('almonds', 'Almonds', 'Fats', 170567, [('small handful', 15), ('1/4 cup', 35)]),
    ('peanuts', 'Peanuts, roasted', 'Fats', 173806, [('small handful', 15)]),
    ('cashews', 'Cashews, roasted', 'Fats', 170571, [('small handful', 15)]),
    ('walnuts', 'Walnuts', 'Fats', 170187, [('small handful', 15)]),
    ('mixed_nuts', 'Mixed nuts, unsalted', 'Fats', 170585, [('small handful', 25)]),
    ('peanut_butter', 'Peanut butter', 'Fats', 174294, [('1 tbsp', 16)]),
    ('chia', 'Chia seeds', 'Fats', 170554, [('1 tbsp', 12)]),
    ('flaxseed', 'Flaxseed', 'Fats', 169414, [('1 tbsp', 10)]),
    ('pumpkin_seeds', 'Pumpkin seeds', 'Fats', 170556, [('1 tbsp', 9)]),
    ('sunflower_seeds', 'Sunflower seeds', 'Fats', 170563, [('1 tbsp', 9)]),
    ('dark_choc', 'Dark chocolate 70–85%', 'Fats', 170273, [('2 squares', 20)]),
    # Sauces, sweeteners & drinks
    ('soy_sauce', 'Soy sauce', 'Other', 174277, [('1 tbsp', 16), ('1 tsp', 5)]),
    ('oyster_sauce', 'Oyster sauce', 'Other', 174529, [('1 tbsp', 18)]),
    ('ketchup', 'Ketchup', 'Other', 168556, [('1 tbsp', 17)]),
    ('mayonnaise', 'Mayonnaise', 'Other', 171009, [('1 tbsp', 14)]),
    ('honey', 'Honey', 'Other', 169640, [('1 tsp', 7), ('1 tbsp', 21)]),
    ('sugar', 'Sugar', 'Other', 169655, [('1 tsp', 4)]),
    ('jam', 'Jam', 'Other', 169641, [('1 tbsp', 20)]),
    ('black_coffee', 'Black coffee', 'Drinks', 171890, [('1 cup', 250)]),
    ('tea', 'Tea, black (no sugar)', 'Drinks', 173227, [('1 cup', 250)]),
    ('choc_milk', 'Chocolate milk, low-fat', 'Drinks', 170880, [('1 glass', 250)]),
    ('ice_cream', 'Ice cream, vanilla', 'Other', 167575, [('1 scoop', 66)]),
]

by_id = {f[0]: f for f in out}
keys = [k for k, _ in NUTRIENTS]
common = []
seen = set()
for cid, name, cat, fdc, servings in COMMON:
    assert cid not in seen, cid
    seen.add(cid)
    f = by_id.get(fdc)
    if f is None:
        sys.exit(f'missing fdc {fdc} for {cid}')
    common.append({'id': cid, 'name': name, 'cat': cat, 'fdc': fdc, 'usda': f[1],
                   **{k: v for k, v in zip(keys, f[3]) if v is not None}, 'servings': [list(s) for s in servings]})

js = ('// GENERATED by tools/build_usda.py — do not edit by hand.\n'
      '// Everyday foods with nutrient values from USDA FoodData Central (SR Legacy), per 100 g edible portion.\n'
      '// Each food keeps its `fdc` id: https://fdc.nal.usda.gov/food-details/<fdc>/nutrients\n'
      'export const COMMON = ' + json.dumps(common, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{') + ';\n')
JS_OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'js', 'data-common.js')
with open(JS_OUT, 'w', encoding='utf-8') as fh:
    fh.write(js)
print(f'{len(common)} curated foods -> {os.path.abspath(JS_OUT)} ({os.path.getsize(JS_OUT) / 1e3:.0f} kB)')

import gzip
with open(OUT, 'rb') as fh, gzip.open(OUT + '.gz', 'wb', compresslevel=9) as gz:
    gz.write(fh.read())
print(f'gzip copy -> {os.path.getsize(OUT + ".gz") / 1e3:.0f} kB')
