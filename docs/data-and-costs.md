# Data sourcing and running costs

What the app needs, where it comes from, and what it costs to run.

> Pricing checked July 2026. API pricing changes — verify at
> [claude.com/pricing](https://claude.com/pricing) before making decisions based on these numbers.

---

## 1. The big win: most of our data is static and free

The two inputs the whole engine depends on — hardiness zone and frost dates — are US
government data, public domain, and change roughly **once a decade**.

| Need | Source | License | Cost |
|---|---|---|---|
| Zip → hardiness zone | USDA Plant Hardiness Zone Map (2023 revision) | Public domain | $0 |
| Frost dates | NOAA/NCEI Climate Normals (freeze/frost probabilities by station) | Public domain | $0 |

**These should not be runtime API calls.** Download once, build a `zip → {zone, last_frost,
first_frost}` table, and ship it with the app. About 41,000 US zip codes — a few MB as JSON, or
a small SQLite file. Lookups become a local dictionary read: no network, no latency, no rate
limit, no vendor who can disappear.

There's a community API (`phzmapi.org`) that serves zone-by-zip. Useful for spot-checking your
table. Don't make it a runtime dependency — it's a hobby project with no uptime guarantee.

The work here is a one-time data pipeline: map each zip to its nearest weather station, pull
that station's frost normals, join, and export. A day or two of unglamorous work that then
costs nothing forever.

---

## 2. Plant data: the actual hard part

There's no good free API for "when do I plant this, and how." What exists:

| Source | Strength | Why it's not enough |
|---|---|---|
| USDA PLANTS Database | Free, authoritative taxonomy, native status by state | No planting windows, no difficulty, no plain-English guidance |
| Extension services (land-grant universities) | Best-quality growing advice in existence | PDFs and web pages, not machine-readable; licensing varies per university |
| Perenual, OpenFarm, etc. | Structured, API-shaped | Freemium or spotty coverage; quality varies a lot |
| Trefle | Was the go-to free plant API | Effectively unmaintained — don't build on it |

**Recommendation: hand-curate.** For v1, 100–200 well-chosen plants covering the five goals
beats any dataset you could license, because you control exactly the fields the engine needs
(frost-relative windows, difficulty, goal tags) and the voice of the guidance.

A practical way to build it: have Claude draft entries in the schema, then **verify each one
against extension-service data before it ships**. Drafting 150 plants that way costs a few
dollars of API calls. The verification is the real work, and it isn't optional — wrong planting
dates cost someone a season.

Budget: your time, plus ~$5–20 of API spend for the drafting pass.

---

## 3. Where the money actually goes: LLM calls

Three places the model gets used, per the architecture in
[recommendation-logic.md](recommendation-logic.md#6-where-the-llm-belongs-and-where-it-doesnt):

| Job | Model | Rough cost |
|---|---|---|
| Photo → plant/weed ID | Sonnet 5 (vision) | ~$0.01 per photo |
| Structured recs → friendly text | Sonnet 5 | ~$0.01 per session |
| Free text → structured plant list | Haiku 4.5 | fractions of a cent |

### Current pricing

| Model | Input $/M tokens | Output $/M tokens |
|---|---|---|
| Claude Opus 5 | $5.00 | $25.00 |
| Claude Sonnet 5 | $3.00 (intro $2.00 through 2026-08-31) | $15.00 (intro $10.00) |
| Claude Haiku 4.5 | $1.00 | $5.00 |

### Photo identification, worked out

A phone photo downsampled to ~1080p costs roughly 1,500–2,500 input tokens. (Full-resolution
images on current models can hit ~4,800 tokens — nearly 3× — which is why downsampling matters.)

```
Image                ~2,000 tokens
Identification prompt  ~500 tokens
Response               ~300 tokens

Sonnet 5:  2,500 × $3/1M  +  300 × $15/1M  =  $0.0075 + $0.0045  ≈  $0.012
Haiku 4.5: 2,500 × $1/1M  +  300 × $5/1M   =  $0.0025 + $0.0015  ≈  $0.004
```

**Call it a penny per photo.** Test whether Haiku is accurate enough for weed ID — if it is,
that's a 3× saving on the most-used feature.

### Monthly cost by traffic

Assuming ~$0.02 per session (recommendations + explanation + one photo):

| Sessions / month | LLM cost |
|---|---|
| 100 (friends testing) | $2 |
| 1,000 | $20 |
| 10,000 | $200 |
| 100,000 | $2,000 |

Cheap until it isn't. The controls in §5 are what keep the right-hand column from arriving
unannounced.

---

## 4. Infrastructure

| Item | Option | Cost |
|---|---|---|
| Hosting | Vercel Hobby (non-commercial only) | $0 |
| | Vercel Pro (required once commercial) | $20/mo |
| Database | Supabase / Neon free tier | $0 at this scale |
| Image storage | **Don't store them** — see below | $0 |
| Domain | Any registrar | ~$12/yr |

### Don't store the photos

Process uploads in memory, return the identification, discard the image. This is cheaper, it
sidesteps a privacy and retention problem entirely, and users get a better answer either way.
Only add storage if a feature genuinely requires history — and if it does, Cloudflare R2 is the
cheap option because it doesn't charge egress.

### Realistic total at 1,000 sessions/month

```
Vercel Pro          $20
Claude API          $20
Database             $0   (free tier)
Domain               $1
                   ————
                    $41 / month
```

---

## 5. Cost controls to build in from day one

**Cache recommendations.** This is the big one, and it falls out of the architecture: because
the engine is deterministic, the same `(zone, goal, week-of-year, existing-plants)` produces
the same output — *including* the model-written phrasing. Two gardeners in the same zone with
the same goal in the same week should get one LLM call, not two. Realistically this cuts LLM
spend by 80–90%, since real traffic clusters hard around common zones and goals.

**Downsample images in the browser** before upload (canvas, target ~1080px long edge). Cuts
image tokens roughly in half and makes uploads faster on phone data.

**Use prompt caching** for the system prompt on the phrasing call — cached input costs ~10% of
normal. Note the prompt must exceed the minimum cacheable size to work at all (512 tokens on
Opus 5, 1,024 on Sonnet 5); below that it silently doesn't cache.

**Set a hard spend cap** in the Anthropic Console before launch, not after.

**Rate limit per IP.** A single script hitting the photo endpoint in a loop is the realistic way
a $20 month becomes a $2,000 month.

---

## 6. Risk

**Safety claims: decided — the app doesn't make them.** No edibility or toxicity judgments, no
product names or application instructions. See
[recommendation-logic.md §9](recommendation-logic.md#9-scope-what-this-app-does-not-claim) for
the full rule and how the weed engine handles it. This is now enforced in the data model rather
than left to prompt wording, which matters: a scope rule that only lives in a system prompt is
one bad generation away from being violated.

**Photo ID confidence — still open.** Identifying a blurry weed photo is genuinely hard, for a
model or a human. Since we're not making safety claims, a wrong ID is no longer dangerous, but
it's still the fastest way to lose a user's trust. Show confidence, offer the next-likeliest
alternatives, and let people correct it. Never present an identification as certain when it
isn't.
