<p align="center">
  <b>Overview</b> ·
  <a href="#features">Features</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#install">Install</a> ·
  <a href="FUTURE_UPDATES.md">Future updates</a> ·
  <a href="#license">License</a>
</p>

# Recomp

> [!TIP]
> **Coming next: Food photos.** Take a photo of your plate when eating out and get grams per food, with no kitchen scale. A working prototype is built and the weight model is in training. See **[Future updates →](FUTURE_UPDATES.md)**

**A self-hosted fitness coach for body recomposition: losing fat while keeping or building muscle.**
It plans your training, logs your workouts and meals, and adjusts your calorie targets each week based on how your body actually responds.

Recomp is an installable phone app (PWA) served from your own computer. There's no cloud account and no subscription, and the data stays on your machine.

![Vanilla JS](https://img.shields.io/badge/frontend-vanilla%20JS%2C%20no%20build-f7df1e)
![Python](https://img.shields.io/badge/server-Python%203.9%2B%20stdlib-3776ab)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![PWA](https://img.shields.io/badge/PWA-offline--first-5a0fc8)

<p align="center">
  <img src="docs/screenshots/today.png" width="200" alt="Today: today's session, weekly plan and strength rank">
  <img src="docs/screenshots/workout.png" width="200" alt="Live workout logger with previous numbers, suggestions and rest timer">
  <img src="docs/screenshots/tutorial.png" width="200" alt="Exercise tutorial with photos, muscles and step-by-step form cues">
  <img src="docs/screenshots/food.png" width="200" alt="Nutrition: calories, macros and vitamins and minerals">
</p>
<p align="center">
  <img src="docs/screenshots/progress.png" width="200" alt="Progress: 7-day average weight trend with goal ETA">
  <img src="docs/screenshots/diet.png" width="200" alt="Auto diet: weekly calorie update with the reasoning shown">
  <img src="docs/screenshots/rank.png" width="200" alt="Ranked: strength rank per muscle group">
  <img src="docs/screenshots/setup.png" width="200" alt="Setup wizard">
</p>

<sub>Screenshots use a demo account with generated data.</sub>

---

## Features

### Training
- **Programmes for your equipment and goal:** gym, home dumbbells or bodyweight and bands, each with a balanced, lower-body or upper-body focus. You can change any day of the weekly plan.
- **Live workout logger:**
  - shows your previous numbers and suggests the next weight (double progression);
  - rest timer with sound and vibration;
  - warm-up checklist, drop sets and automatic PR detection.
- **82-exercise library** with tutorials: start and finish photos, step-by-step form cues, common mistakes, a muscle map and a link to videos.
- **History you can fix:** edit any past workout (weights, reps, sets, exercises, date). PRs and ranks are recalculated.

### Nutrition
- **Meal calculator:** search an ingredient and type the grams. You get calories, macros, fibre, sugar, sodium and 13 vitamins and minerals, each against your personal daily need.
- **7,283-food database** from USDA FoodData Central. It works offline once loaded.
- **Also included:**
  - ~170 everyday foods;
  - Malaysian hawker dishes;
  - packaged-food search through Open Food Facts;
  - a barcode scanner;
  - saved meals and custom foods from nutrition labels.

### Coaching that adapts
- **Setup wizard:** a 5-step questionnaire (body, job, training, sports, goal) that works out your calorie, macro, water, sleep and step targets. Every formula is shown with its source.
- **Auto diet** (weekly):
  - **Learns your real maintenance calories:** compares the food you logged with your weight trend (energy balance).
  - **Weighs that against the formula** according to how complete your logs are, and changes calories by at most ±150 kcal a week.
  - **Diet breaks:** schedules them after long cuts.
  - **Slows the cut** if your lifts start dropping.
  - **Explains itself:** every change shows its reasoning and can be undone.
- **Monthly check-in:** re-asks the setup questions plus hunger, energy and recovery. It can suggest a deload week, shorter sessions or a programme switch.

### Progress
- 7-day average weight trend with a goal ETA, plus waist, strength (estimated 1RM) and progress-photo history.
- **Ranked:** a strength rank per muscle group (Iron → Champion). Your lifts are compared with population standards for your sex, bodyweight and age, and the rank decays if you stop training.

### Multi-user
- **No usernames or passwords:** each person gets a private link with a secret key, and the owner can invite people from inside the app.
- **Works offline:** everything saves on the phone first, then syncs to the computer, which keeps 60 days of daily backups.

---

## How it works

```mermaid
flowchart LR
  P["Phone or browser<br/>installable PWA<br/>localStorage + service worker"]
  S["server.py<br/>Python standard library"]
  D[("data/users/&lt;id&gt;/<br/>state.json · backups · photos")]
  T["ngrok / Cloudflare tunnel<br/>(optional)"]
  P -- "home Wi-Fi: REST /api/*" --> S
  P -. "anywhere: HTTPS" .-> T --> S
  S --> D
```

| Layer | What it uses |
|---|---|
| Front end | Vanilla JavaScript ES modules with no framework and no build step. Hash routing, a small view/action system (`core.js`), and hand-written CSS with light and dark themes. |
| Offline | A service worker caches the app shell, exercise photos and the 1.5 MB food database (sent pre-gzipped, 445 KB). The app works fully without a connection. |
| Sync | Local-first: state lives in `localStorage` and is pushed to the server after edits. Each save is stamped with `updatedAt`, and the server rejects stale writes with `409` so an old device can't overwrite newer data. |
| Server | One Python file using only the standard library: a threaded HTTP server, JSON storage with atomic writes and daily backups, and a per-account API. |
| Security | Each private link carries a 144-bit random key, checked in constant time (`hmac.compare_digest`). Keys are masked in logs, and the server sends `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` and `nosniff`. Only the owner can invite. "Local network" trust is refused for requests that arrive through a tunnel. |
| HTTPS at home | The server creates its own certificate authority and issues a certificate for the computer's network addresses (needs `openssl`). Phones that trust that CA can install the app and use the camera over home Wi-Fi. |
| Data pipelines | `tools/build_usda.py` turns the USDA SR Legacy CSVs into the compact food database. `tools/build_standards.py` builds the strength standards table. |

### The science behind the numbers
| What | Method |
|---|---|
| Basal metabolic rate (BMR) | Mifflin-St Jeor, or Katch-McArdle when body fat % is known |
| Daily activity | FAO/WHO/UNU physical activity levels, plus exercise from the 2024 Adult Compendium of Physical Activities (MET values) |
| Protein, fat, fibre, sodium | ISSN protein ranges by training and goal; AMDR for fat; dietary guidelines for fibre and sodium |
| Vitamins and minerals | NIH Office of Dietary Supplements RDA/AI, by age group and sex |
| Adaptive maintenance | Energy balance: intake − weight trend × 7,700 kcal/kg (Hall 2011; de Jonge 2007) |
| Diet breaks, reverse diet | Byrne 2018; Peos 2021; Trexler 2014 |
| Estimated 1RM | Epley formula, counting the first 10 reps only (Reynolds 2006) |
| Strength levels | Population standards: Beginner → Elite = stronger than 5 / 20 / 50 / 80 / 95 % of lifters |

The app lists every source with its citation under Profile → Sources.

---

## Install

You need **Python 3.9 or newer**. Nothing else is required: there are no packages to install.

### Windows
1. Download the project: **Code → Download ZIP**, then extract it, or use `git clone`.
2. Double-click **`install.bat`**. It will:
   - find Python, and offer to install it with `winget` if it's missing;
   - ask your name and create your account;
   - add a **Recomp** shortcut to your desktop;
   - optionally start Recomp in the background every time you log in;
   - open the app in your browser.
3. Next time, use the desktop shortcut or `run.bat`.

If Windows Firewall asks, allow Python on **Private networks** so your phone can connect over home Wi-Fi.

### macOS and Linux
```bash
git clone https://github.com/L3us00/personal-fitness-app.git recomp
cd recomp
./install.sh          # checks Python, creates your account, optional auto-start (Linux), opens the app
./run.sh              # next time
```

### Manual (any OS)
```bash
python3 server.py --create-account "Your Name" --admin   # once
python3 server.py --open                                 # start, and open the browser
```
On Windows, type `py` instead of `python3`.

### Commands
| Command | What it does |
|---|---|
| `python3 server.py --open` | Start the server and open the app |
| `python3 server.py --links` | Print everyone's private links (also saved in `data/links.txt`) |
| `python3 server.py --create-account "Name"` | Add an account (add `--admin` to make it the owner) |
| `python3 server.py --no-tunnel` | Start without the internet tunnel |
| `python3 tools/setup_tunnel.py` | Set up access from anywhere (see below) |
| `scripts/restart.sh` | Restart in the background (Linux/macOS) |
| `scripts/autostart_linux.sh` | Start automatically at login (Linux, systemd user service) |

Ports default to 8080 (HTTP) and 8443 (HTTPS). Change them with `--http-port` / `--https-port` or the `RECOMP_HTTP_PORT` / `RECOMP_HTTPS_PORT` environment variables.

---

## Use it on your phone

1. Open your **private link** from `data/links.txt` on your phone: the *Home Wi-Fi* line, or the *Anywhere* line if you set up a tunnel.
2. Add it to your home screen:
   - **Android (Chrome):** ⋮ → *Install app*.
   - **iPhone (Safari):** Share → *Add to Home Screen*.
3. **Invite someone:** More → *Invite people* → type a name → send them their link. They land in their own private account, with no sign-up.

Keep links private: the link is the password.

### Use it from anywhere (optional)
By default Recomp works on your home network. To reach it over mobile data or other Wi-Fi with real HTTPS, use a free tunnel:

```bash
# ngrok: free permanent address (sign up at ngrok.com, copy your authtoken, claim a free domain)
python3 tools/setup_tunnel.py ngrok <authtoken> <your-name.ngrok-free.app>

# or a Cloudflare quick tunnel: no account, but the address changes on every restart
python3 tools/setup_tunnel.py cloudflare
```
The tool downloads the official tunnel program into `bin/` and saves `tunnel.json`. Restart Recomp and the *Anywhere* links appear in `data/links.txt`. The computer has to stay on for the app to sync, but the phone keeps working offline in the meantime.

---

## Project structure

```
├── install.bat / install.sh   one-step installers (Windows / macOS & Linux)
├── run.bat / run.sh           start Recomp and open it
├── server.py                  HTTP server, accounts, sync API, local HTTPS, tunnel manager
├── public/                    the app (served as-is, no build step)
│   ├── index.html, sw.js      app shell and service worker
│   ├── css/app.css
│   ├── js/
│   │   ├── core.js, ui.js, store.js           routing, UI helpers, local-first state and sync
│   │   ├── energy.js, nutrients.js            calorie, macro and micronutrient engine
│   │   ├── diet.js                            Auto diet (adaptive weekly targets)
│   │   ├── programmes.js, rank.js             programme generator, strength ranking
│   │   ├── views-*.js                         screens (setup, train, food, progress, diet, rank, recalibrate)
│   │   └── data-*.js                          exercises, foods, programme, strength standards
│   ├── data/usda.json(.gz)    USDA food database
│   └── img/ex/                exercise photos
├── tools/                     data pipelines and the tunnel setup tool
├── scripts/                   restart and auto-start helpers (Linux/macOS)
├── hosted/                    alternative entry page for running without server.py (the host page provides storage)
└── docs/screenshots/
```

Runtime files, which git ignores: `data/` holds accounts, state, backups and photos; `certs/` holds the local HTTPS certificates; `tunnel.json` holds your tunnel token; and `bin/` holds the downloaded tunnel programs.

---

## Roadmap

**Next: Food photos, grams from a picture** *(in development, working prototype)*. Take one photo of a plate when eating out, with no kitchen scale, and get grams per food. The phone's AR, a printed marker or a bank card provides the scale. You correct the food outlines, and a model estimates the weights.

The full plan, with how it works and both user flows, is in **[Future updates](FUTURE_UPDATES.md)**.

---

## License

**Free for personal and non-commercial use. Commercial use is not allowed.**

Recomp is released under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

You may:
- use, study and modify the code for personal, hobby, research or educational purposes;
- share it, with or without changes, as long as you include the license and the copyright notice.

Without written permission from the author, you may not:
- sell it, or sell access to it;
- offer it as a paid or ad-supported service;
- use it inside a business or for any other commercial purpose.

For commercial licensing, open an issue or contact the author on GitHub.

The license covers Recomp's own code. Third-party content keeps its own terms (see Credits).

## Credits
- **Exercise photos:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain / Unlicense).
- **Nutrient data:** [USDA FoodData Central](https://fdc.nal.usda.gov/), SR Legacy (public domain). Packaged foods from [Open Food Facts](https://world.openfoodfacts.org/).
- **Strength standards:** [Strength Level](https://strengthlevel.com/strength-standards).

Recomp is a hobby project for personal use. It isn't medical advice: talk to a doctor or dietitian before making big changes to your diet or training.
