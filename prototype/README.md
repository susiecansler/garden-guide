# Prototype

A runnable version of the recommendation logic, before any UI exists. Pure Python,
standard library only — no install step.

The point is to make the logic **evaluatable**: change the zip code or the date and see
whether the answers are actually good. That's much harder to judge from a spec.

## Run it

```bash
cd prototype
python3 cli.py --zip 37211 --goal food
```

Goals: `food`, `fun`, `pollinators`, `easy`, `weeds`

## Useful things to try

```bash
# Same garden, different times of year — the clearest demo of why timing drives everything
python3 cli.py --zip 37211 --goal food --date 2026-03-15
python3 cli.py --zip 37211 --goal food --date 2026-07-24

# Same date, different climates
python3 cli.py --zip 55401 --goal pollinators   # Minneapolis, zone 4b
python3 cli.py --zip 85001 --goal pollinators   # Phoenix, zone 9b

# Existing plants get excluded, and companions get a bonus
python3 cli.py --zip 37211 --goal food --have tomato,basil

# Weeds — note the "not yet, here's when" section
python3 cli.py --zip 37211 --goal weeds
python3 cli.py --zip 37211 --goal weeds --weeds dandelion,crabgrass
```

## Files

| File | What it does |
|---|---|
| `garden_clock.py` | zip + date → zone, frost dates, days of growing time left |
| `engine.py` | filters, scoring, diversity pass, both engines |
| `cli.py` | argument parsing and output formatting |
| `data/plants.json` | 22 plants with frost-relative planting windows |
| `data/weeds.json` | 7 weeds with frost-relative control windows |

## Two things this prototype proves out

**Frost-relative windows work.** No planting date is stored as a calendar date. One plant
record produces correct dates in Minneapolis and Phoenix alike.

**The relevance gate matters.** An early version recommended sunflowers under "grow food" —
they were well-timed and easy, and those two factors outvoted the fact that you can't eat
one. Goals now declare a hard `require` tag list separate from the ranking tags.

## ⚠️ The data is not real

`data/*.json` is hand-entered and **unverified**. It's plausible, and good enough to
exercise the logic, but it has not been checked against horticultural sources. Wrong
planting dates cost someone an entire season — verify against extension-service data
before this reaches real users.

The zone and frost tables in `garden_clock.py` are likewise approximations. Fifteen real
zip codes are hardcoded; anything else falls back to a rough regional guess and is labeled
`[approximate]` in the output.
