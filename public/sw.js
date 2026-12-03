// Service worker: offline app shell + exercise photos. API calls always go to the network.
const VERSION = 'recomp-v19';
const SHELL = ['./', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/core.js', './js/store.js', './js/ui.js', './js/data-plan.js', './js/data-foods.js', './js/data-exercises.js', './js/data-common.js', './js/nutrients.js', './js/energy.js', './js/views-setup.js', './js/programmes.js', './js/views-recal.js',
  './js/rank.js', './js/views-rank.js', './js/data-standards.js', './js/diet.js', './js/views-diet.js',
  './js/views-train.js', './js/views-food.js', './js/views-progress.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './data/usda.json'];
const PHOTOS = ["./img/ex/bb_squat/0.jpg", "./img/ex/bb_squat/1.jpg", "./img/ex/bb_bench/0.jpg", "./img/ex/bb_bench/1.jpg", "./img/ex/bb_rdl/0.jpg", "./img/ex/bb_rdl/1.jpg", "./img/ex/bb_hip_thrust/0.jpg", "./img/ex/bb_hip_thrust/1.jpg", "./img/ex/leg_press/0.jpg", "./img/ex/leg_press/1.jpg", "./img/ex/leg_curl/0.jpg", "./img/ex/leg_curl/1.jpg", "./img/ex/leg_extension/0.jpg", "./img/ex/leg_extension/1.jpg", "./img/ex/lat_pulldown/0.jpg", "./img/ex/lat_pulldown/1.jpg", "./img/ex/cable_row/0.jpg", "./img/ex/cable_row/1.jpg", "./img/ex/tbar_row/0.jpg", "./img/ex/tbar_row/1.jpg", "./img/ex/machine_shoulder_press/0.jpg", "./img/ex/machine_shoulder_press/1.jpg", "./img/ex/machine_chest_press/0.jpg", "./img/ex/machine_chest_press/1.jpg", "./img/ex/cable_fly/0.jpg", "./img/ex/cable_fly/1.jpg", "./img/ex/cable_face_pull/0.jpg", "./img/ex/cable_face_pull/1.jpg", "./img/ex/bb_curl/0.jpg", "./img/ex/bb_curl/1.jpg", "./img/ex/cable_pushdown/0.jpg", "./img/ex/cable_pushdown/1.jpg", "./img/ex/cable_oh_ext/0.jpg", "./img/ex/cable_oh_ext/1.jpg", "./img/ex/cable_crunch/0.jpg", "./img/ex/cable_crunch/1.jpg", "./img/ex/machine_calf_raise/0.jpg", "./img/ex/machine_calf_raise/1.jpg", "./img/ex/hip_abduction/0.jpg", "./img/ex/hip_abduction/1.jpg", "./img/ex/cable_kickback/0.jpg", "./img/ex/cable_kickback/1.jpg", "./img/ex/glute_kickback/0.jpg", "./img/ex/glute_kickback/1.jpg", "./img/ex/band_walk/0.jpg", "./img/ex/band_walk/1.jpg", "./img/ex/cable_lateral_raise/0.jpg", "./img/ex/cable_lateral_raise/1.jpg", "./img/ex/arnold_press/0.jpg", "./img/ex/arnold_press/1.jpg", "./img/ex/band_curl/0.jpg", "./img/ex/band_curl/1.jpg", "./img/ex/band_face_pull/0.jpg", "./img/ex/band_face_pull/1.jpg", "./img/ex/band_lateral_raise/0.jpg", "./img/ex/band_lateral_raise/1.jpg", "./img/ex/band_pull_apart/0.jpg", "./img/ex/band_pull_apart/1.jpg", "./img/ex/band_pulldown/0.jpg", "./img/ex/band_pulldown/1.jpg", "./img/ex/band_pushdown/0.jpg", "./img/ex/band_pushdown/1.jpg", "./img/ex/band_row/0.jpg", "./img/ex/band_row/1.jpg", "./img/ex/brisk_walk/0.jpg", "./img/ex/brisk_walk/1.jpg", "./img/ex/bulgarian_split_squat/0.jpg", "./img/ex/bulgarian_split_squat/1.jpg", "./img/ex/bw_squat/0.jpg", "./img/ex/bw_squat/1.jpg", "./img/ex/calf_raise/0.jpg", "./img/ex/calf_raise/1.jpg", "./img/ex/cat_camel/0.jpg", "./img/ex/cat_camel/1.jpg", "./img/ex/chinup/0.jpg", "./img/ex/chinup/1.jpg", "./img/ex/couch_stretch/0.jpg", "./img/ex/couch_stretch/1.jpg", "./img/ex/cs_db_row/0.jpg", "./img/ex/cs_db_row/1.jpg", "./img/ex/cycling/0.jpg", "./img/ex/cycling/1.jpg", "./img/ex/db_bench/0.jpg", "./img/ex/db_bench/1.jpg", "./img/ex/db_curl/0.jpg", "./img/ex/db_curl/1.jpg", "./img/ex/db_floor_press/0.jpg", "./img/ex/db_floor_press/1.jpg", "./img/ex/db_fly/0.jpg", "./img/ex/db_fly/1.jpg", "./img/ex/db_hip_thrust/0.jpg", "./img/ex/db_hip_thrust/1.jpg", "./img/ex/db_pullover/0.jpg", "./img/ex/db_pullover/1.jpg", "./img/ex/db_rdl/0.jpg", "./img/ex/db_rdl/1.jpg", "./img/ex/db_shoulder_press/0.jpg", "./img/ex/db_shoulder_press/1.jpg", "./img/ex/db_shrug/0.jpg", "./img/ex/db_shrug/1.jpg", "./img/ex/db_step_up/0.jpg", "./img/ex/db_step_up/1.jpg", "./img/ex/dead_bug/0.jpg", "./img/ex/dead_bug/1.jpg", "./img/ex/diamond_pushup/0.jpg", "./img/ex/diamond_pushup/1.jpg", "./img/ex/glute_bridge/0.jpg", "./img/ex/glute_bridge/1.jpg", "./img/ex/goblet_squat/0.jpg", "./img/ex/goblet_squat/1.jpg", "./img/ex/hammer_curl/0.jpg", "./img/ex/hammer_curl/1.jpg", "./img/ex/hanging_knee_raise/0.jpg", "./img/ex/hanging_knee_raise/1.jpg", "./img/ex/incline_curl/0.jpg", "./img/ex/incline_curl/1.jpg", "./img/ex/incline_db_press/0.jpg", "./img/ex/incline_db_press/1.jpg", "./img/ex/jumping_jacks/0.jpg", "./img/ex/jumping_jacks/1.jpg", "./img/ex/lateral_raise/0.jpg", "./img/ex/lateral_raise/1.jpg", "./img/ex/negative_pullup/0.jpg", "./img/ex/negative_pullup/1.jpg", "./img/ex/oh_tri_ext/0.jpg", "./img/ex/oh_tri_ext/1.jpg", "./img/ex/one_arm_row/0.jpg", "./img/ex/one_arm_row/1.jpg", "./img/ex/plank/0.jpg", "./img/ex/plank/1.jpg", "./img/ex/pullup/0.jpg", "./img/ex/pullup/1.jpg", "./img/ex/pushup/0.jpg", "./img/ex/pushup/1.jpg", "./img/ex/pushup_feet_elevated/0.jpg", "./img/ex/pushup_feet_elevated/1.jpg", "./img/ex/rear_delt_fly/0.jpg", "./img/ex/rear_delt_fly/1.jpg", "./img/ex/reverse_crunch/0.jpg", "./img/ex/reverse_crunch/1.jpg", "./img/ex/reverse_lunge/0.jpg", "./img/ex/reverse_lunge/1.jpg", "./img/ex/russian_twist/0.jpg", "./img/ex/russian_twist/1.jpg", "./img/ex/side_plank/0.jpg", "./img/ex/side_plank/1.jpg", "./img/ex/single_leg_rdl/0.jpg", "./img/ex/single_leg_rdl/1.jpg", "./img/ex/skull_crusher/0.jpg", "./img/ex/skull_crusher/1.jpg", "./img/ex/weighted_crunch/0.jpg", "./img/ex/weighted_crunch/1.jpg", "./img/ex/worlds_greatest/0.jpg", "./img/ex/worlds_greatest/1.jpg"];

// ngrok's free plan answers browser requests with a "Visit Site" notice page; this header skips it.
const SKIP = { 'ngrok-skip-browser-warning': '1' };
const get = (url, init = {}) => fetch(url, { ...init, headers: { ...(init.headers || {}), ...SKIP }, credentials: 'same-origin' });
// a real file, not the notice page (HTML is only acceptable for page navigations)
const genuine = (req, res) => res.ok && (req.mode === 'navigate' || !(res.headers.get('content-type') || '').includes('text/html') || new URL(req.url).pathname.endsWith('.html') || new URL(req.url).pathname === '/');

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    for (const u of SHELL) { const res = await get(u); if (genuine(new Request(u), res)) await c.put(u, res); }
    // photos: best effort, don't fail install
    await Promise.allSettled(PHOTOS.map(async u => { const res = await get(u); if (res.ok && (res.headers.get('content-type') || '').startsWith('image/')) await c.put(u, res); }));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/photos/') || url.pathname.endsWith('.crt')) return;
  // network-first for the shell so updates arrive quickly; cache fallback offline
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    if (url.pathname.startsWith('/img/') || url.pathname.startsWith('/data/')) {
      const hit = await c.match(e.request);
      if (hit) return hit;
    }
    try {
      const req = e.request;
      const res = req.mode === 'navigate'
        ? await get(req.url, { redirect: 'follow' })
        : await get(req.url, { method: 'GET', cache: req.cache === 'only-if-cached' ? 'default' : req.cache });
      if (genuine(req, res)) c.put(req, res.clone());
      return res;
    } catch {
      return (await c.match(e.request, { ignoreSearch: true })) || (await c.match('./index.html'));
    }
  })());
});
