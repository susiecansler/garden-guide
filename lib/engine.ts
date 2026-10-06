/**
 * The recommendation engines.
 *
 * Two of them, sharing the garden clock:
 *   - planting engine     -> "put these in the ground"
 *   - intervention engine -> "do this to what's already there"
 *
 * Ported from prototype/engine.py. Both read the same JSON in data/, so the reference
 * implementation and the app can't drift. See docs/recommendation-logic.md.
 */

import plantsData from "@/data/plants.json";
import gardenPlantsData from "@/data/garden-plants.json";
import weedsData from "@/data/weeds.json";
import { addDays, daysBetween, formatDate } from "./garden-clock";
import type {
  ControlWindow,
  GardenClock,
  GoalKey,
  Plant,
  PlantingWindow,
  Recommendation,
  Weed,
  WindowPoint,
} from "./types";

// Cast through `unknown`: TypeScript widens JSON literals (difficulty becomes `number`,
// method_type becomes `string`), so it can't verify these against the narrower types in
// types.ts. The data is hand-entered and unvalidated either way - see data/plants.json.
const PLANTS = plantsData.plants as unknown as Plant[];
const WEEDS = weedsData.weeds as unknown as Weed[];

/** Everyday plants people may already grow. Never recommended; they inform the variety nudge. */
const GARDEN_PLANTS = gardenPlantsData.plants as Array<{
  id: string;
  name: string;
  latin: string;
  category: string;
  aliases: string[];
}>;
const CORE_ALIASES = gardenPlantsData.core_aliases as Record<string, string[]>;

/** How far ahead we'll surface a not-yet-open planting window. */
const HORIZON_DAYS = 45;

/** Extra days a frost-tolerant crop can keep growing past the first frost date. */
const FROST_GRACE_DAYS = 21;

/** Appended whenever a recommendation involves a product. We give timing, never dosing. */
const LABEL_NOTE =
  "Follow the directions on whatever product you choose — we don't give application instructions.";

interface Goal {
  label: string;
  engine: "planting" | "intervention";
  /** Hard qualifier: a plant must carry at least one of these to be relevant at all. */
  require: string[];
  /** Ranking weights only. Kept separate from `require` so a modifier like 'fast' can't
   *  make a zinnia count as food. */
  tags: Record<string, number>;
  weights: { timing: number; goal: number; ease: number; context: number };
}

export const GOALS: Record<GoalKey, Goal> = {
  food: {
    label: "Grow food",
    engine: "planting",
    require: ["edible"],
    tags: { edible: 1.0, productive: 0.5, fast: 0.4 },
    weights: { timing: 0.4, goal: 0.3, ease: 0.2, context: 0.1 },
  },
  fun: {
    label: "Add new & fun plants",
    engine: "planting",
    require: ["showy", "unusual", "fragrant", "cut_flower"],
    tags: { showy: 1.0, unusual: 0.8, fragrant: 0.5, cut_flower: 0.5 },
    weights: { timing: 0.35, goal: 0.3, ease: 0.25, context: 0.1 },
  },
  pollinators: {
    label: "Attract pollinators",
    engine: "planting",
    require: ["pollinator", "host_plant"],
    tags: { pollinator: 1.0, native_east: 0.8, long_bloom: 0.6, host_plant: 0.7 },
    weights: { timing: 0.35, goal: 0.35, ease: 0.2, context: 0.1 },
  },
  easy: {
    label: "Low-maintenance & low-water",
    engine: "planting",
    require: ["drought_tolerant", "low_care"],
    tags: { drought_tolerant: 1.0, low_care: 1.0, beginner_win: 0.6 },
    weights: { timing: 0.3, goal: 0.35, ease: 0.3, context: 0.05 },
  },
  weeds: {
    label: "Control weeds",
    engine: "intervention",
    require: [],
    tags: {},
    weights: { timing: 0, goal: 0, ease: 0, context: 0 },
  },
};

/** Kept in code rather than the data file: it's a relationship, not a plant attribute. */
const COMPANIONS: Record<string, string[]> = {
  basil: ["tomato"],
  tomato: ["basil", "bush_beans"],
  bush_beans: ["tomato", "radish"],
  radish: ["lettuce", "bush_beans"],
  lettuce: ["radish", "spinach"],
  spinach: ["lettuce"],
  zinnia: ["tomato", "bush_beans"],
  cosmos: ["tomato"],
};

const METHOD_VERBS: Record<string, string> = {
  direct_sow: "Sow",
  transplant: "Plant",
  plant_bulbs: "Plant",
  plant_cloves: "Plant",
};

const DIFFICULTY_WORDS: Record<number, string> = {
  1: "Easy",
  2: "Easy",
  3: "Moderate",
  4: "Involved",
  5: "Advanced",
};

// ---------------------------------------------------------------------------------------
// Window resolution
// ---------------------------------------------------------------------------------------

function resolvePoint(point: WindowPoint, clock: GardenClock, yearOffset: number): Date {
  const base = point.ref === "last_frost" ? clock.lastFrost : clock.firstFrost;
  const shifted = new Date(base.getTime());
  shifted.setFullYear(shifted.getFullYear() + yearOffset);
  return addDays(shifted, point.offset_days);
}

function resolveWindow(
  window: PlantingWindow | ControlWindow,
  clock: GardenClock,
  yearOffset: number,
): [Date, Date] {
  return [
    resolvePoint(window.start, clock, yearOffset),
    resolvePoint(window.end, clock, yearOffset),
  ];
}

/** How well does *now* line up with this window? Null means it isn't in play. */
function scoreTiming(
  today: Date,
  start: Date,
  end: Date,
): { timing: number; status: "open" | "soon" } | null {
  if (start <= today && today <= end) {
    const remaining = daysBetween(today, end);
    // Still full marks when open; a closing window gets flagged, not penalized much.
    return { timing: remaining <= 14 ? 0.9 : 1.0, status: "open" };
  }
  if (today < start) {
    const daysOut = daysBetween(today, start);
    if (daysOut > HORIZON_DAYS) return null;
    return { timing: 0.6 - 0.2 * (daysOut / HORIZON_DAYS), status: "soon" };
  }
  return null;
}

function firstFrostAfter(clock: GardenClock, when: Date): Date {
  const frost = new Date(clock.firstFrost.getTime());
  while (when > frost) frost.setFullYear(frost.getFullYear() + 1);
  return frost;
}

function maturesInTime(plant: Plant, clock: GardenClock, plantDate: Date): boolean {
  const dtm = plant.days_to_maturity;
  if (!dtm) return true; // perennials and bulbs aren't racing the frost
  let available = daysBetween(plantDate, firstFrostAfter(clock, plantDate));
  if (plant.frost_tolerant) available += FROST_GRACE_DAYS;
  return available >= dtm;
}

interface BestWindow {
  timing: number;
  status: "open" | "soon";
  start: Date;
  end: Date;
  method: string;
}

function bestWindow(plant: Plant, clock: GardenClock): BestWindow | null {
  let best: BestWindow | null = null;
  for (const w of plant.windows) {
    for (const yearOffset of [-1, 0, 1]) {
      const [start, end] = resolveWindow(w, clock, yearOffset);
      if (end < clock.today) continue;
      const scored = scoreTiming(clock.today, start, end);
      if (!scored) continue;

      const plantDate = clock.today > start ? clock.today : start;
      if (!maturesInTime(plant, clock, plantDate)) continue;

      if (!best || scored.timing > best.timing) {
        best = { timing: scored.timing, status: scored.status, start, end, method: w.method };
      }
    }
  }
  return best;
}

// ---------------------------------------------------------------------------------------
// Planting engine
// ---------------------------------------------------------------------------------------

function goalFit(plant: Plant, goal: Goal): number {
  const weights = Object.entries(goal.tags);
  if (weights.length === 0) return 0;
  const earned = weights.reduce(
    (sum, [tag, w]) => sum + (plant.tags.includes(tag) ? w : 0),
    0,
  );
  return Math.min(1, earned / Math.max(...Object.values(goal.tags)));
}

function easeScore(plant: Plant): number {
  return (5 - plant.difficulty) / 4;
}

function contextScore(
  plant: Plant,
  existing: string[],
  existingCats: Set<string>,
): { score: number; notes: string[] } {
  let score = 0.5;
  const notes: string[] = [];
  const partners = (COMPANIONS[plant.id] ?? []).filter((p) => existing.includes(p));
  if (partners.length > 0) {
    score += 0.5;
    notes.push(`Grows well alongside your ${partners[0].replace(/_/g, " ")}.`);
  }
  if (existingCats.has(plant.category)) score -= 0.3; // nudge toward variety
  return { score: Math.max(0, Math.min(1, score)), notes };
}

function describeWhen(win: BestWindow, clock: GardenClock): string {
  if (win.status === "open") {
    const remaining = daysBetween(clock.today, win.end);
    if (remaining <= 14) {
      return `Now through ${formatDate(win.end)} — only about ${remaining} days left`;
    }
    return `Now through ${formatDate(win.end)}`;
  }
  const daysOut = daysBetween(clock.today, win.start);
  if (daysOut <= 7) return `Starting in about a week (${formatDate(win.start)})`;
  return `In about ${daysOut} days — ${formatDate(win.start)} through ${formatDate(win.end)}`;
}

/**
 * Greedy pick with a penalty for categories already represented.
 *
 * Without this, "grow food" in late summer returns five leafy greens, because leafy
 * greens all score identically well.
 */
function diversify(recs: Recommendation[], limit: number): Recommendation[] {
  const picked: Recommendation[] = [];
  const used = new Map<string, number>();
  const pool = [...recs];

  while (pool.length > 0 && picked.length < limit) {
    let bestIndex = 0;
    let bestAdjusted = -Infinity;
    pool.forEach((rec, i) => {
      const adjusted = rec.score - 0.25 * (used.get(rec.category) ?? 0);
      if (adjusted > bestAdjusted) {
        bestIndex = i;
        bestAdjusted = adjusted;
      }
    });
    const [chosen] = pool.splice(bestIndex, 1);
    used.set(chosen.category, (used.get(chosen.category) ?? 0) + 1);
    picked.push(chosen);
  }
  return picked;
}

export function recommendPlants(
  clock: GardenClock,
  goalKey: GoalKey,
  existing: string[],
  limit = 5,
): Recommendation[] {
  const goal = GOALS[goalKey];
  const { weights } = goal;
  const existingCats = new Set(
    [...PLANTS, ...GARDEN_PLANTS].filter((p) => existing.includes(p.id)).map((p) => p.category),
  );

  const scored: Recommendation[] = [];
  for (const plant of PLANTS) {
    // --- hard filters ---
    if (clock.zoneNum < plant.zone_min || clock.zoneNum > plant.zone_max) continue;
    if (existing.includes(plant.id)) continue;
    const win = bestWindow(plant, clock);
    if (!win) continue;
    // Relevance gate. Without this, a well-timed easy plant that does nothing for the
    // stated goal still outranks a middling one that does - sunflowers under "grow food".
    if (!goal.require.some((tag) => plant.tags.includes(tag))) continue;

    // --- scoring ---
    const fit = goalFit(plant, goal);
    const { score: ctx, notes } = contextScore(plant, existing, existingCats);
    const total =
      weights.timing * win.timing +
      weights.goal * fit +
      weights.ease * easeScore(plant) +
      weights.context * ctx;

    const verb = METHOD_VERBS[win.method] ?? "Plant";
    scored.push({
      id: plant.id,
      name: plant.name,
      what: `${verb} ${plant.name}`,
      when: describeWhen(win, clock),
      why: plant.why,
      how: plant.how,
      difficulty: DIFFICULTY_WORDS[plant.difficulty],
      score: total,
      status: win.status,
      category: plant.category,
      latin: plant.scientific_name,
      notes,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return diversify(scored, limit);
}

// ---------------------------------------------------------------------------------------
// Intervention engine (weeds)
// ---------------------------------------------------------------------------------------

/**
 * Returns actionable recommendations plus a "not yet" list.
 *
 * The waiting list is deliberately part of the output. Telling someone to wait until fall
 * is often the single most useful thing we can say.
 */
export function recommendWeedActions(
  clock: GardenClock,
  targets: string[] = [],
  limit = 5,
): { recommendations: Recommendation[]; waiting: string[] } {
  const weeds = targets.length > 0 ? WEEDS.filter((w) => targets.includes(w.id)) : WEEDS;

  const recs: Recommendation[] = [];
  const waiting: string[] = [];

  for (const weed of weeds) {
    const openNow: Array<[ControlWindow, Date, Date]> = [];
    const upcoming: Array<[ControlWindow, Date, Date]> = [];

    for (const w of weed.control_windows) {
      for (const yearOffset of [-1, 0, 1]) {
        const [start, end] = resolveWindow(w, clock, yearOffset);
        if (end < clock.today) continue;
        if (start <= clock.today && clock.today <= end) {
          openNow.push([w, start, end]);
        } else if (daysBetween(clock.today, start) <= 120) {
          upcoming.push([w, start, end]);
        }
        break;
      }
    }

    if (openNow.length > 0) {
      // Prefer hands-on methods, even at some cost in effectiveness. The app doesn't
      // recommend products - see docs/recommendation-logic.md section 9.
      const rank = ([w]: [ControlWindow, Date, Date]) =>
        w.effectiveness + (w.method_type === "manual" ? 0.15 : 0);
      const [w, , end] = openNow.reduce((a, b) => (rank(b) > rank(a) ? b : a));

      const remaining = daysBetween(clock.today, end);
      let when = `Now through ${formatDate(end)}`;
      if (remaining <= 21) when += ` — about ${remaining} days left`;

      // Identification and the label caveat are context, not steps - keeping them out
      // of the numbered list so "How to spot it" doesn't read as something to do.
      const notes = [`How to spot it: ${weed.id_hints}`];
      if (w.method_type === "chemical") notes.push(LABEL_NOTE);

      recs.push({
        id: weed.id,
        name: weed.name,
        what: `${weed.name}: ${w.label.toLowerCase()}`,
        when,
        why: weed.key_fact,
        how: [w.instruction],
        difficulty: w.effectiveness >= 0.7 ? "Easy" : "Moderate",
        score: w.effectiveness,
        status: "open",
        category: weed.type,
        latin: weed.scientific_name,
        notes,
      });
    } else if (upcoming.length > 0) {
      const [w, start] = upcoming.reduce((a, b) => (b[1] < a[1] ? b : a));
      const daysOut = daysBetween(clock.today, start);
      waiting.push(
        `${weed.name}: nothing worth doing yet. Best window opens in about ${daysOut} days ` +
          `(${formatDate(start)}) — ${w.label.toLowerCase()}.`,
      );
    }
  }

  recs.sort((a, b) => b.score - a.score);
  return { recommendations: recs.slice(0, limit), waiting };
}

/** Plant ids the UI can offer for the "what are you already growing?" field. */
/** Everything the "already growing" search can match: recommendable plants plus everyday ones. */
export const PLANT_OPTIONS = [
  ...PLANTS.map((p) => ({
    id: p.id,
    name: p.name,
    latin: p.scientific_name,
    aliases: CORE_ALIASES[p.id] ?? [],
  })),
  ...GARDEN_PLANTS.map(({ id, name, latin, aliases }) => ({ id, name, latin, aliases })),
].sort((a, b) => a.name.localeCompare(b.name));
