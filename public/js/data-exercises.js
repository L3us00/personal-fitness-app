// Exercise library — home gym (adjustable dumbbells, bench, bands, pull-up bar) + commercial gym (barbells, machines, cables).
// type: 'reps' | 'time'  ·  load: 'db' (dumbbell kg) | 'bb' (barbell total kg) | 'machine' (stack / plate-loaded kg)
//                               | 'bw' (bodyweight, +kg optional) | 'band'
// gym: true = needs commercial-gym equipment (shown under the Gym setting)
// muscles: chest front_delt side_delt rear_delt biceps triceps forearms abs obliques quads
//          hamstrings glutes calves lats traps upper_back lower_back adductors

export const EXERCISES = [
  // ---------------------------------------------------------------- CHEST
  {
    id: 'db_bench', name: 'Dumbbell Bench Press', cat: 'Chest', equip: 'Dumbbells + bench', type: 'reps', load: 'db', compound: true,
    primary: ['chest'], secondary: ['front_delt', 'triceps'],
    steps: [
      'Sit on the end of the bench with dumbbells on your thighs, then lie back and kick them up to above your chest.',
      'Plant your feet, squeeze your shoulder blades together and down, keep a slight arch in the upper back.',
      'Lower the dumbbells under control to the sides of your mid-chest, elbows about 45–60° from your torso.',
      'Press up and slightly in until arms are straight but not locked hard. Exhale on the way up.'
    ],
    tips: ['2–3 s lowering, 1 s press.', 'Keep wrists stacked over elbows.', 'Bring the dumbbells to your thighs and sit up to finish the set safely.'],
    mistakes: ['Flaring elbows to 90° (stresses shoulders).', 'Bouncing at the bottom or losing shoulder-blade position.'],
    alts: ['db_floor_press', 'incline_db_press', 'pushup']
  },
  {
    id: 'incline_db_press', name: 'Incline Dumbbell Press', cat: 'Chest', equip: 'Dumbbells + bench', type: 'reps', load: 'db', compound: true,
    primary: ['chest'], secondary: ['front_delt', 'triceps'],
    steps: [
      'Set the bench to 30–45°. Sit back with dumbbells on your thighs and kick them up.',
      'Shoulder blades back and down, feet flat, chest up.',
      'Lower to the upper chest with elbows slightly tucked.',
      'Press up and slightly back over the shoulders.'
    ],
    tips: ['A lower incline (30°) keeps more chest and less shoulder.', 'Use slightly lighter loads than flat press.'],
    mistakes: ['Bench too steep — turns into a shoulder press.', 'Lifting hips off the bench.'],
    alts: ['db_bench', 'pushup_feet_elevated']
  },
  {
    id: 'db_floor_press', name: 'Dumbbell Floor Press', cat: 'Chest', equip: 'Dumbbells', type: 'reps', load: 'db', compound: true,
    primary: ['chest', 'triceps'], secondary: ['front_delt'],
    steps: [
      'Lie on the floor, knees bent, dumbbells held over your chest.',
      'Lower until your upper arms lightly touch the floor (pause ~1 s, no bounce).',
      'Press back up to straight arms.'
    ],
    tips: ['Shoulder-friendly: the floor limits range of motion.', 'Great triceps builder — keep elbows ~45°.'],
    mistakes: ['Slamming elbows on the floor.', 'Letting the dumbbells drift toward your face.'],
    alts: ['db_bench', 'pushup']
  },
  {
    id: 'pushup', name: 'Push-up', cat: 'Chest', equip: 'Bodyweight', type: 'reps', load: 'bw', compound: true,
    primary: ['chest'], secondary: ['triceps', 'front_delt', 'abs'],
    steps: ['Hands slightly wider than shoulders, body in a straight line from head to heels.', 'Lower your chest to just above the floor, elbows ~45°.', 'Push the floor away until arms are straight.'],
    tips: ['Squeeze glutes and brace abs to avoid sagging hips.', 'Progress by elevating feet or adding a band across your back.'],
    mistakes: ['Hips sagging or piking.', 'Half reps.'],
    alts: ['pushup_feet_elevated', 'db_floor_press']
  },
  {
    id: 'pushup_feet_elevated', name: 'Feet-Elevated Push-up', cat: 'Chest', equip: 'Bench', type: 'reps', load: 'bw', compound: true,
    primary: ['chest', 'front_delt'], secondary: ['triceps', 'abs'],
    steps: ['Place feet on the bench, hands on the floor.', 'Keep a rigid plank and lower your chest to the floor.', 'Press back up.'],
    tips: ['Targets the upper chest like an incline press.'], mistakes: ['Head dropping first.'], alts: ['incline_db_press', 'pushup']
  },
  {
    id: 'db_fly', name: 'Dumbbell Fly', cat: 'Chest', equip: 'Dumbbells + bench', type: 'reps', load: 'db',
    primary: ['chest'], secondary: ['front_delt'],
    steps: ['Lie on the bench with dumbbells above your chest, palms facing.', 'With a soft bend in the elbows, open the arms in a wide arc until you feel a stretch.', 'Hug the weights back together over your chest.'],
    tips: ['Light weight, slow stretch.'], mistakes: ['Turning it into a press.', 'Going too deep and straining the shoulder.'], alts: ['db_bench']
  },

  // ---------------------------------------------------------------- BACK
  {
    id: 'one_arm_row', name: 'One-Arm Dumbbell Row', cat: 'Back', equip: 'Dumbbell + bench', type: 'reps', load: 'db', compound: true, perSide: true,
    primary: ['lats', 'upper_back'], secondary: ['biceps', 'rear_delt'],
    steps: [
      'Place one knee and the same-side hand on the bench, back flat and parallel to the floor.',
      'Let the dumbbell hang straight down from the shoulder.',
      'Pull the dumbbell toward your hip, driving the elbow back and up.',
      'Lower under control until the arm is straight and you feel a lat stretch.'
    ],
    tips: ['Think "elbow to back pocket".', 'Do all reps on one side, then switch.'],
    mistakes: ['Twisting the torso to heave the weight.', 'Shrugging the shoulder to the ear.'],
    alts: ['cs_db_row', 'band_row']
  },
  {
    id: 'cs_db_row', name: 'Chest-Supported Dumbbell Row', cat: 'Back', equip: 'Dumbbells + bench', type: 'reps', load: 'db', compound: true,
    primary: ['upper_back', 'lats'], secondary: ['rear_delt', 'biceps'],
    steps: ['Set the bench to ~30–45° and lie face down, chest on the pad.', 'Let dumbbells hang with arms straight.', 'Row both dumbbells up, squeezing shoulder blades together.', 'Pause 1 s, lower slowly.'],
    tips: ['Removes lower-back strain — ideal for strict back work.', 'Keep your chin tucked.'],
    mistakes: ['Lifting the chest off the pad.', 'Using momentum.'],
    alts: ['one_arm_row', 'band_row']
  },
  {
    id: 'pullup', name: 'Pull-up', cat: 'Back', equip: 'Pull-up bar', type: 'reps', load: 'bw', compound: true,
    primary: ['lats'], secondary: ['biceps', 'upper_back', 'forearms', 'abs'],
    steps: [
      'Grip the bar slightly wider than shoulders, palms facing away.',
      'Start from a dead hang, then pull shoulder blades down and back.',
      'Pull until your chin is over the bar, leading with the chest.',
      'Lower all the way down under control.'
    ],
    tips: ['Leave 1–3 reps in reserve.', 'Add weight (dumbbell between feet) once you hit 12 clean reps.', 'Use a band for assistance if needed.'],
    mistakes: ['Kipping / swinging.', 'Half reps — not reaching full hang.'],
    alts: ['chinup', 'band_pulldown', 'negative_pullup']
  },
  {
    id: 'chinup', name: 'Chin-up', cat: 'Back', equip: 'Pull-up bar', type: 'reps', load: 'bw', compound: true,
    primary: ['lats', 'biceps'], secondary: ['upper_back', 'forearms'],
    steps: ['Grip the bar shoulder-width, palms facing you.', 'From a dead hang, pull until chin passes the bar.', 'Lower slowly to full hang.'],
    tips: ['Slightly easier than pull-ups, more biceps.'], mistakes: ['Swinging.'], alts: ['pullup', 'band_pulldown']
  },
  {
    id: 'negative_pullup', name: 'Negative Pull-up', cat: 'Back', equip: 'Pull-up bar', type: 'reps', load: 'bw', compound: true,
    primary: ['lats'], secondary: ['biceps', 'upper_back'],
    steps: ['Jump or step up so your chin is over the bar.', 'Lower yourself as slowly as possible (3–5 s).', 'Reset and repeat.'],
    tips: ['Builds strength toward more full pull-ups.'], mistakes: ['Dropping quickly at the bottom.'], alts: ['pullup', 'band_pulldown']
  },
  {
    id: 'band_pulldown', name: 'Resistance-Band Lat Pulldown', cat: 'Back', equip: 'Band + pull-up bar', type: 'reps', load: 'band', compound: true,
    primary: ['lats'], secondary: ['biceps', 'upper_back'],
    steps: ['Loop a band over the pull-up bar and kneel underneath, holding the ends.', 'Pull your elbows down to your sides, chest up.', 'Return slowly to straight arms.'],
    tips: ['Use when pull-ups can\'t be done for controlled reps.'], mistakes: ['Leaning far back.'], alts: ['pullup', 'chinup']
  },
  {
    id: 'band_row', name: 'Resistance-Band Row', cat: 'Back', equip: 'Band', type: 'reps', load: 'band', compound: true,
    primary: ['upper_back', 'lats'], secondary: ['biceps', 'rear_delt'],
    steps: ['Anchor the band at chest height (or around your feet when seated).', 'Pull the handles to your ribs, squeezing shoulder blades.', 'Return slowly.'],
    tips: ['Great for high-rep back work or travel.'], mistakes: ['Shrugging.'], alts: ['cs_db_row', 'one_arm_row']
  },
  {
    id: 'db_pullover', name: 'Dumbbell Pullover', cat: 'Back', equip: 'Dumbbell + bench', type: 'reps', load: 'db',
    primary: ['lats', 'chest'], secondary: ['triceps'],
    steps: ['Lie on the bench holding one dumbbell with both hands above your chest.', 'With slightly bent elbows, lower it behind your head until you feel a lat stretch.', 'Pull it back over your chest.'],
    tips: ['Keep ribs down — don\'t arch the lower back.'], mistakes: ['Bending elbows a lot (turns into a triceps extension).'], alts: ['band_pulldown']
  },

  // ---------------------------------------------------------------- SHOULDERS
  {
    id: 'db_shoulder_press', name: 'Dumbbell Shoulder Press', cat: 'Shoulders', equip: 'Dumbbells + bench', type: 'reps', load: 'db', compound: true,
    primary: ['front_delt', 'side_delt'], secondary: ['triceps', 'traps'],
    steps: [
      'Sit on the bench set upright (or stand), dumbbells at shoulder height, palms forward or slightly in.',
      'Brace your abs and squeeze your glutes.',
      'Press overhead until arms are straight, dumbbells slightly in front of your head.',
      'Lower to about chin/ear level under control.'
    ],
    tips: ['Neutral (palms-in) grip is friendlier on shoulders.', 'Don\'t lean back excessively.'],
    mistakes: ['Arching the lower back.', 'Cutting the range short.'],
    alts: ['arnold_press', 'pushup_feet_elevated']
  },
  {
    id: 'arnold_press', name: 'Arnold Press', cat: 'Shoulders', equip: 'Dumbbells + bench', type: 'reps', load: 'db', compound: true,
    primary: ['front_delt', 'side_delt'], secondary: ['triceps'],
    steps: ['Start with dumbbells in front of the shoulders, palms facing you.', 'Press up while rotating palms to face forward.', 'Reverse the rotation on the way down.'],
    tips: ['Use slightly lighter loads than a regular press.'], mistakes: ['Rushing the rotation.'], alts: ['db_shoulder_press']
  },
  {
    id: 'lateral_raise', name: 'Dumbbell Lateral Raise', cat: 'Shoulders', equip: 'Dumbbells', type: 'reps', load: 'db',
    primary: ['side_delt'], secondary: ['traps', 'front_delt'],
    steps: [
      'Stand tall with light dumbbells at your sides, a slight bend in the elbows.',
      'Lean very slightly forward and raise the dumbbells out to the sides.',
      'Stop at shoulder height — lead with the elbows, pinkies slightly up is OK.',
      'Lower slowly over 2–3 s.'
    ],
    tips: ['The key "wider shoulders" exercise for a V-taper.', 'Light weight, strict form, chase the burn.'],
    mistakes: ['Swinging/shrugging the weight up.', 'Going too heavy.'],
    alts: ['band_lateral_raise']
  },
  {
    id: 'band_lateral_raise', name: 'Band Lateral Raise', cat: 'Shoulders', equip: 'Band', type: 'reps', load: 'band',
    primary: ['side_delt'], secondary: ['traps'],
    steps: ['Stand on the band, holding the ends at your sides.', 'Raise arms out to shoulder height.', 'Lower slowly.'],
    tips: ['Tension is highest at the top — hold 1 s.'], mistakes: ['Shrugging.'], alts: ['lateral_raise']
  },
  {
    id: 'rear_delt_fly', name: 'Rear Delt Fly', cat: 'Shoulders', equip: 'Dumbbells + bench', type: 'reps', load: 'db',
    primary: ['rear_delt'], secondary: ['upper_back', 'traps'],
    steps: ['Lie face down on an incline bench (or hinge forward) with light dumbbells hanging.', 'With soft elbows, raise arms out to the sides.', 'Squeeze the back of the shoulders, lower slowly.'],
    tips: ['Balances all the pressing for healthier shoulders and posture.'], mistakes: ['Using too much weight and squeezing traps instead.'], alts: ['band_face_pull', 'band_pull_apart']
  },
  {
    id: 'band_face_pull', name: 'Band Face Pull', cat: 'Shoulders', equip: 'Band', type: 'reps', load: 'band',
    primary: ['rear_delt', 'upper_back'], secondary: ['traps'],
    steps: ['Anchor a band at face height (door anchor or around the pull-up bar post).', 'Hold the ends with palms facing down/in, step back for tension.', 'Pull toward your forehead, elbows high, finishing with hands beside your ears.', 'Return slowly.'],
    tips: ['Recommended add-on: shoulder health for pressing and racquet sports.', 'Light band, 15–20 reps, smooth.'],
    mistakes: ['Pulling to the chest with low elbows.'], alts: ['rear_delt_fly', 'band_pull_apart']
  },
  {
    id: 'band_pull_apart', name: 'Band Pull-Apart', cat: 'Shoulders', equip: 'Band', type: 'reps', load: 'band',
    primary: ['rear_delt', 'upper_back'], secondary: ['traps'],
    steps: ['Hold a band at shoulder height with straight arms, hands shoulder-width.', 'Pull the band apart until it touches your chest.', 'Return slowly.'],
    tips: ['Perfect warm-up before pressing.'], mistakes: ['Arching the lower back.'], alts: ['band_face_pull']
  },
  {
    id: 'db_shrug', name: 'Dumbbell Shrug', cat: 'Shoulders', equip: 'Dumbbells', type: 'reps', load: 'db',
    primary: ['traps'], secondary: ['forearms'],
    steps: ['Hold dumbbells at your sides.', 'Shrug shoulders straight up toward the ears.', 'Pause 1 s, lower fully.'],
    tips: ['No rolling — straight up and down.'], mistakes: ['Bending the elbows.'], alts: []
  },

  // ---------------------------------------------------------------- ARMS
  {
    id: 'db_curl', name: 'Dumbbell Biceps Curl', cat: 'Arms', equip: 'Dumbbells', type: 'reps', load: 'db',
    primary: ['biceps'], secondary: ['forearms'],
    steps: ['Stand with dumbbells at your sides, palms forward.', 'Keep elbows pinned to your sides and curl the weights up.', 'Squeeze at the top, lower slowly to full extension.'],
    tips: ['Control the lowering (2–3 s).', 'Alternate arms if form breaks down.'],
    mistakes: ['Swinging the torso.', 'Elbows drifting forward.'],
    alts: ['hammer_curl', 'incline_curl', 'band_curl']
  },
  {
    id: 'hammer_curl', name: 'Hammer Curl', cat: 'Arms', equip: 'Dumbbells', type: 'reps', load: 'db',
    primary: ['biceps', 'forearms'], secondary: [],
    steps: ['Hold dumbbells at your sides, palms facing each other.', 'Curl up keeping the neutral grip.', 'Lower slowly.'],
    tips: ['Builds the brachialis — thicker-looking arms.'], mistakes: ['Swinging.'], alts: ['db_curl']
  },
  {
    id: 'incline_curl', name: 'Incline Dumbbell Curl', cat: 'Arms', equip: 'Dumbbells + bench', type: 'reps', load: 'db',
    primary: ['biceps'], secondary: ['forearms'],
    steps: ['Sit back on a 45–60° bench, arms hanging straight down.', 'Curl up without moving the upper arm.', 'Lower to a full stretch.'],
    tips: ['Long-head stretch — use lighter weights.'], mistakes: ['Shoulders rolling forward.'], alts: ['db_curl']
  },
  {
    id: 'band_curl', name: 'Band Curl', cat: 'Arms', equip: 'Band', type: 'reps', load: 'band',
    primary: ['biceps'], secondary: ['forearms'],
    steps: ['Stand on the band, hold the ends.', 'Curl up, elbows fixed.', 'Lower slowly.'],
    tips: ['Good finisher or travel option.'], mistakes: ['Leaning back.'], alts: ['db_curl']
  },
  {
    id: 'oh_tri_ext', name: 'Overhead Dumbbell Triceps Extension', cat: 'Arms', equip: 'Dumbbell', type: 'reps', load: 'db',
    primary: ['triceps'], secondary: [],
    steps: ['Sit or stand holding one dumbbell overhead with both hands under the top plate.', 'Keep elbows pointing forward and lower the dumbbell behind your head.', 'Extend back to straight arms.'],
    tips: ['Overhead position stretches the long head — great for arm size.', 'Keep ribs down.'],
    mistakes: ['Elbows flaring wide.', 'Arching the lower back.'],
    alts: ['skull_crusher', 'band_pushdown', 'diamond_pushup']
  },
  {
    id: 'skull_crusher', name: 'Dumbbell Skull Crusher', cat: 'Arms', equip: 'Dumbbells + bench', type: 'reps', load: 'db',
    primary: ['triceps'], secondary: [],
    steps: ['Lie on the bench holding dumbbells above your chest, palms facing.', 'Bend at the elbows to lower the weights beside your head.', 'Extend back up.'],
    tips: ['Upper arms stay still and slightly angled back.'], mistakes: ['Moving the shoulders.'], alts: ['oh_tri_ext']
  },
  {
    id: 'band_pushdown', name: 'Band Triceps Pushdown', cat: 'Arms', equip: 'Band + pull-up bar', type: 'reps', load: 'band',
    primary: ['triceps'], secondary: [],
    steps: ['Loop a band over the pull-up bar.', 'Elbows at your sides, push down until arms are straight.', 'Return slowly.'],
    tips: ['High reps, squeeze at the bottom.'], mistakes: ['Elbows drifting forward.'], alts: ['oh_tri_ext']
  },
  {
    id: 'diamond_pushup', name: 'Close-Grip Push-up', cat: 'Arms', equip: 'Bodyweight', type: 'reps', load: 'bw', compound: true,
    primary: ['triceps'], secondary: ['chest', 'front_delt'],
    steps: ['Hands under shoulders or closer.', 'Lower with elbows tucked to your sides.', 'Press up.'],
    tips: ['Elevate hands on the bench to make it easier.'], mistakes: ['Elbows flaring.'], alts: ['oh_tri_ext']
  },

  // ---------------------------------------------------------------- LEGS & GLUTES
  {
    id: 'goblet_squat', name: 'Goblet Squat', cat: 'Legs', equip: 'Dumbbell', type: 'reps', load: 'db', compound: true,
    primary: ['quads', 'glutes'], secondary: ['adductors', 'abs'],
    steps: [
      'Hold one dumbbell vertically at your chest, elbows pointing down.',
      'Feet shoulder-width or a bit wider, toes slightly out.',
      'Sit down between your hips, chest tall, knees tracking over toes.',
      'Go as deep as you can with a neutral back, then drive up through the whole foot.'
    ],
    tips: ['Pause 1 s at the bottom to make lighter weights harder.', 'When the heaviest dumbbell is too easy, switch to 3-s lowering or Bulgarian split squats.'],
    mistakes: ['Knees caving in.', 'Heels lifting.'],
    alts: ['bulgarian_split_squat', 'db_step_up']
  },
  {
    id: 'bulgarian_split_squat', name: 'Bulgarian Split Squat', cat: 'Legs', equip: 'Dumbbells + bench', type: 'reps', load: 'db', compound: true, perSide: true,
    primary: ['quads', 'glutes'], secondary: ['adductors', 'hamstrings'],
    steps: [
      'Stand ~2 steps in front of the bench and place the top of your rear foot on it.',
      'Hold dumbbells at your sides, torso tall or slightly forward.',
      'Lower straight down until the rear knee nearly touches the floor.',
      'Push through the front heel to stand. Finish all reps, then switch legs.'
    ],
    tips: ['More forward lean = more glutes; upright = more quads.', 'Start with bodyweight to find your stance.'],
    mistakes: ['Front foot too close to the bench.', 'Pushing off the back leg.'],
    alts: ['reverse_lunge', 'goblet_squat']
  },
  {
    id: 'reverse_lunge', name: 'Dumbbell Reverse Lunge', cat: 'Legs', equip: 'Dumbbells', type: 'reps', load: 'db', compound: true, perSide: true,
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'adductors'],
    steps: ['Stand tall with dumbbells at your sides.', 'Step one foot back and lower until both knees are ~90°.', 'Drive through the front foot to return.', 'Do all reps on one side, or alternate.'],
    tips: ['Knee-friendlier than forward lunges.'], mistakes: ['Short steps that push the knee far forward.'], alts: ['bulgarian_split_squat', 'db_step_up']
  },
  {
    id: 'db_step_up', name: 'Dumbbell Step-up', cat: 'Legs', equip: 'Dumbbells + bench', type: 'reps', load: 'db', compound: true, perSide: true,
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'],
    steps: ['Stand facing the bench with dumbbells at your sides.', 'Place one whole foot on the bench and drive up through it.', 'Step down slowly with control.'],
    tips: ['Don\'t push off the floor leg.'], mistakes: ['Bench too high.'], alts: ['reverse_lunge']
  },
  {
    id: 'db_rdl', name: 'Dumbbell Romanian Deadlift', cat: 'Legs', equip: 'Dumbbells', type: 'reps', load: 'db', compound: true,
    primary: ['hamstrings', 'glutes'], secondary: ['lower_back', 'forearms', 'upper_back'],
    steps: [
      'Stand with dumbbells in front of your thighs, knees soft.',
      'Push your hips back, sliding the dumbbells down the front of your legs.',
      'Keep your back flat and lower until you feel a strong hamstring stretch (usually mid-shin).',
      'Drive the hips forward to stand tall, squeezing glutes.'
    ],
    tips: ['It\'s a hip hinge, not a squat — knees barely bend.', 'Use straps or hold harder once grip limits you.'],
    mistakes: ['Rounding the lower back.', 'Letting the dumbbells drift away from the legs.'],
    alts: ['single_leg_rdl', 'db_hip_thrust']
  },
  {
    id: 'single_leg_rdl', name: 'Single-Leg Romanian Deadlift', cat: 'Legs', equip: 'Dumbbell', type: 'reps', load: 'db', compound: true, perSide: true,
    primary: ['hamstrings', 'glutes'], secondary: ['lower_back', 'abs'],
    steps: ['Stand on one leg holding a dumbbell in the opposite hand.', 'Hinge forward, the free leg extending behind you.', 'Lower until torso is near parallel, then return.'],
    tips: ['Great when dumbbells feel too light for regular RDLs.'], mistakes: ['Hips rotating open.'], alts: ['db_rdl']
  },
  {
    id: 'db_hip_thrust', name: 'Dumbbell Hip Thrust', cat: 'Legs', equip: 'Dumbbell + bench', type: 'reps', load: 'db', compound: true,
    primary: ['glutes'], secondary: ['hamstrings', 'quads'],
    steps: [
      'Sit on the floor with your upper back against the long side of the bench, dumbbell on your hips.',
      'Feet flat, about hip-width, shins vertical at the top.',
      'Drive through your heels and lift your hips until your body is flat from knees to shoulders.',
      'Pause and squeeze glutes for 1–2 s, then lower.'
    ],
    tips: ['Tuck your chin and keep ribs down at the top.', 'Use a towel under the dumbbell for comfort.'],
    mistakes: ['Hyper-extending the lower back.', 'Feet too far forward (hamstrings take over).'],
    alts: ['glute_bridge', 'db_rdl']
  },
  {
    id: 'glute_bridge', name: 'Glute Bridge', cat: 'Legs', equip: 'Bodyweight / dumbbell', type: 'reps', load: 'db',
    primary: ['glutes'], secondary: ['hamstrings'],
    steps: ['Lie on your back, knees bent, feet flat.', 'Drive hips up, squeeze glutes.', 'Lower slowly.'],
    tips: ['Use in warm-ups or single-leg for more challenge.'], mistakes: ['Arching the back.'], alts: ['db_hip_thrust']
  },
  {
    id: 'calf_raise', name: 'Dumbbell Calf Raise', cat: 'Legs', equip: 'Dumbbell + step', type: 'reps', load: 'db',
    primary: ['calves'], secondary: [],
    steps: ['Stand with the balls of your feet on a step, holding a dumbbell (one leg at a time for more load).', 'Lower your heels for a deep stretch, pause 1 s.', 'Rise up as high as possible, pause 1 s.'],
    tips: ['Recommended add-on — helps pickleball footwork and ankle resilience.'], mistakes: ['Bouncing quickly.'], alts: []
  },

  // ---------------------------------------------------------------- CORE
  {
    id: 'plank', name: 'Plank', cat: 'Core', equip: 'Bodyweight', type: 'time', load: 'bw',
    primary: ['abs'], secondary: ['obliques', 'front_delt', 'glutes'],
    steps: ['Forearms on the floor, elbows under shoulders.', 'Body in a straight line, squeeze glutes and brace abs.', 'Breathe steadily and hold.'],
    tips: ['Pull elbows toward toes (without moving) to make it harder.', 'When 60 s is easy, add a plate on your back or try long-lever planks.'],
    mistakes: ['Hips sagging.', 'Holding your breath.'],
    alts: ['dead_bug', 'side_plank']
  },
  {
    id: 'side_plank', name: 'Side Plank', cat: 'Core', equip: 'Bodyweight', type: 'time', load: 'bw', perSide: true,
    primary: ['obliques'], secondary: ['abs', 'glutes'],
    steps: ['Lie on your side, elbow under the shoulder, feet stacked.', 'Lift the hips so your body forms a straight line.', 'Hold, then switch sides.'],
    tips: ['Bottom knee down to make it easier.'], mistakes: ['Hips drooping or rolling forward.'], alts: ['plank']
  },
  {
    id: 'hanging_knee_raise', name: 'Hanging Knee Raise', cat: 'Core', equip: 'Pull-up bar', type: 'reps', load: 'bw',
    primary: ['abs'], secondary: ['obliques', 'forearms'],
    steps: ['Hang from the bar with straight arms, shoulders engaged.', 'Curl your pelvis and bring your knees toward your chest.', 'Lower slowly without swinging.'],
    tips: ['Focus on tilting the pelvis up, not just lifting the legs.', 'Progress to straight-leg raises.'],
    mistakes: ['Swinging for momentum.'],
    alts: ['reverse_crunch', 'weighted_crunch']
  },
  {
    id: 'reverse_crunch', name: 'Reverse Crunch', cat: 'Core', equip: 'Bench / floor', type: 'reps', load: 'bw',
    primary: ['abs'], secondary: ['obliques'],
    steps: ['Lie on your back (or the bench, holding behind your head) with knees bent at 90°.', 'Roll your hips off the floor, bringing knees toward the chest.', 'Lower slowly until your feet almost touch down.'],
    tips: ['Small, controlled movement — curl the spine.'], mistakes: ['Swinging the legs.'], alts: ['hanging_knee_raise']
  },
  {
    id: 'weighted_crunch', name: 'Weighted Crunch', cat: 'Core', equip: 'Dumbbell', type: 'reps', load: 'db',
    primary: ['abs'], secondary: [],
    steps: ['Lie on your back, knees bent, holding a dumbbell on your chest.', 'Curl your ribs toward your pelvis, lifting shoulder blades off the floor.', 'Lower slowly.'],
    tips: ['Exhale fully at the top.', 'Progress the dumbbell weight like any other lift.'],
    mistakes: ['Pulling on the neck.'], alts: ['reverse_crunch']
  },
  {
    id: 'dead_bug', name: 'Dead Bug', cat: 'Core', equip: 'Bodyweight', type: 'reps', load: 'bw', perSide: true,
    primary: ['abs'], secondary: ['obliques', 'hip_flexors'],
    steps: ['Lie on your back, arms up, knees over hips at 90°.', 'Press your lower back into the floor.', 'Extend the opposite arm and leg slowly, return, switch.'],
    tips: ['Great for core control and lower-back health.'], mistakes: ['Lower back lifting off the floor.'], alts: ['plank']
  },
  {
    id: 'russian_twist', name: 'Russian Twist', cat: 'Core', equip: 'Dumbbell', type: 'reps', load: 'db',
    primary: ['obliques'], secondary: ['abs'],
    steps: ['Sit leaning back slightly, feet on the floor or raised.', 'Rotate your torso side to side holding a dumbbell.', 'Count each side as one rep.'],
    tips: ['Move the ribcage, not just the arms.'], mistakes: ['Rounding the lower back.'], alts: ['side_plank']
  },

  // ---------------------------------------------------------------- CARDIO / MOBILITY
  {
    id: 'brisk_walk', name: 'Brisk Walk', cat: 'Cardio', equip: 'None', type: 'time', load: 'bw',
    primary: ['quads', 'calves'], secondary: ['glutes', 'hamstrings'],
    steps: ['Walk at a pace where you can talk but not sing.', '20–45 minutes.'],
    tips: ['Counts toward the 8,000–10,000 daily steps.', 'Ideal on recovery days.'], mistakes: [], alts: ['cycling']
  },
  {
    id: 'cycling', name: 'Easy-Moderate Cycling', cat: 'Cardio', equip: 'Bike', type: 'time', load: 'bw',
    primary: ['quads'], secondary: ['glutes', 'calves', 'hamstrings'],
    steps: ['Ride at a conversational effort for 20–30 minutes.'], tips: ['Optional 1–2× per week.'], mistakes: ['Going so hard it hurts lifting recovery.'], alts: ['brisk_walk']
  },
  {
    id: 'cat_camel', name: 'Cat–Camel', cat: 'Mobility', equip: 'None', type: 'reps', load: 'bw',
    primary: ['lower_back'], secondary: ['abs'],
    steps: ['On hands and knees, round your spine up (camel).', 'Then let it sag and lift the chest (cat).', 'Move slowly with your breath.'], tips: [], mistakes: [], alts: []
  },
  {
    id: 'worlds_greatest', name: 'World\'s Greatest Stretch', cat: 'Mobility', equip: 'None', type: 'reps', load: 'bw', perSide: true,
    primary: ['hamstrings', 'glutes'], secondary: ['upper_back', 'adductors'],
    steps: ['Step into a deep lunge, place both hands inside the front foot.', 'Rotate the inside arm up to the ceiling, follow with your eyes.', 'Return, straighten the front leg for a hamstring stretch, switch sides.'], tips: [], mistakes: [], alts: []
  },
  {
    id: 'hip_90_90', name: '90/90 Hip Switch', cat: 'Mobility', equip: 'None', type: 'reps', load: 'bw',
    primary: ['glutes'], secondary: ['adductors'],
    steps: ['Sit with both knees bent at 90°, one in front, one to the side.', 'Rotate both knees to the other side.', 'Stay tall through the spine.'], tips: [], mistakes: [], alts: []
  },
  {
    id: 'thoracic_rotation', name: 'Open-Book Thoracic Rotation', cat: 'Mobility', equip: 'None', type: 'reps', load: 'bw', perSide: true,
    primary: ['upper_back'], secondary: ['chest'],
    steps: ['Lie on your side, knees bent, arms straight in front.', 'Open the top arm in an arc to the other side, rotating the upper back.', 'Return slowly.'], tips: ['Great for racquet sports.'], mistakes: [], alts: []
  },
  {
    id: 'band_dislocate', name: 'Band Shoulder Pass-Through', cat: 'Mobility', equip: 'Band', type: 'reps', load: 'band',
    primary: ['front_delt', 'rear_delt'], secondary: ['chest'],
    steps: ['Hold a band wide with straight arms.', 'Raise it overhead and behind you, then back to the front.', 'Widen your grip if it pinches.'], tips: [], mistakes: [], alts: []
  },
  {
    id: 'dead_hang', name: 'Dead Hang', cat: 'Mobility', equip: 'Pull-up bar', type: 'time', load: 'bw',
    primary: ['forearms', 'lats'], secondary: [],
    steps: ['Hang from the bar with relaxed shoulders.', 'Breathe and let the spine decompress.'], tips: ['Builds grip for pull-ups and RDLs.'], mistakes: [], alts: []
  },
  {
    id: 'couch_stretch', name: 'Couch Stretch (Hip Flexor)', cat: 'Mobility', equip: 'Bench / wall', type: 'time', load: 'bw', perSide: true,
    primary: ['quads', 'hip_flexors'], secondary: [],
    steps: ['Kneel with your back foot up against the bench or wall.', 'Squeeze the glute of the back leg and lift the torso tall.', 'Hold, breathe, switch.'], tips: ['Helps desk-bound hips.'], mistakes: ['Arching the lower back.'], alts: []
  },
  {
    id: 'bw_squat', name: 'Bodyweight Squat', cat: 'Mobility', equip: 'None', type: 'reps', load: 'bw', compound: true,
    primary: ['quads', 'glutes'], secondary: [], steps: ['Squat to comfortable depth with control.', 'Stand tall.'], tips: ['Warm-up movement.'], mistakes: [], alts: ['goblet_squat']
  },
  {
    id: 'jumping_jacks', name: 'Jumping Jacks / Brisk March', cat: 'Cardio', equip: 'None', type: 'time', load: 'bw',
    primary: ['calves'], secondary: ['quads', 'side_delt'], steps: ['2–3 minutes to raise body temperature.'], tips: [], mistakes: [], alts: []
  },

  // ================================================================ GYM — barbells, machines, cables
  {
    id: 'bb_bench', name: 'Barbell Bench Press', cat: 'Chest', equip: 'Barbell + bench (rack)', type: 'reps', load: 'bb', compound: true, gym: true,
    primary: ['chest'], secondary: ['front_delt', 'triceps'],
    steps: ['Lie with eyes under the bar, feet flat, shoulder blades pinched back and down.', 'Grip a little wider than shoulder width, unrack with straight arms.', 'Lower to the lower chest with elbows ~45–70° from your body, forearms vertical.', 'Press up and slightly back toward the rack.'],
    tips: ['Use safety pins/arms set just below chest height, or a spotter.', 'Keep your butt on the bench and a slight upper-back arch.'],
    mistakes: ['Bouncing off the chest.', 'Elbows flared to 90°.', 'Wrists bent back — keep the bar over the forearm.'],
    alts: ['db_bench', 'machine_chest_press', 'pushup']
  },
  {
    id: 'machine_chest_press', name: 'Machine Chest Press', cat: 'Chest', equip: 'Chest-press machine', type: 'reps', load: 'machine', compound: true, gym: true,
    primary: ['chest'], secondary: ['front_delt', 'triceps'],
    steps: ['Set the seat so the handles line up with mid-chest.', 'Shoulder blades back against the pad, feet flat.', 'Press forward to almost straight arms.', 'Return slowly until you feel a stretch across the chest.'],
    tips: ['Great to push close to failure safely.', '2–3 s on the way back.'], mistakes: ['Seat too high (turns into a shoulder press).', 'Shoulders rolling forward at the end.'],
    alts: ['bb_bench', 'db_bench']
  },
  {
    id: 'cable_fly', name: 'Cable Fly', cat: 'Chest', equip: 'Cable station', type: 'reps', load: 'machine', gym: true,
    primary: ['chest'], secondary: ['front_delt'],
    steps: ['Set both pulleys around shoulder height, step forward into a split stance.', 'Soft bend in the elbows, arms open wide with a chest stretch.', 'Hug the handles together in front of your chest.', 'Open back slowly under control.'],
    tips: ['Keep the elbow angle fixed — it\'s a hug, not a press.'], mistakes: ['Going too heavy and turning it into a press.'],
    alts: ['db_fly']
  },
  {
    id: 'lat_pulldown', name: 'Lat Pulldown', cat: 'Back', equip: 'Lat-pulldown machine', type: 'reps', load: 'machine', compound: true, gym: true,
    primary: ['lats'], secondary: ['biceps', 'upper_back', 'rear_delt'],
    steps: ['Thighs locked under the pad, grip a bit wider than shoulders.', 'Lean back slightly, chest up.', 'Pull the bar to the upper chest by driving elbows down to your sides.', 'Let it rise slowly until arms are straight and lats stretch.'],
    tips: ['Think "elbows to back pockets".', 'Builds strength toward your first pull-up.'],
    mistakes: ['Pulling behind the neck.', 'Swinging the torso to move the weight.'],
    alts: ['pullup', 'band_pulldown']
  },
  {
    id: 'cable_row', name: 'Seated Cable Row', cat: 'Back', equip: 'Cable row station', type: 'reps', load: 'machine', compound: true, gym: true,
    primary: ['upper_back', 'lats'], secondary: ['biceps', 'rear_delt'],
    steps: ['Sit tall, feet on the platform, knees soft.', 'Start with arms long and shoulder blades stretched forward.', 'Row the handle to your lower ribs, squeezing shoulder blades together.', 'Return slowly without rounding your back.'],
    tips: ['Pause 1 s at the squeeze.'], mistakes: ['Rocking back and forth.', 'Shrugging the shoulders up.'],
    alts: ['one_arm_row', 'band_row']
  },
  {
    id: 'tbar_row', name: 'Chest-Supported T-Bar Row', cat: 'Back', equip: 'T-bar / chest-supported row machine', type: 'reps', load: 'machine', compound: true, gym: true,
    primary: ['upper_back', 'lats'], secondary: ['rear_delt', 'biceps'],
    steps: ['Lie chest-down on the pad, grab the handles.', 'Row the weight up, driving elbows back.', 'Squeeze the shoulder blades together at the top.', 'Lower to a full stretch.'],
    tips: ['The chest pad takes the lower back out of it — good on leg-heavy weeks.'], mistakes: ['Lifting the chest off the pad.'],
    alts: ['cs_db_row', 'cable_row']
  },
  {
    id: 'machine_shoulder_press', name: 'Machine Shoulder Press', cat: 'Shoulders', equip: 'Shoulder-press machine', type: 'reps', load: 'machine', compound: true, gym: true,
    primary: ['front_delt'], secondary: ['side_delt', 'triceps'],
    steps: ['Set the seat so handles are at shoulder height.', 'Back against the pad, core braced.', 'Press up to nearly straight arms.', 'Lower under control to shoulder level.'],
    tips: ['Easier to train hard and safely than free weights.'], mistakes: ['Arching off the backrest.'],
    alts: ['db_shoulder_press', 'arnold_press']
  },
  {
    id: 'cable_lateral_raise', name: 'Cable Lateral Raise', cat: 'Shoulders', equip: 'Cable station', type: 'reps', load: 'machine', gym: true, perSide: true,
    primary: ['side_delt'], secondary: ['traps'],
    steps: ['Stand side-on to a low pulley, handle in the far hand.', 'Raise the arm out to the side to shoulder height, elbow soft.', 'Lower slowly.'],
    tips: ['The cable keeps tension at the bottom, where dumbbells go slack.'], mistakes: ['Shrugging.', 'Swinging.'],
    alts: ['lateral_raise', 'band_lateral_raise']
  },
  {
    id: 'cable_face_pull', name: 'Cable Face Pull', cat: 'Shoulders', equip: 'Cable + rope', type: 'reps', load: 'machine', gym: true,
    primary: ['rear_delt', 'upper_back'], secondary: ['traps'],
    steps: ['Rope at upper-chest to face height, thumbs toward you.', 'Pull toward your face, spreading the rope apart.', 'Finish with hands beside your ears, elbows high.', 'Return slowly.'],
    tips: ['Light and strict — this is for shoulder health and posture.'], mistakes: ['Leaning back to heave the weight.'],
    alts: ['band_face_pull', 'rear_delt_fly']
  },
  {
    id: 'bb_curl', name: 'Barbell / EZ-Bar Curl', cat: 'Arms', equip: 'Barbell or EZ bar', type: 'reps', load: 'bb', gym: true,
    primary: ['biceps'], secondary: ['forearms'],
    steps: ['Stand tall, shoulder-width underhand grip.', 'Elbows pinned to your sides.', 'Curl up until forearms are vertical.', 'Lower slowly to straight arms.'],
    tips: ['An EZ bar is kinder to the wrists.'], mistakes: ['Swinging with the hips.', 'Elbows drifting forward.'],
    alts: ['db_curl', 'band_curl']
  },
  {
    id: 'cable_pushdown', name: 'Cable Triceps Pushdown', cat: 'Arms', equip: 'Cable + rope', type: 'reps', load: 'machine', gym: true,
    primary: ['triceps'], secondary: [],
    steps: ['Rope on a high pulley, elbows tucked at your sides.', 'Push down until arms are straight, spreading the rope at the bottom.', 'Let the forearms come up to just above parallel.'],
    tips: ['Only the forearms move.'], mistakes: ['Elbows flaring or drifting forward.', 'Leaning over the weight.'],
    alts: ['band_pushdown', 'oh_tri_ext']
  },
  {
    id: 'cable_oh_ext', name: 'Overhead Cable Triceps Extension', cat: 'Arms', equip: 'Cable + rope', type: 'reps', load: 'machine', gym: true,
    primary: ['triceps'], secondary: [],
    steps: ['Face away from a pulley, rope behind your head, elbows pointing forward.', 'Extend the arms forward and up.', 'Return slowly to a deep stretch.'],
    tips: ['The stretched position trains the long head of the triceps.'], mistakes: ['Elbows flaring out wide.'],
    alts: ['oh_tri_ext', 'skull_crusher']
  },
  {
    id: 'bb_squat', name: 'Barbell Back Squat', cat: 'Legs', equip: 'Barbell + squat rack', type: 'reps', load: 'bb', compound: true, gym: true,
    primary: ['quads', 'glutes'], secondary: ['adductors', 'lower_back', 'abs'],
    steps: ['Bar on your upper back (traps), hands just outside shoulders, step back from the rack.', 'Feet about shoulder width, toes slightly out. Brace your core.', 'Sit down and between your heels, knees tracking over toes, to at least thigh-parallel.', 'Drive up through the whole foot, chest up.'],
    tips: ['Set safety bars just below your bottom position.', 'Big breath and brace before every rep.'],
    mistakes: ['Knees caving in.', 'Heels lifting.', 'Rounding the lower back at the bottom.'],
    alts: ['goblet_squat', 'leg_press']
  },
  {
    id: 'leg_press', name: 'Leg Press', cat: 'Legs', equip: 'Leg-press machine', type: 'reps', load: 'machine', compound: true, gym: true,
    primary: ['quads', 'glutes'], secondary: ['adductors', 'hamstrings'],
    steps: ['Back and hips flat on the pad, feet shoulder-width mid-platform.', 'Release the safeties and lower until knees reach ~90° or just past.', 'Press back up without locking the knees hard.'],
    tips: ['Feet higher = more glutes/hamstrings; lower = more quads.'], mistakes: ['Lowering so far your hips roll off the pad.', 'Locking out knees.'],
    alts: ['bb_squat', 'goblet_squat']
  },
  {
    id: 'leg_extension', name: 'Leg Extension', cat: 'Legs', equip: 'Leg-extension machine', type: 'reps', load: 'machine', gym: true,
    primary: ['quads'], secondary: [],
    steps: ['Knees lined up with the machine pivot, pad on lower shins.', 'Straighten the legs fully and squeeze.', 'Lower slowly.'],
    tips: ['Pause 1 s at the top.'], mistakes: ['Kicking the weight up with momentum.'],
    alts: ['bulgarian_split_squat']
  },
  {
    id: 'leg_curl', name: 'Seated Leg Curl', cat: 'Legs', equip: 'Leg-curl machine', type: 'reps', load: 'machine', gym: true,
    primary: ['hamstrings'], secondary: ['calves'],
    steps: ['Knees lined up with the pivot, thigh pad locked down.', 'Curl your heels down and back as far as you can.', 'Return slowly to straight legs.'],
    tips: ['Seated curls train the hamstrings at long length — slightly better for growth than lying curls.'], mistakes: ['Hips lifting off the seat.'],
    alts: ['single_leg_rdl', 'db_rdl']
  },
  {
    id: 'bb_rdl', name: 'Barbell Romanian Deadlift', cat: 'Legs', equip: 'Barbell', type: 'reps', load: 'bb', compound: true, gym: true,
    primary: ['hamstrings', 'glutes'], secondary: ['lower_back', 'forearms'],
    steps: ['Stand with the bar at your hips, shoulder-width grip, knees soft.', 'Push hips back, sliding the bar down your thighs with a flat back.', 'Go until you feel a strong hamstring stretch (usually just below the knee).', 'Drive hips forward to stand tall.'],
    tips: ['Keep the bar touching your legs the whole time.'], mistakes: ['Rounding the back.', 'Squatting the weight down instead of hinging.'],
    alts: ['db_rdl', 'single_leg_rdl']
  },
  {
    id: 'bb_hip_thrust', name: 'Barbell Hip Thrust', cat: 'Legs', equip: 'Barbell + bench + pad', type: 'reps', load: 'bb', compound: true, gym: true,
    primary: ['glutes'], secondary: ['hamstrings', 'quads'],
    steps: ['Upper back on a bench, padded bar over your hip crease, feet flat.', 'Tuck the chin and ribs down.', 'Drive through the heels to lift hips until your torso is level with the floor.', 'Squeeze the glutes 1 s, lower under control.'],
    tips: ['Shins vertical at the top.', 'Many gyms have a hip-thrust machine — same movement.'], mistakes: ['Arching the lower back at the top instead of squeezing glutes.'],
    alts: ['db_hip_thrust', 'glute_bridge']
  },
  {
    id: 'hip_abduction', name: 'Hip Abduction Machine', cat: 'Legs', equip: 'Abductor machine', type: 'reps', load: 'machine', gym: true,
    primary: ['glutes'], secondary: [],
    steps: ['Sit with pads on the outside of your knees.', 'Push the knees apart as wide as you can.', 'Return slowly without letting the stack touch.'],
    tips: ['Leaning slightly forward targets the upper glutes (glute medius) more.'], mistakes: ['Letting the weight slam back.'],
    alts: ['band_walk']
  },
  {
    id: 'cable_kickback', name: 'Cable Glute Kickback', cat: 'Legs', equip: 'Cable + ankle strap', type: 'reps', load: 'machine', gym: true, perSide: true,
    primary: ['glutes'], secondary: ['hamstrings'],
    steps: ['Ankle strap on, face the low pulley holding the frame.', 'Kick the leg back and slightly out, squeezing the glute.', 'Return slowly without arching the lower back.'],
    tips: ['Small, controlled range beats big swinging kicks.'], mistakes: ['Arching the lower back to get the leg higher.'],
    alts: ['glute_kickback']
  },
  {
    id: 'machine_calf_raise', name: 'Standing Calf Raise (Machine)', cat: 'Legs', equip: 'Calf-raise machine / Smith machine', type: 'reps', load: 'machine', gym: true,
    primary: ['calves'], secondary: [],
    steps: ['Balls of the feet on the edge, pads on your shoulders.', 'Lower heels to a deep stretch, pause 1 s.', 'Rise as high as possible.'],
    tips: ['The pause at the bottom matters most.'], mistakes: ['Bouncing.'],
    alts: ['calf_raise']
  },
  {
    id: 'cable_crunch', name: 'Cable Crunch', cat: 'Core', equip: 'Cable + rope', type: 'reps', load: 'machine', gym: true,
    primary: ['abs'], secondary: ['obliques'],
    steps: ['Kneel facing a high pulley, rope held beside your head.', 'Crunch down by curling your ribs toward your hips.', 'Return slowly until your abs stretch.'],
    tips: ['Hips stay still — the spine does the moving.'], mistakes: ['Sitting back onto the heels to pull the weight.'],
    alts: ['weighted_crunch', 'reverse_crunch']
  },
  // ---------------------------------------------------------------- glute / bodyweight additions (any setting)
  {
    id: 'glute_kickback', name: 'Glute Kickback (Bodyweight)', cat: 'Legs', equip: 'Mat (optional ankle weight or band)', type: 'reps', load: 'bw', perSide: true,
    primary: ['glutes'], secondary: ['hamstrings'],
    steps: ['On hands and knees, back flat.', 'Keeping the knee bent at 90°, push the foot up toward the ceiling.', 'Squeeze the glute at the top, lower slowly.'],
    tips: ['Add a band around the thighs or an ankle weight to progress.'], mistakes: ['Arching the lower back.'],
    alts: ['cable_kickback', 'glute_bridge']
  },
  {
    id: 'band_walk', name: 'Banded Lateral Walk', cat: 'Legs', equip: 'Mini band', type: 'reps', load: 'band', perSide: true,
    primary: ['glutes'], secondary: ['adductors'],
    steps: ['Mini band just above the knees or around the ankles.', 'Half-squat, chest up.', 'Step sideways, keeping tension on the band — don\'t let the feet come together.', 'Count steps each direction.'],
    tips: ['Targets the side of the glutes (glute medius) — good for knee and hip stability.'], mistakes: ['Standing up tall between steps.'],
    alts: ['hip_abduction']
  },
  {
    id: 'pike_pushup', name: 'Pike Push-up', cat: 'Shoulders', equip: 'Bodyweight', type: 'reps', load: 'bw', compound: true,
    primary: ['front_delt'], secondary: ['triceps', 'side_delt'],
    steps: ['Start in a push-up position, walk your feet in so hips are high (upside-down V).', 'Bend the elbows to lower the top of your head toward the floor in front of your hands.', 'Press back up.'],
    tips: ['Feet on a bench makes it harder.'], mistakes: ['Letting the hips drop into a normal push-up.'],
    alts: ['db_shoulder_press']
  }
];

export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

export const MUSCLE_LABEL = {
  chest: 'Chest', front_delt: 'Front delts', side_delt: 'Side delts', rear_delt: 'Rear delts', biceps: 'Biceps',
  triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques', quads: 'Quads', hamstrings: 'Hamstrings',
  glutes: 'Glutes', calves: 'Calves', lats: 'Lats', traps: 'Traps', upper_back: 'Upper back', lower_back: 'Lower back',
  adductors: 'Adductors', hip_flexors: 'Hip flexors'
};

export const CATEGORIES = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio', 'Mobility'];
