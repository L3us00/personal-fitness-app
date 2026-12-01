# Recomp — your body recomposition app

A mobile web app built from `body_recomposition_programme.md`, hosted on this PC, installable on your phone.

## Start it

```bash
./setup_internet.sh        # one time: turns on access from anywhere and prints your links
./install_service.sh       # recommended: start automatically every time you log in
./start.sh                 # or run it by hand (Ctrl+C to stop)
./restart.sh               # restart server + tunnel in the background
python3 server.py --links  # show everyone's personal links (also saved in data/links.txt)
```

## Use it from anywhere (any Wi-Fi, mobile data)

Recomp is online through **ngrok** at the permanent address **https://outpour-emcee-flight.ngrok-free.dev**.

- **Config:** saved in `tunnel.json`, which contains your ngrok token, so keep it private. The server starts ngrok automatically.
- **Your link:** `https://outpour-emcee-flight.ngrok-free.dev/?u=liew-zi-yi&k=<your key>`. Run `python3 server.py --links` to see it.
- **First visit:** ngrok's free plan shows a "You are about to visit…" notice once per phone. Tap **Visit Site**.
- **The link is the password:** without the secret `k=` part, no data is served.
- **Inviting people:** More → **Invite people** → type a name → send them the link.
  - They tap it and land in their own private account, with no sign-up or install.
  - Only you (the owner) can invite.
- **Uptime:** the PC must be on and running Recomp. After a reboot, run `./restart.sh`, or run `./install_service.sh` once so it starts automatically.
- **If you change networks:** Cloudflare doesn't work on this network (port 7844 is blocked), but `./setup_internet.sh` is there if you move.

## Install on your phone

1. Open your personal **internet** link in Chrome (Android) or Safari (iPhone). No certificate is needed. Tap *Visit Site* on ngrok's one-time notice.
2. **Android:** ⋮ → *Install app*. **iPhone:** Share → *Add to Home Screen*.

Home Wi-Fi only (optional): `https://192.168.0.189:8443` also works, but needs the PC's certificate.

- Download it from `http://192.168.0.189:8080/ca.crt` and install it as a CA certificate.
- If the phone can't connect at home, run `sudo ufw allow 8080,8443/tcp`.

## What's inside

- **Profile setup (first open):** a new account opens a 5-step setup — you (sex, age, height, weight, optional body-fat %, pregnancy/breastfeeding), job / daily routine, weight training and sports (frequency, length, effort), target weight and pace — then shows your plan with the full working. Existing accounts get a "Personalise" card on Today. Edit any time: More → Profile → Edit.
  - BMR: Mifflin-St Jeor (Katch-McArdle if body fat is entered). Daily life: FAO/WHO/UNU activity levels. Exercise: (MET − 1) × kg × hours from the 2024 Adult Compendium of Physical Activities.
  - Goal: you pick the target weight; pace is a % of body weight per week (loss 0.25–0.75 %, gain 0.15–0.5 %), 7,700 kcal per kg, never below 1,200 / 1,500 kcal (NIH).
  - Protein 1.0–2.0 g/kg depending on training and goal (ISSN), fat 25 % (AMDR 20–35 %), carbs the rest, fibre 14 g/1,000 kcal, sugars < 10 %, sodium < 2,300 mg, water (NASEM + exercise), sleep (AASM), steps (Paluch 2022). Vitamins & minerals by age group and sex (NIH ODS).
  - The engine is `public/js/energy.js`; sources are listed in the app (Profile → Sources).
- **Today:** today's session from your weekly plan, calories and macros, water, steps, sleep, weight, a weekly habit checklist, and reminders for waist and photos.
- **Recalibrate (monthly check-in):** More → Recalibrate, the Profile page, a Today reminder every 4 weeks, or the Progress coach. Re-asks the setup questions (weight, waist, age, job, training, sports, equipment, focus, goal) plus how it went (hunger, energy, how workouts felt, recovery, sleep, calorie adherence). Then:
  - Food: learns your real maintenance from the last 28 days (average intake − weight change × 7,700 kcal/kg; needs 10+ logged days and 2+ weeks of weigh-ins), blends it with the formula by how complete your logs are, and stores it as a personal correction. Very hungry / low energy on a cut steps the pace down.
  - Training: suggests a deload week (half the sets, ~10 % lighter; Bell et al. 2023) when training feels too hard, soreness lingers or lifts drop; shorter sessions when workouts are being missed; +1 set on main lifts when it feels easy; or a programme switch. Each suggestion can be unticked before applying.
  - Every check-in is saved in `calibrations` (answers, weight, waist, targets). Code: `public/js/views-recal.js`.
- **Train:**
  - **Programme by equipment and focus** (setup wizard, or Train → Workouts → Change): Gym (barbells, machines, cables), Home dumbbells (the original programme), or Bodyweight & bands × Balanced / Glutes, legs & back / Upper body. Generated in `public/js/programmes.js`; home + balanced is exactly the original programme. Changing it replaces workouts A–C (history kept, one-step undo).
  - Sex-based defaults, from research: the focus starts at the most common choice (women: glutes, legs & back; men: upper body — Nuzzo 2023; StrengthLog data from 500k+ users shows women do 43 % more glute and 28 % more thigh work than men, about equal back work, and far less chest/arms) and women's rest timers start shorter (90 s / 60 s; Hunter 2024). Muscle growth itself is the same for both sexes (Roberts 2020 meta-analysis), so the user can pick any focus.
  - Progression jumps per load type: dumbbell (setting), barbell 2.5 kg, machine/cable 5 kg (Settings).
  - Weekly planner where you can change any single day.
  - Workouts A/B/C plus a recovery session, all editable.
  - 80+ exercise library (home and gym) with **Tutorial** buttons: looping start/finish photos, steps, tips, mistakes, muscle map and a video link.
  - Live workout logger: warm-up checklist, previous numbers, double-progression weight suggestions, rest timer with sound and vibration, PR detection. Every set has its own weight, and **↘ Drop set** adds lighter continuations to the last finished set (stored as `drops: [{w, r}]`). Drops count toward volume but not toward 1RM, PRs or rank.
  - History, and weekly sets per muscle. **Edit a past workout** (session → Edit, or "Wrong? Edit" in Ranked): fix weights/reps, add/remove sets, change an exercise to any other, add/remove exercises, change the date — with a live rank preview; PRs and rank are recalculated on save.
- **Food — meal calculator:**
  - Tap **+** on a meal, search an ingredient (e.g. "chicken breast"), add it, type its weight in grams. Calories, macros, fibre, sugar, saturated fat, cholesterol, sodium and 13 vitamins & minerals are calculated live, with % of your daily need.
  - Nutrient data comes from **USDA FoodData Central** (U.S. Dept. of Agriculture, SR Legacy): ~170 everyday foods with friendly names, plus the full 7,000-food database (works offline once loaded). Tap an ingredient to see every nutrient and its FDC source link.
  - Daily needs: NIH Office of Dietary Supplements RDA/AI for your age group and sex (from your profile).
  - Malaysian hawker dishes and drinks are per-plate estimates (macros only).
  - Load a programme or saved meal into the calculator and adjust the weights; save any meal you build.
  - Food log shows a daily **Vitamins & minerals** card with your lowest nutrients and foods that fix them.
  - Also: quick add, create food from a label, Open Food Facts packaged-food search, barcode scanner (needs HTTPS), water.
  - Rebuild the database: download the SR Legacy CSV from https://fdc.nal.usda.gov/download-datasets and run `python3 tools/build_usda.py <folder>`.
- **Auto diet (More → Auto diet; also on Today, Food and Progress):** the food plan updates itself.
  - **Weekly:** looks at the last 21 days.
    - With 10+ days of food logs it learns your real maintenance: average intake − weight trend × 7,700 kcal/kg ÷ 7 (energy balance; de Jonge 2007, Hall 2011). It's blended with the formula by how complete your logs are, and smoothed week to week. Logs that can't be real (e.g. far below the formula) are ignored.
    - With thin logs it uses the scale alone and moves half-way.
    - Calories then follow your pace, at most ±150 kcal a week. Protein follows your current weight. No changes in the first 14 days.
  - **Training:** on a cut, 2+ lifts dropping while weight falls on plan or faster slows the pace a step (Helms 2014). Dropping lifts with slow weight loss blocks further cuts. On a gain, stalled lifts don't get more food.
  - **Diet breaks:** after 6 / 8 / 12 weeks of cutting (Faster / Steady / Recomp pace), 7 days at maintenance (Byrne 2018; Peos 2021). Skipped when the goal is ≤ 2 weeks away.
  - **Long term:** reaching the goal moves you to maintenance in 150 kcal steps for 8 weeks (Trexler 2014). The page also shows a 12-month phase projection and a yearly review (weight, waist, strength RP, workouts, food logging).
  - **Modes:** Auto (default; every change can be undone), Ask me (waits for Apply), Off.
  - The monthly check-in (Recalibrate) still does the deeper review and restarts the weekly clock.
  - Code: `public/js/diet.js` (engine), `public/js/views-diet.js` (screens); state in `diet` (log, breaks, phase, mode).
- **Ranked (strength score):** Progress → Strength, the Today card, More → Ranked, and a "+RP this session" card after every workout.
  - Every ticked set → estimated 1RM (Epley; only the first 10 reps count — Reynolds 2006), or max reps for bodyweight moves (added weight converted to extra reps; push-up = 64 % of bodyweight).
  - Compared with **Strength Level's standards for the same exercise**, your sex, bodyweight on that day and age (millions of logged lifts): Beginner / Novice / Intermediate / Advanced / Elite = stronger than 5 / 20 / 50 / 80 / 95 % of their lifters = 500 / 1000 / 1500 / 2000 / 2500 RP.
  - Tiers Iron → Bronze → Silver → Gold → Platinum → Diamond → Champion (3000+), divisions IV–I of 125 RP.
  - Six groups: chest, back, shoulders, arms, legs, glutes & hams. Each takes its best exercise; arms = average of best biceps and best triceps lift; overall = average of all six, with unranked groups counted as 0.
  - Decay: after 21 days without a lift, its credit drops 2.5 % a week (to 70 % at most; Bosquet 2013).
  - Dumbbell weight = one dumbbell. Band, timed and core moves aren't ranked.
  - Code: `public/js/rank.js` (engine), `public/js/views-rank.js` (screens). Data: `public/js/data-standards.js`, rebuilt with `python3 tools/build_standards.py`.
- **Progress:**
  - 7-day average weight trend with goal ETA.
  - **Auto diet** status card (replaces the old calorie coach).
  - Waist, strength trends (estimated 1RM), 14-day nutrition, and progress photos stored on the PC.
- **More:** profile and targets (calorie breakdown, editable targets, recalculate), schedule, programme guide, settings (rest times, dumbbell jump, theme), export/import.

## Your data

- Saved on the phone first, so it works offline, then synced to `data/state.json` on this PC.
- One backup per day is kept in `data/backups/` (last 60).
- Progress photos live in `data/photos/`.

Exercise photos: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain / Unlicense).
