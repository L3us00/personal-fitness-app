# Future updates

What's planned for Recomp beyond the current version, and how far each piece has got.

- [Food photos: grams from a picture](#food-photos-grams-from-a-picture) (in development, working prototype)

---

## Food photos: grams from a picture

**Status:** working prototype on a separate development branch (about 2,800 lines). The photo-taking side is built and tested in a simulated browser. The weight-estimation model it talks to is still being trained, so the feature isn't in the released app yet.

### The problem

The weakest part of calorie tracking is weighing food. Recomp's meal calculator is accurate, but only if you know the grams, and that needs a kitchen scale. That works at home and not at all when you eat out at a hawker stall, a canteen or a restaurant. There you get whatever plate the stall uses, and it's different every time.

Guessing portions by eye is where most people's food logs go wrong. Those errors flow straight into Auto diet, which learns your maintenance calories from what you log.

**Goal:** take one photo of the plate and get **grams per food**. Recomp then turns those grams into calories and nutrients the same way it does for weighed food.

### The core idea: why the photo needs a scale

The weight model estimates each food separately:

> **weight = area × height × density**

| Part | Where it comes from |
|---|---|
| **Area** | The food's outline in pixels (a *mask*) × the real size of one pixel (cm per pixel). |
| **Height** | Learned by the model from what the food looks like. |
| **Density** | Looked up from the food type (cooked spinach is 4–6× denser than raw salad leaves). |

The hard part is **cm per pixel**. A large plate photographed from far away and a small plate photographed up close can look identical. Without a known size somewhere in the photo, area can't be measured, and a weight estimate is just a guess.

The model's training data (the Nutrition5k dataset) is shot **straight down from above**, so photos also have to be taken from directly overhead.

### Three ways to get the scale

| Method | What the user does | Accuracy | Needs |
|---|---|---|---|
| **Phone AR (default)** | Nothing extra. Point the phone at the table, wait for it to "find" the surface, shoot. | Good. The camera's height above the table is measured directly. | Android with Google ARCore support and Chrome. |
| **Printed marker** | Put a 5 cm printed square (ArUco marker) next to the plate. | Best: found automatically to a fraction of a pixel. | A printout, so only practical at home. |
| **Bank card** | Put any bank card face down next to the plate, then drag 4 dots onto its corners. | Good, if the corners are placed carefully (a magnifier helps). | Any card with the standard size of 85.60 × 53.98 mm. |

AR is the default because the main use case is eating out, where nobody carries a printed marker. The card works anywhere, and the marker gives the cleanest training data at home.

**How the AR mode works:**
- **Finding the table:** a WebXR `immersive-ar` session uses ARCore hit-testing to detect it.
- **Steady check:** the app waits until the table stays detected for 600 ms at a believable height (12 cm to 1.2 m).
- **Measuring:**
  - camera height = distance from the camera to the table plane, along the plane's normal;
  - tilt = angle between the camera's viewing direction and straight down;
  - lens focal length and image centre, from the AR projection matrix.
- **Taking the photo:** the image is read straight from the AR camera feed.

### What the user does

#### Everyday: photo a meal

```mermaid
sequenceDiagram
  actor U as User
  participant A as Recomp (phone)
  participant S as server.py
  participant M as Model server
  U->>A: Open Food photos, point at the plate
  A-->>U: Live guidance: level, table or marker found, distance
  U->>A: Shutter (unlocks only when the rules pass)
  A->>S: POST /api/model/segment (photo + scale data)
  S->>M: /segment
  M-->>A: One mask + guessed food type per food
  U->>A: Fix types, paint or erase areas, add missed foods, tick "covered"
  A->>S: POST /api/model/estimate (confirmed masks)
  S->>M: /estimate
  M-->>A: Grams per food, with a range
  U->>A: Log to food diary
```

1. **Capture:** one photo. The camera screen shows a bubble level and what's still missing.
2. **Check:** the photo comes back with a coloured outline and label on each food. The user can:
   - change a food's type (searchable list, with local names such as *nasi*, *mee*, *kangkung*);
   - paint or erase to fix an outline, with zoom and undo;
   - draw a food the model missed;
   - mark a food as **covered** by another. The model can't see hidden food, so the app warns that the result will be low.
3. **Result:** grams per food with the model's range, e.g. *rice 120 g (95–150)*, plus the total.
4. **Log:** each food is matched to Recomp's nutrient database and added to the food diary. The user can swap the match.
5. **"Weigh it" (optional):** if a scale is handy, the user enters the true grams. The photo, the corrected outlines and the true weights are saved as training data, so the model improves from normal use.

#### Data collection: building the training set

The model needs photos with known per-food weights, using the same "add one food at a time" method as Nutrition5k:

1. **Start a session:** pick a plate or a bowl.
2. **Tare:** put the empty plate on the kitchen scale and zero it.
3. **Add one food:** pick its type and type the grams the scale shows. Hidden extras (cooking oil, melted butter, soaked-in dressing) are recorded separately as *invisible* with their grams.
4. **Two photos:** take one, turn the plate about 90°, and take the second.
5. **Repeat:** tare again, add the next food and photograph again. Each photo records **every** food on the plate so far, and grams for the same food type are added together.
6. **Finish:** export the session as a zip in the model's folder format.

Collection priorities:
- the model's weakest foods: **rice**, **raw salad leaves** and **cooked greens**;
- very small (< 30 g) and very large (> 200 g) portions;
- many different plates, tables and kinds of lighting.

Both flows have a short animated tutorial in the app: *Daily meals* (7 scenes, ~47 s) and *Data collection* (8 scenes, ~52 s).

### Capture rules

The shutter stays locked until every **hard** rule passes. Live text explains whichever rule is failing.

| Rule | Type | How it's checked |
|---|---|---|
| Phone level, looking straight down: **tilt ≤ 5°** | hard | Device orientation sensor, or the AR pose. Shown as a bubble level. |
| Scale reference found | hard | AR table detected, marker detected in the live preview, or card corners placed after the shot. |
| Distance about **35–45 cm** | soft (warning) | From the marker's size in pixels and the focal length, or the AR camera height. |
| **Sharp** photo | hard, after the shot | Laplacian variance of the image. Blurry shots ask for a retake. |
| **Flash off**, main camera at 1× | enforced | Flash forced off. The main lens is chosen, never the ultra-wide, whose distortion warps areas. |
| Foods not stacked or hiding each other | soft | Hint, plus a checkbox in data collection. |
| **No location data** | enforced | GPS tags are stripped from every photo. |

### Food types

The model knows **71 food types**. The list lives in one config file so it can change when the model is retrained. The picker explains the groupings that matter for density:

- **One type for all variants:**
  - *rice* includes fried rice;
  - *potato* includes hash browns and sweet potato;
  - *egg* includes omelette.
- **Kept apart because the density differs a lot:**
  - *salad* (raw leaves) vs *cooked greens*, which are 4–6× denser;
  - *pork* vs *bacon*, since bacon weighs about 3× less per visible area.
- **Not in the list:** foods such as quinoa are saved as *other* with a name. They're kept but not used for training until they're mapped to a type.
- **Not a food:** oil, salt and spices are recorded as *invisible*.

### Model server interface

The models run in Python (PyTorch) on a separate server. `server.py` forwards two calls to it, so the phone only ever talks to Recomp. The address is set in `model.json` or the `RECOMP_MODEL_URL` environment variable.

**`POST /segment`**: multipart `image` (JPEG) + `meta` (camera, scale reference, tilt, marker or card corners)
```json
{ "request_id": "…", "cm_per_px": 0.031,
  "masks": [{ "mask_id": 1, "food_type": "rice", "confidence": 0.82, "mask_png_base64": "…" }] }
```

**`POST /estimate`**: `request_id`, `meta`, the user-confirmed `foods` list, and one mask PNG per food (photo-sized, 8-bit, 255 = food)
```json
{ "foods": [{ "mask_id": 1, "food_type": "rice", "grams": 121.4, "low_g": 95.0, "high_g": 150.2 }],
  "total_g": 121.4 }
```

If the model server is off, the app says so and keeps the photo, so nothing is lost.

### Data format

One folder per session, exported as a zip and also synced to the computer:

```
session_20261202T120501Z_k3f9qz/
  session.json
  step01_a.jpg  step01_b.jpg      # after adding food 1 (two rotations)
  step02_a.jpg  step02_b.jpg      # after adding food 2
```

Every photo entry in `session.json` records:
- tilt and gravity;
- which scale reference was used, plus its corners in pixels or the AR pose and table plane;
- cm per pixel and estimated distance;
- sharpness;
- the camera intrinsics, plus where they came from: the AR projection matrix, the photo's EXIF focal length, or a default estimate.

Each step also lists `foods_present` with grams, and the invisible additions. The session ID is random, and the files hold no names and no GPS.

### Building it as part of the web app

The original spec was for a native Android app. It was built inside the existing web app instead, so it shares accounts, sync and the food diary, and needs no separate install. The trade-offs:

| Native Android would give | In the browser instead |
|---|---|
| Pick the main lens by camera ID and focal length | Choose the main rear camera from the device list and keep zoom at 1×. |
| Lens intrinsics and distortion from Camera2 | Intrinsics from the AR projection matrix or the EXIF focal length. The browser can't read lens distortion, so it's recorded as `null`. |
| OpenCV's ArUco detector | A marker detector written from scratch in JavaScript (adaptive threshold → contours → quad fit → bit decode → sub-pixel edge refinement). |
| Turn off "beauty" and "AI scene" processing | Not available from the browser. Full-resolution capture with flash off. |

Image tools also written from scratch, with no libraries:
- EXIF reading and GPS stripping;
- the sharpness metric;
- a PNG encoder for the masks;
- a ZIP writer for exports;
- a vector PDF for the printable marker;
- the mask paint and erase editor.

### Built so far

- [x] Camera screen with tilt gating, live guidance and a review screen (Retake / Use photo).
- [x] Three scale references: AR, printed marker and bank card.
- [x] Printable marker PDF page.
- [x] Mask editor: paint, erase, zoom, undo, change type, add food, mark covered.
- [x] Everyday flow end to end against a model server, including logging to the food diary.
- [x] Data collection flow: tare, add food, invisible extras, two rotations, redo the last step, zip export.
- [x] "Weigh it": turns everyday photos into training data.
- [x] Photos stored on the phone (IndexedDB) and synced to `data/users/<id>/food_capture/` on the computer.
- [x] Scale test screen: photograph a ruler and compare the measured length.
- [x] The two animated tutorials.
- [ ] Weight-estimation model and its server (separate repository: training on Nutrition5k plus collected sessions).
- [ ] Testing on real phones (so far only a simulated browser).
- [ ] Collect a few hundred weighed sessions of everyday meals.
- [ ] Merge into the released app.

### Test results so far

All of these come from automated tests in headless Chrome: a fake camera feed, simulated device tilt, a simulated AR session and a mock model server.

| Check | Result |
|---|---|
| Marker detector on 24 synthetic photos | 24 / 24 found. Side-length error < 0.1 %, at least as accurate as OpenCV on the same images. |
| Tilt gating | Shutter locked at 6°, unlocked at 5°. |
| Printable marker PDF | Black square measures 49.95 mm (target 50.0 ± 0.5). |
| AR measurements (simulated 3° tilt, 42 cm height) | Reports 3.0° and 42 cm. Intrinsics recovered exactly. Image not flipped. |
| Everyday flow with mock model | Masks round-trip at full photo size (8-bit, 0/255). Scale from the marker is exact. Diary entries correct. |
| Data collection, 3 foods | 6 photos. Same-type foods summed correctly. Zip valid. |

### Open questions and limits

- **ARCore support varies by phone and region.** On the test phone (OPPO Reno 11 Pro), the model is on Google's supported list, but the Play Store reported that *Google Play Services for AR* isn't compatible with that unit, probably a regional variant. When AR isn't available, the app switches to the card automatically, so a fallback that needs no printout is still important.
- **iPhone:**
  - Safari doesn't support WebXR AR, so on iPhone the web app falls back to the marker or card.
  - Pro iPhones have a LiDAR depth sensor that could even measure food *height* directly, but only a native iOS app (ARKit) can use it. That would be a separate project.
- **Real-world accuracy** depends on the model. The ±2 % scale target only covers the measurement step. The final grams error will be known once the model is trained and tested on held-out weighed meals.
- **Mixed dishes** (curries, noodle soups, rice under sauce) are the hardest case. The "covered" flag and the range shown with each estimate are there to make uncertain results obvious instead of falsely precise.
