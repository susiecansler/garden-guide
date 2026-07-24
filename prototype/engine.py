"""The recommendation engines.

Two of them, sharing the garden clock:
  - planting engine     -> "put these in the ground"
  - intervention engine -> "do this to what's already there"

See docs/recommendation-logic.md for the reasoning behind the scoring.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path

from garden_clock import GardenClock

# Shared with the web app (lib/engine.ts) so the two can't drift apart.
DATA_DIR = Path(__file__).parent.parent / "data"

# How far ahead we'll surface a not-yet-open planting window.
HORIZON_DAYS = 45

# Extra days a frost-tolerant crop can keep growing past the first frost date.
FROST_GRACE_DAYS = 21

# Appended whenever a recommendation involves a product. We give timing, never dosing.
LABEL_NOTE = "Follow the directions on whatever product you choose - we don't give application instructions."


GOALS = {
    "food": {
        "label": "Grow food",
        "engine": "planting",
        # 'require' is a hard qualifier (must have at least one); 'tags' only rank.
        # Keeping them separate stops a modifier like 'fast' from making a zinnia
        # count as food.
        "require": ["edible"],
        "tags": {"edible": 1.0, "productive": 0.5, "fast": 0.4},
        "weights": {"timing": 0.40, "goal": 0.30, "ease": 0.20, "context": 0.10},
    },
    "fun": {
        "label": "Add new & fun plants",
        "engine": "planting",
        "require": ["showy", "unusual", "fragrant", "cut_flower"],
        "tags": {"showy": 1.0, "unusual": 0.8, "fragrant": 0.5, "cut_flower": 0.5},
        "weights": {"timing": 0.35, "goal": 0.30, "ease": 0.25, "context": 0.10},
    },
    "pollinators": {
        "label": "Attract pollinators",
        "engine": "planting",
        "require": ["pollinator", "host_plant"],
        "tags": {"pollinator": 1.0, "native_east": 0.8, "long_bloom": 0.6, "host_plant": 0.7},
        "weights": {"timing": 0.35, "goal": 0.35, "ease": 0.20, "context": 0.10},
    },
    "easy": {
        "label": "Low-maintenance & low-water",
        "engine": "planting",
        "require": ["drought_tolerant", "low_care"],
        "tags": {"drought_tolerant": 1.0, "low_care": 1.0, "beginner_win": 0.6},
        "weights": {"timing": 0.30, "goal": 0.35, "ease": 0.30, "context": 0.05},
    },
    "weeds": {
        "label": "Control weeds",
        "engine": "intervention",
        "require": [],
        "tags": {},
        "weights": {},
    },
}

# Kept in code rather than the data file: it's a relationship, not a plant attribute.
COMPANIONS = {
    "basil": ["tomato"],
    "tomato": ["basil", "bush_beans"],
    "bush_beans": ["tomato", "radish"],
    "radish": ["lettuce", "bush_beans"],
    "lettuce": ["radish", "spinach"],
    "spinach": ["lettuce"],
    "zinnia": ["tomato", "bush_beans"],
    "cosmos": ["tomato"],
}


def load(name: str) -> list[dict]:
    with open(DATA_DIR / f"{name}.json") as f:
        return json.load(f)[name]


@dataclass
class Rec:
    """One recommendation, in the fixed output shape."""

    what: str
    when: str
    why: str
    how: list[str]
    difficulty: str
    score: float
    status: str  # "open" | "soon"
    category: str = ""
    notes: list[str] = field(default_factory=list)


# --------------------------------------------------------------------------------------
# Window resolution
# --------------------------------------------------------------------------------------


def resolve_window(window: dict, clock: GardenClock, year_offset: int) -> tuple[date, date]:
    """Turn frost-relative offsets into real calendar dates for a given year."""

    def point(p: dict) -> date:
        base = clock.last_frost if p["ref"] == "last_frost" else clock.first_frost
        base = base.replace(year=base.year + year_offset)
        return base + timedelta(days=p["offset_days"])

    return point(window["start"]), point(window["end"])


def score_timing(today: date, start: date, end: date) -> tuple[float, str] | None:
    """How well does *now* line up with this window?"""
    if start <= today <= end:
        remaining = (end - today).days
        # Still full marks when open; a closing window gets flagged, not penalized much.
        return (0.9 if remaining <= 14 else 1.0), "open"
    if today < start:
        days_out = (start - today).days
        if days_out > HORIZON_DAYS:
            return None
        return 0.6 - 0.2 * (days_out / HORIZON_DAYS), "soon"
    return None


def first_frost_after(clock: GardenClock, when: date) -> date:
    ff = clock.first_frost
    while when > ff:
        ff = ff.replace(year=ff.year + 1)
    return ff


def matures_in_time(plant: dict, clock: GardenClock, plant_date: date) -> bool:
    dtm = plant.get("days_to_maturity")
    if not dtm:
        return True  # perennials and bulbs aren't racing the frost
    available = (first_frost_after(clock, plant_date) - plant_date).days
    if plant.get("frost_tolerant"):
        available += FROST_GRACE_DAYS
    return available >= dtm


def best_window(plant: dict, clock: GardenClock) -> dict | None:
    """Pick the highest-scoring window that's open now or opening soon."""
    best = None
    for w in plant["windows"]:
        for year_offset in (-1, 0, 1):
            start, end = resolve_window(w, clock, year_offset)
            if end < clock.today:
                continue
            scored = score_timing(clock.today, start, end)
            if scored is None:
                continue
            timing, status = scored

            plant_date = max(clock.today, start)
            if not matures_in_time(plant, clock, plant_date):
                continue

            if best is None or timing > best["timing"]:
                best = {
                    "timing": timing,
                    "status": status,
                    "start": start,
                    "end": end,
                    "method": w["method"],
                }
    return best


# --------------------------------------------------------------------------------------
# Planting engine
# --------------------------------------------------------------------------------------


def goal_fit(plant: dict, goal: dict) -> float:
    weights = goal["tags"]
    if not weights:
        return 0.0
    earned = sum(w for tag, w in weights.items() if tag in plant["tags"])
    return min(1.0, earned / max(weights.values()))


def ease_score(plant: dict) -> float:
    return (5 - plant["difficulty"]) / 4


def context_score(plant: dict, existing: list[str], existing_cats: set[str]) -> tuple[float, list[str]]:
    score, notes = 0.5, []
    partners = [p for p in COMPANIONS.get(plant["id"], []) if p in existing]
    if partners:
        score += 0.5
        notes.append(f"Grows well alongside your {partners[0].replace('_', ' ')}.")
    if plant["category"] in existing_cats:
        score -= 0.3  # nudge toward variety
    return max(0.0, min(1.0, score)), notes


METHOD_VERBS = {
    "direct_sow": "Sow",
    "transplant": "Plant",
    "plant_bulbs": "Plant",
    "plant_cloves": "Plant",
}

DIFFICULTY_WORDS = {1: "Easy", 2: "Easy", 3: "Moderate", 4: "Involved", 5: "Advanced"}


def describe_when(win: dict, clock: GardenClock) -> str:
    start, end = win["start"], win["end"]
    if win["status"] == "open":
        remaining = (end - clock.today).days
        if remaining <= 14:
            return f"Now through {end:%b %-d} - only about {remaining} days left"
        return f"Now through {end:%b %-d}"
    days_out = (start - clock.today).days
    if days_out <= 7:
        return f"Starting in about a week ({start:%b %-d})"
    return f"In about {days_out} days - {start:%b %-d} through {end:%b %-d}"


def recommend_plants(
    clock: GardenClock, goal_key: str, existing: list[str], limit: int = 5
) -> list[Rec]:
    goal = GOALS[goal_key]
    plants = load("plants")
    weights = goal["weights"]

    existing_cats = {p["category"] for p in plants if p["id"] in existing}

    scored: list[Rec] = []
    for plant in plants:
        # --- hard filters ---
        zone_num = int("".join(c for c in clock.zone if c.isdigit()))
        if not (plant["zone_min"] <= zone_num <= plant["zone_max"]):
            continue
        if plant["id"] in existing:
            continue
        win = best_window(plant, clock)
        if win is None:
            continue
        # Relevance gate. Without this, a well-timed easy plant that does nothing for the
        # stated goal still outranks a middling one that does - sunflowers under "grow food".
        if not any(tag in plant["tags"] for tag in goal["require"]):
            continue
        fit = goal_fit(plant, goal)

        # --- scoring ---
        ctx, notes = context_score(plant, existing, existing_cats)
        total = (
            weights["timing"] * win["timing"]
            + weights["goal"] * fit
            + weights["ease"] * ease_score(plant)
            + weights["context"] * ctx
        )

        verb = METHOD_VERBS.get(win["method"], "Plant")
        scored.append(
            Rec(
                what=f"{verb} {plant['name']}",
                when=describe_when(win, clock),
                why=plant["why"],
                how=plant["how"],
                difficulty=DIFFICULTY_WORDS[plant["difficulty"]],
                score=total,
                status=win["status"],
                category=plant["category"],
                notes=notes,
            )
        )

    scored.sort(key=lambda r: r.score, reverse=True)
    return diversify(scored, limit)


def diversify(recs: list[Rec], limit: int) -> list[Rec]:
    """Greedy pick with a penalty for categories already represented.

    Without this, 'grow food' in late summer returns five leafy greens, because
    leafy greens all score identically well.
    """
    picked: list[Rec] = []
    used: dict[str, int] = {}
    pool = list(recs)

    while pool and len(picked) < limit:
        best_i, best_adj = 0, float("-inf")
        for i, rec in enumerate(pool):
            adj = rec.score - 0.25 * used.get(rec.category, 0)
            if adj > best_adj:
                best_i, best_adj = i, adj
        chosen = pool.pop(best_i)
        used[chosen.category] = used.get(chosen.category, 0) + 1
        picked.append(chosen)
    return picked


# --------------------------------------------------------------------------------------
# Intervention engine (weeds)
# --------------------------------------------------------------------------------------


def recommend_weed_actions(
    clock: GardenClock, targets: list[str] | None = None, limit: int = 5
) -> tuple[list[Rec], list[str]]:
    """Returns (actionable recommendations, 'not yet' messages).

    The 'not yet' list is deliberately part of the output. Telling someone to wait
    until fall is often the single most useful thing we can say.
    """
    weeds = load("weeds")
    if targets:
        weeds = [w for w in weeds if w["id"] in targets]

    recs: list[Rec] = []
    waiting: list[str] = []

    for weed in weeds:
        open_now, upcoming = [], []
        for w in weed["control_windows"]:
            for year_offset in (-1, 0, 1):
                start, end = resolve_window(w, clock, year_offset)
                if end < clock.today:
                    continue
                if start <= clock.today <= end:
                    open_now.append((w, start, end))
                elif (start - clock.today).days <= 120:
                    upcoming.append((w, start, end))
                break

        if open_now:
            # Prefer hands-on methods, even at some cost in effectiveness. The app
            # doesn't recommend products - see docs/recommendation-logic.md section 10.
            def rank(entry: tuple) -> float:
                window = entry[0]
                bonus = 0.15 if window["method_type"] == "manual" else 0.0
                return window["effectiveness"] + bonus

            w, start, end = max(open_now, key=rank)
            remaining = (end - clock.today).days
            when = f"Now through {end:%b %-d}"
            if remaining <= 21:
                when += f" - about {remaining} days left"

            # Identification and the label caveat are context, not steps - keeping them
            # out of the numbered list so "How to spot it" doesn't read as an action.
            notes = [f"How to spot it: {weed['id_hints']}"]
            if w["method_type"] == "chemical":
                notes.append(LABEL_NOTE)

            recs.append(
                Rec(
                    what=f"{weed['name']}: {w['label'].lower()}",
                    when=when,
                    why=weed["key_fact"],
                    how=[w["instruction"]],
                    difficulty="Easy" if w["effectiveness"] >= 0.7 else "Moderate",
                    score=w["effectiveness"],
                    status="open",
                    category=weed["type"],
                    notes=notes,
                )
            )
        elif upcoming:
            w, start, end = min(upcoming, key=lambda t: t[1])
            days_out = (start - clock.today).days
            waiting.append(
                f"{weed['name']}: nothing worth doing yet. "
                f"Best window opens in about {days_out} days ({start:%b %-d}) - {w['label'].lower()}."
            )

    recs.sort(key=lambda r: r.score, reverse=True)
    return recs[:limit], waiting
