<p align="center">
  <a href="README.md">Overview</a> ·
  <a href="README.md#features">Features</a> ·
  <a href="README.md#how-it-works">How it works</a> ·
  <a href="README.md#install">Install</a> ·
  <b>Future updates</b> ·
  <a href="README.md#license">License</a>
</p>

# Future updates

What's next for Recomp, and how far it has got.

## Food photos: grams from a picture

> [!NOTE]
> **Status: working prototype, not yet released.**
> - **Built and tested** in a simulated browser: the photo capture, scale measurement, food-outline editor, training-data collection and food-diary logging.
> - **Still in training:** the weight-estimation model it connects to. The feature joins the app once that model is ready.

### The problem

Recomp's meal calculator is accurate, but only when you know the grams, and that needs a kitchen scale. That works at home and not at all when you eat out at a hawker stall, a canteen or a restaurant, where the plate is different every time.

Guessing portions by eye is where most food logs go wrong. Those errors then flow into Auto diet, which learns your maintenance calories from what you log.

**Goal:** take one photo of the plate and get **grams per food**. Recomp then turns those grams into calories and nutrients the same way it does for weighed food.

### Why the photo needs a scale

The weight model estimates each food separately:

> **weight = area × height × density**

| Part | Where it comes from |
|---|---|
| **Area** | The food's outline in pixels × the real size of one pixel (cm per pixel). |
| **Height** | Learned by the model from what the food looks like. |
| **Density** | Looked up from the food type. For example, cooked spinach is 4–6× denser than raw salad leaves. |

The hard part is **cm per pixel**. A large plate far away and a small plate up close can look identical in a photo. So the photo needs something of known size, or a measured camera distance, before area means anything.

The photo also has to be taken **from directly above**, because that's how the model's training data (the Nutrition5k dataset) was shot.

### Three ways to get the scale

| Method | What the user does | Accuracy | Needs |
|---|---|---|---|
| **Phone AR** (default) | Nothing extra. Point at the table, wait for it to be detected, shoot. | Good: measures the camera's height above the table directly. | An Android phone with Google ARCore, and Chrome. |
| **Printed marker** | Lay a 5 cm printed square (ArUco marker) beside the plate. | Best: located automatically to a fraction of a pixel. | A printout, so mainly for use at home. |
| **Bank card** | Lay any bank card face down beside the plate, then drag 4 dots onto its corners. | Good, if the corners are placed carefully (a magnifier helps). | Any standard-size card (85.60 × 53.98 mm). |

AR is the default because the main use is eating out, where nobody carries a printed marker. The card works anywhere and is the automatic fallback when AR isn't available. The marker gives the cleanest data when collecting training photos at home.

**How AR mode measures the scale.** The app uses WebXR with ARCore to find the table surface. Once the table stays detected for 600 ms at a realistic height (12 cm to 1.2 m), it reads three values:
- the camera's height above the table;
- how far the phone is tilted from straight down;
- the lens's focal length and image centre.

Together these give cm per pixel for the photo, which is taken from the same AR camera feed.

### Everyday use: photo a meal

```mermaid
sequenceDiagram
  actor U as User
  participant A as Recomp (phone)
  participant S as server.py
  participant M as Model server
  U->>A: Open Food photos, point at the plate
  A-->>U: Live guidance: level, table found, distance
  U->>A: Take the photo (shutter unlocks when ready)
  A->>S: Photo + scale data
  S->>M: Find the foods
  M-->>A: An outline + guessed type for each food
  U->>A: Fix types and outlines, add missed foods
  A->>S: Confirmed outlines
  S->>M: Estimate weights
  M-->>A: Grams per food, with a range
  U->>A: Log to food diary
```

1. **Take one photo.** A bubble level and short hints guide the user until the shutter unlocks.
2. **Check what the model found.** Each food comes back with a coloured outline and a label. The user can:
   - change a food's type (searchable, including local names such as *nasi*, *mee* and *kangkung*);
   - paint or erase to fix an outline, with zoom and undo;
   - draw in a food the model missed;
   - mark a food as **covered** by another, with a warning that its estimate will be low.
3. **See the result:** grams per food with a range, e.g. *rice 120 g (95–150)*, plus the total.
4. **Log it.** Each food is matched to Recomp's nutrient database and added to the food diary. The match can be changed.
5. **Weigh it (optional).** If a scale is handy, the user enters the true grams. The photo and the corrected outlines are saved as training data, so the model keeps improving from normal use.

### Building the training set

The model needs photos of meals where the weight of each food is known. The app has a guided flow for this, using the same "one food at a time" method as Nutrition5k:

1. **Start a session** and choose a plate or a bowl.
2. **Tare:** put the empty plate on a kitchen scale and zero it.
3. **Add one food,** then pick its type and enter the grams shown. Hidden extras such as cooking oil, melted butter or dressing are recorded separately with their grams.
4. **Take two photos,** turning the plate about 90° between them.
5. **Repeat** for each food. Every photo records all the foods on the plate so far.
6. **Finish** and export the session as a zip in the format the model expects. A mistake can be undone by redoing the last step.

**What to collect:**
- more of the model's weakest foods: **rice**, **raw salad leaves** and **cooked greens**;
- very small (< 30 g) and very large (> 200 g) portions;
- many different plates, tables and kinds of lighting.

Each flow has a short animated tutorial in the app: *Daily meals* (~47 s) and *Data collection* (~52 s).
