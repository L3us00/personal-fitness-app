// Workout programme generator: equipment (gym / home / minimal) × focus (balanced / glutes / upper) → templates A, B, C.
// Home + balanced reproduces the original programme exactly (body_recomposition_programme.md).
//
// Evidence used for the sex-based defaults (the user can always change the focus):
//  - Men and women gain muscle at the same relative rate on the same programme; women gain relatively more
//    upper-body strength (Roberts, Nuckols & Krieger 2020, J Strength Cond Res, meta-analysis of 10–23 studies).
//  - Women carry proportionally less upper-body muscle (sex gap 40 % upper vs 33 % lower body; Janssen et al. 2000).
//  - Preferences differ: women more often prefer lower-body work and train for shape/"toning", men prefer upper-body
//    and high-intensity work and train for size/strength (Nuzzo 2023, J Strength Cond Res narrative review).
//  - What people actually do (StrengthLog, 500k+ app users, 2023): women do 43 % more glute and 28 % more thigh sets
//    than men; back volume is about EQUAL between sexes (women slightly more lower back); men do far more biceps
//    (+64 %), chest (+50 %) and triceps (+46 %). Competitive physique athletes show the same split (da Silveira 2025).
//  - Heavy squats/deadlifts/presses raised spine and hip bone density in postmenopausal women (LIFTMOR, Watson 2018).
//  - Women are generally less fatigable at the same relative intensity → recover faster between sets (Hunter 2024).
//  - ≥ 10 hard sets per muscle per week maximises growth (Schoenfeld et al. 2017); ~⅓ of that maintains muscle.
import { DEFAULT_TEMPLATES } from './data-plan.js';

/** Bump when a focus's workouts change; users on that focus get an "update available" card. */
export const PROG_VERSION = 2;            // v2: "Glutes, legs & back" — more back work
export const PROG_CHANGES = { 2: { focus: 'glutes', text: 'More back work (12+ sets a week: rows, pulldowns, face pulls), based on real training data from women lifters.' } };
export const EQUIPMENT = [
  { id: 'gym', label: 'Gym', sub: 'Barbells, machines, cables and dumbbells', icon: 'dumbbell' },
  { id: 'home', label: 'Home dumbbells', sub: 'Adjustable dumbbells, bench, bands, pull-up bar', icon: 'home' },
  { id: 'minimal', label: 'Bodyweight & bands', sub: 'No weights — resistance bands and a door/pull-up bar anchor', icon: 'walk' }
];
export const FOCUS = [
  { id: 'balanced', label: 'Balanced', sub: 'Whole body evenly — the original programme' },
  { id: 'glutes', label: 'Glutes, legs & back', sub: 'Most hip-thrust, hinge and glute work, plus 12+ back sets a week; chest & arms lighter' },
  { id: 'upper', label: 'Upper body', sub: 'Chest, shoulders, back and arms ("V-taper"); legs kept strong' }
];
/** Most common choice by sex (Nuzzo 2023). Only a starting suggestion. */
export const focusDefault = sex => (sex === 'female' ? 'glutes' : 'upper');
/** Rest-timer defaults: women recover faster between sets at the same relative load (Hunter 2024). */
export const restDefault = sex => (sex === 'female' ? { restCompound: 90, rest: 60 } : { restCompound: 120, rest: 90 });

// movement slot → exercise for each equipment setting (null = skip the slot)
const P = {
  hpress: { gym: 'bb_bench', home: 'db_bench', minimal: 'pushup' },
  press2: { gym: 'machine_chest_press', home: 'db_floor_press', minimal: 'diamond_pushup' },
  incline: { gym: 'incline_db_press', home: 'incline_db_press', minimal: 'pushup_feet_elevated' },
  fly: { gym: 'cable_fly', home: 'db_fly', minimal: null },
  vpress: { gym: 'machine_shoulder_press', home: 'db_shoulder_press', minimal: 'pike_pushup' },
  lateral: { gym: 'lateral_raise', home: 'lateral_raise', minimal: 'band_lateral_raise' },
  lateral2: { gym: 'cable_lateral_raise', home: 'lateral_raise', minimal: 'band_lateral_raise' },
  facepull: { gym: 'cable_face_pull', home: 'band_face_pull', minimal: 'band_face_pull' },
  reardelt: { gym: 'cable_face_pull', home: 'rear_delt_fly', minimal: 'band_pull_apart' },
  vpull: { gym: 'lat_pulldown', home: 'pullup', minimal: 'band_pulldown' },
  row1: { gym: 'cable_row', home: 'one_arm_row', minimal: 'band_row' },
  row2: { gym: 'tbar_row', home: 'cs_db_row', minimal: 'band_row' },
  curl: { gym: 'bb_curl', home: 'db_curl', minimal: 'band_curl' },
  hammer: { gym: 'hammer_curl', home: 'hammer_curl', minimal: 'band_curl' },
  tri: { gym: 'cable_pushdown', home: 'oh_tri_ext', minimal: 'band_pushdown' },
  tri2: { gym: 'cable_oh_ext', home: 'skull_crusher', minimal: 'diamond_pushup' },
  squat: { gym: 'bb_squat', home: 'goblet_squat', minimal: 'bulgarian_split_squat' },
  quad2: { gym: 'leg_press', home: 'bulgarian_split_squat', minimal: 'reverse_lunge' },
  split: { gym: 'bulgarian_split_squat', home: 'bulgarian_split_squat', minimal: 'reverse_lunge' },
  lunge: { gym: 'reverse_lunge', home: 'reverse_lunge', minimal: 'db_step_up' },
  hinge: { gym: 'bb_rdl', home: 'db_rdl', minimal: 'single_leg_rdl' },
  hamcurl: { gym: 'leg_curl', home: 'single_leg_rdl', minimal: 'single_leg_rdl' },
  thrust: { gym: 'bb_hip_thrust', home: 'db_hip_thrust', minimal: 'glute_bridge' },
  abduct: { gym: 'hip_abduction', home: 'band_walk', minimal: 'band_walk' },
  kickback: { gym: 'cable_kickback', home: 'glute_kickback', minimal: 'glute_kickback' },
  calf: { gym: 'machine_calf_raise', home: 'calf_raise', minimal: 'calf_raise' },
  plank: { gym: 'plank', home: 'plank', minimal: 'plank' },
  side_plank: { gym: 'side_plank', home: 'side_plank', minimal: 'side_plank' },
  hang_raise: { gym: 'hanging_knee_raise', home: 'hanging_knee_raise', minimal: 'reverse_crunch' },
  crunch: { gym: 'cable_crunch', home: 'weighted_crunch', minimal: 'dead_bug' },
  rev_crunch: { gym: 'reverse_crunch', home: 'reverse_crunch', minimal: 'reverse_crunch' }
};

// [slot, sets, min, max, extra]. extra.note may be a string or { gym, home, minimal }.
const s = (slot, sets, min, max, extra = {}) => ({ slot, sets, min, max, ...extra });
const PLANS = {
  balanced: {
    A: { focus: 'Push emphasis · squat', slots: [s('hpress', 3, 8, 12), s('row1', 3, 10, 12), s('squat', 3, 10, 12), s('vpress', 3, 8, 12), s('lateral', 3, 12, 15), s('plank', 3, 45, 60), s('facepull', 2, 15, 20, { optional: true, note: 'Recommended add-on for shoulder health' })] },
    B: { focus: 'Hinge · pull · single-leg', slots: [s('hinge', 3, 8, 12), s('vpull', 3, 6, 12, { note: { home: 'Leave 1–3 reps in reserve. Band pulldown if needed.' } }), s('incline', 3, 10, 12), s('split', 3, 8, 10), s('curl', 3, 10, 12), s('hang_raise', 3, 12, 15, { note: { home: 'No safe setup? Use reverse crunches.', gym: 'Captain\'s chair or hanging from a bar.' } }), s('crunch', 3, 12, 15, { optional: true, note: 'Ab add-on, as recovery permits' }), s('calf', 2, 12, 20, { optional: true, note: 'Recommended for court footwork' })] },
    C: { focus: 'Glutes · back · arms', slots: [s('press2', 3, 10, 12), s('row2', 3, 10, 12), s('thrust', 3, 10, 12), s('lunge', 3, 8, 10), s('lateral', 3, 12, 15), s('hammer', 3, 10, 12), s('tri', 3, 10, 12), s('rev_crunch', 3, 12, 15), s('side_plank', 3, 30, 45, { optional: true, note: 'Ab add-on, as recovery permits' })] }
  },
  // Glutes, legs & back: lower body gets the most volume; back gets ~12 sets/week (row 3 + face pull 2 + pulldown 4 + row 3),
  // the same as men typically do (StrengthLog app data), while chest (6) and shoulders (5) stay at maintenance-plus.
  glutes: {
    A: { focus: 'Squat · glutes · row', slots: [s('squat', 4, 8, 12), s('thrust', 3, 10, 12), s('row1', 3, 10, 12), s('hpress', 3, 8, 12), s('abduct', 3, 15, 20, { note: 'Burn is normal — go close to failure.' }), s('facepull', 2, 15, 20, { note: 'Upper back & posture' }), s('plank', 2, 30, 60, { optional: true })] },
    B: { focus: 'Hinge · single-leg · pull', slots: [s('hinge', 4, 8, 12, { note: 'Heavy hinges and squats also load the spine and hips — good for long-term bone density.' }), s('split', 3, 8, 12, { note: 'Lean the torso slightly forward and take a longer stride for more glutes.' }), s('vpull', 4, 8, 12, { note: { home: 'Use a band or slow negatives until you can do 6+ strict reps.' } }), s('vpress', 3, 8, 12), s('kickback', 3, 12, 15), s('hang_raise', 3, 10, 15, { optional: true }), s('calf', 2, 12, 20, { optional: true })] },
    C: { focus: 'Glutes · hamstrings · back', slots: [s('thrust', 4, 8, 12, { note: 'Your heaviest glute lift of the week — pause 1 s at the top.' }), s('lunge', 3, 10, 12), s('hamcurl', 3, 10, 12), s('row2', 3, 10, 12), s('incline', 3, 10, 12), s('lateral', 2, 12, 15), s('abduct', 3, 15, 20), s('rev_crunch', 3, 12, 15, { optional: true })] }
  },
  upper: {
    A: { focus: 'Chest · shoulders · squat', slots: [s('hpress', 4, 6, 10), s('row1', 3, 8, 12), s('vpress', 3, 8, 12), s('squat', 3, 8, 12), s('lateral', 3, 12, 20), s('tri', 3, 10, 15), s('plank', 2, 45, 60, { optional: true })] },
    B: { focus: 'Back · arms · hinge', slots: [s('vpull', 4, 6, 12, { note: { home: 'Leave 1–3 reps in reserve. Band pulldown if needed.' } }), s('incline', 3, 8, 12), s('hinge', 3, 8, 12), s('curl', 3, 8, 12), s('lateral2', 3, 12, 20), s('hang_raise', 3, 12, 15), s('calf', 2, 12, 20, { optional: true })] },
    C: { focus: 'Upper volume · lunge', slots: [s('press2', 3, 10, 12), s('row2', 3, 10, 12), s('lunge', 3, 8, 10), s('fly', 3, 12, 15), s('reardelt', 3, 15, 20), s('hammer', 3, 10, 12), s('tri2', 3, 10, 12), s('thrust', 2, 10, 12, { optional: true, note: 'Keeps glutes and hips strong' })] }
  }
};

// without weights, explain how to load the "dumbbell" moves
const MIN_NOTE = {
  bulgarian_split_squat: 'Bodyweight — hold a loaded backpack once 15 reps is easy.',
  reverse_lunge: 'Bodyweight — hold a loaded backpack to progress.',
  db_step_up: 'Bodyweight onto a sturdy chair or step; add a backpack to progress.',
  single_leg_rdl: 'Bodyweight, hand on a wall for balance; add a backpack to progress.',
  glute_bridge: 'Single-leg once 20 reps is easy.',
  calf_raise: 'Single-leg on a step.'
};

/** Templates A, B, C for the chosen equipment + focus (names/colours from the programme). */
export function buildProgramme(equipment = 'home', focus = 'balanced') {
  const eq = P.hpress[equipment] !== undefined ? equipment : 'home';
  const plan = PLANS[focus] || PLANS.balanced;
  const out = {};
  for (const id of ['A', 'B', 'C']) {
    const base = DEFAULT_TEMPLATES[id], used = new Set();
    const exercises = [];
    for (const x of plan[id].slots) {
      const exId = P[x.slot][eq];
      if (!exId || used.has(exId)) continue;
      used.add(exId);
      const note = (typeof x.note === 'string' ? x.note : x.note?.[eq]) || (eq === 'minimal' ? MIN_NOTE[exId] : '');
      const e = { id: exId, sets: x.sets, min: x.min, max: x.max };
      if (x.optional) e.optional = true;
      if (note) e.note = note;
      exercises.push(e);
    }
    out[id] = { name: base.name, short: base.short, color: base.color, focus: plan[id].focus, exercises };
  }
  return out;
}
export const programmeLabel = (eq, focus) => `${EQUIPMENT.find(e => e.id === eq)?.label || 'Home dumbbells'} · ${FOCUS.find(f => f.id === focus)?.label || 'Balanced'}`;

export const TRAINING_SOURCES = [
  ['Men vs women', 'Roberts, Nuckols & Krieger 2020 — same muscle growth on the same programme; women gain relatively more upper-body strength', 'https://pubmed.ncbi.nlm.nih.gov/32218059/'],
  ['Muscle distribution', 'Janssen et al. 2000 — the sex difference in muscle mass is larger in the upper body (40 %) than the lower body (33 %)', 'https://pubmed.ncbi.nlm.nih.gov/10904038/'],
  ['Preferences', 'Nuzzo 2023 — women more often prefer lower-body work, men upper-body and high-intensity work', 'https://pubmed.ncbi.nlm.nih.gov/36696264/'],
  ['What people train', 'StrengthLog app data, 500k+ users (2023, not peer-reviewed): women do 43 % more glute and 28 % more thigh sets than men; back about equal; men far more chest and arms', 'https://www.strengthlog.com/strength-training-statistics/'],
  ['Physique athletes', 'da Silveira et al. 2025 — women train more lower body, men more upper body (154 competitors)', 'https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2025.1536360/full'],
  ['Bone health', 'LIFTMOR trial (Watson et al. 2018) — heavy squats, deadlifts and presses improved spine and hip bone density in postmenopausal women', 'https://pubmed.ncbi.nlm.nih.gov/28975661/'],
  ['Rest between sets', 'Hunter 2024 — women are generally less fatigable at the same relative intensity', 'https://pubmed.ncbi.nlm.nih.gov/38357723/'],
  ['Weekly volume', 'Schoenfeld et al. 2017 — 10+ sets per muscle per week for the most growth', 'https://pubmed.ncbi.nlm.nih.gov/27433992/']
];
