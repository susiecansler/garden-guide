# Recommendation logic

How the app turns a few easy inputs into a short list of concrete next steps.

---

## 1. The core insight: the garden clock

Most gardening advice fails because it's written for "spring" in general. But the useful
question is never *what season is it* — it's **where am I right now relative to my own
frost dates**, and **how much growing time do I have left?**

So the first thing we compute, before any plant is considered, is the user's *garden clock*:

| Value | Example (zip 37211, on July 24) |
|---|---|
| Hardiness zone | 7b |
| Average last spring frost | April 5 |
| Average first fall frost | November 1 |
| Days since last frost | 110 |
| **Days until first frost** | **100** |
| Season position | Mid-summer |

That last number does most of the work. "You have 100 frost-free days left" immediately
rules out tomatoes (needs ~120 from transplant) and immediately promotes spinach, radishes,
and garlic. No plant database lookup needed to know that — it's arithmetic.

**Everything downstream is filtering and ranking against this clock.**

---

## 2. Input pipeline

```
zip code ──> hardiness zone + frost dates ──┐
                                            ├──> GARDEN CLOCK
today's date ───────────────────────────────┘
                                                     │
goal ──────────────────> scoring weights ────────────┤
                                                     ├──> RANKED NEXT STEPS
existing plants ───────> exclusions + companions ────┤
       ▲                                             │
       │                                             │
photo ─┘ (identification feeds the same slot)  ──────┘
```

The photo is deliberately not its own branch. A photo's only job is to produce a plant or
weed identification, which then enters the pipeline through the same door as typed text.
That keeps the engine testable without images.

---

## 3. Two engines, not one

The goal picker doesn't just re-weight results — it selects which engine runs. These
recommend structurally different things:

| Goal | Engine | Recommends |
|---|---|---|
| Add new/fun plants | **Planting** | Plants to put in the ground |
| Grow food | **Planting** | Plants to put in the ground |
| Attract pollinators | **Planting** | Plants to put in the ground |
| Low-maintenance / low-water | **Planting** | Plants to put in the ground |
| Control weeds | **Intervention** | Actions to take on what's there |
| Fix a sick plant | **Intervention** | Actions to take on what's there |

They share the garden clock and the existing-plants context, but their scoring is different
enough that forcing one engine to do both would make a mess.

---

## 4. The planting engine

### 4a. Planting windows, expressed relative to frost

This is the key data-modeling decision. A planting window is **never** stored as a calendar
date, because a calendar date is only true for one zip code. It's stored as an offset from a
frost date:

```json
"windows": [
  {
    "method": "direct_sow",
    "start": { "ref": "last_frost",  "offset_days": 14 },
    "end":   { "ref": "last_frost",  "offset_days": 45 }
  },
  {
    "method": "direct_sow",
    "start": { "ref": "first_frost", "offset_days": -70 },
    "end":   { "ref": "first_frost", "offset_days": -45 }
  }
]
```

One record, correct in every zip code. The first window is the spring sowing; the second is
the fall sowing. Resolving them against the user's actual frost dates produces real calendar
dates for *that* user.

### 4b. Hard filters (eliminate before scoring)

A plant is dropped entirely if any of these fail:

1. **Zone fit** — user's zone outside the plant's `zone_min`–`zone_max`.
2. **No open or upcoming window** — every window for this year is already closed, and none
   opens within the look-ahead horizon (default 45 days).
3. **Won't finish in time** — `days_to_maturity` exceeds remaining frost-free days.
   *Exempt:* frost-tolerant crops (kale, spinach) and anything perennial, since they aren't
   racing the frost.
4. **Already growing it** — unless the goal is explicitly "more of what's working."

Filters are cheap and they do most of the quality work. Getting these four right matters more
than any scoring subtlety.

### 4c. Scoring the survivors

```
score = (w_timing  × timing)
      + (w_goal    × goal_fit)
      + (w_ease    × ease)
      + (w_context × context)
```

**timing** — how well *right now* lines up with the window.
- Inside the window → 1.0, with a small bump when it's closing within two weeks (urgency is
  useful information, so it should surface).
- Opens within 45 days → 0.4–0.6, tapering with distance. Labeled "coming up," not "do now."
- Otherwise → filtered out above.

**goal_fit** — dot product of the plant's tags against the goal's tag weights:

```
pollinators     → { pollinator: 1.0, native: 0.8, long_bloom: 0.6 }
grow_food       → { edible: 1.0, fast: 0.4, productive: 0.5 }
new_fun_plants  → { showy: 1.0, unusual: 0.8, fragrant: 0.4 }
low_maintenance → { drought_tolerant: 1.0, low_care: 1.0, perennial: 0.5 }
```

**ease** — inverted difficulty. Weighted heavily, because "very easy guidance" is a product
principle, not a nicety. A beginner who kills their first three plants doesn't come back.

**context** — companion bonuses and conflict penalties against existing plants.

### 4d. Diversity pass

Raw scores cluster. Ask for food in August and the top five are all leafy greens, because
leafy greens all score identically well. So the final list is picked greedily with a penalty
applied to each additional pick from a category already represented.

A varied list of five is a better answer than the five highest-scoring items.

---

## 5. The intervention engine (weeds, problems)

Weed control is almost entirely a timing problem, and the timing is driven by the weed's
life cycle rather than the user's planting calendar:

- **Summer annuals** (crabgrass) — pre-emergent *before* soil warms; after that, the only
  goal that matters is stopping seed set.
- **Perennial broadleaf** (dandelion, creeping Charlie) — fall is dramatically more effective
  than spring, because the plant is moving resources to its roots and carries herbicide or
  damage down with it. Most people treat in spring and wonder why it comes back.
- **Cool-season annuals** (chickweed) — germinate in fall, so fall is when to act.

So each weed record carries control windows the same way plants carry planting windows, and
the recommendation is `weed species × today's position in the year → the right method now`.

The most valuable output here is often "**not yet — and here's when**," which almost no
gardening site is willing to say.

---

## 6. Where the LLM belongs (and where it doesn't)

This distinction is worth being strict about:

| Job | Handled by | Why |
|---|---|---|
| Zone + frost dates | Data lookup | Must be correct. A model will confidently invent these. |
| Filtering, scoring, ranking | Code | Deterministic, testable, debuggable. |
| Photo → plant/weed ID | LLM (vision) | Genuinely hard; models are good at it. |
| Free text → structured plant list | LLM | "some tomatoes and a hydrangea" → structured data. |
| Writing the friendly explanation | LLM | Turning a scored record into warm, plain language. |

**Facts from code, words from the model.** The engine decides *what* to recommend; the model
only phrases it. This means a bad model day produces awkward wording, never a wrong frost date
— and the recommendations stay reproducible and testable.

---

## 7. Output shape

Each recommendation is a small, fixed structure. Fixed shape means the UI stays simple and
the guidance stays scannable:

```
WHAT        Sow spinach
WHEN        Now through Sept 5 · best in the next 2 weeks
WHY         Fast enough to harvest before frost, and it prefers cooling weather.
HOW         1. Rake a shallow bed, remove clumps
            2. Sow seeds 1/2" deep, 3" apart
            3. Water daily until sprouts appear (about a week)
DIFFICULTY  Easy
```

Three how-steps maximum. If something needs more than three, it isn't an easy-guidance plant
and should score lower on `ease`.

---

## 8. Data sources to wire up

The prototype ships with hand-entered seed data so the logic can be evaluated. Production
needs real sources:

| Need | Candidate source | Notes |
|---|---|---|
| Zip → hardiness zone | USDA 2023 map; `phzmapi.org` | Verify licensing before shipping |
| Frost dates | NOAA/NCEI climate normals | Station-based; map zip → nearest station |
| Plant attributes | USDA PLANTS; extension services | Extension data is high quality, poorly structured |
| Native status by region | USDA PLANTS; Lady Bird Johnson WFC | Matters for the pollinator goal |
| Photo ID | Claude vision, or Pl@ntNet / iNaturalist | Compare accuracy before committing |

> ⚠️ **The seed data in `prototype/data/` is hand-entered and unverified.** It's plausible and
> good enough to exercise the logic, but it has not been checked against horticultural
> sources. Wrong planting dates cost people a whole season, so verify against extension
> service data before this reaches real users.

---

## 9. Scope: what this app does not claim

**Decided.** The app gives planting and timing guidance. It does not make safety claims.
Concretely:

| The app does | The app does not |
|---|---|
| Identify a plant from a photo | Say whether it's safe to eat, touch, or give to a pet |
| Say *when* a weed is best dealt with | Give product names, dosing, or application instructions |
| Recommend hands-on control methods | Recommend spraying anything |
| Recommend edible crops to plant | Tell you something growing in your yard is edible |

**The exposure is photo identification, not planting advice.** Recommending someone plant
lettuce is not a safety claim — they chose to buy and grow it. The risk is a user photographing
an unknown berry or mushroom in their yard, getting an identification, and inferring that the
identification is a clearance to eat it. So the rule lives at the photo-ID boundary: identify
the plant, stop there, and never volunteer edibility or toxicity in either direction. "This is
not poisonous" is as much a safety claim as "this is safe."

**Weeds are where this actually bites**, because chemical control is a real part of the domain
and pretending otherwise would make the advice worse. The resolution: the genuinely valuable
thing we know is *timing*, and timing is separable from product recommendation.

- Every control method carries `method_type: "manual" | "chemical"`.
- Manual methods get a scoring bonus, so they win when they're anywhere near as effective.
- Where a product is the only honest answer (nutsedge past the pulling window), we say what
  *category* of product actually works and why the usual one doesn't — that's disambiguating
  information, not an instruction — then defer to the label.
- No recommendation ever includes a rate, a dilution, or a brand.

This costs almost nothing in usefulness. "Dig dandelions in fall, because the plant is pulling
energy down to its taproot" is the same insight that makes fall treatment effective, and it's
better advice for most home gardeners anyway.

---

## 10. Open questions

- **Sun exposure** is the biggest missing input. It heavily determines what will actually
  survive, but asking "how many hours of direct sun?" is exactly the kind of friction we're
  trying to avoid. Infer it from existing plants? Ask only when it's decisive?
- **Soil** — same tension, probably skip entirely for v1.
- **Microclimates** — a zip code is coarse. A raised bed against a south wall behaves a zone
  warmer. Ignore for v1, mention in the copy.
- **How many recommendations?** Five feels right. Ten is a wall of text; three feels thin.
- **Confidence display** — should a recommendation say how sure it is? Probably yes for photo
  identification, probably no for planting suggestions.
