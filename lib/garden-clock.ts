/**
 * Zip code + today's date -> the garden clock.
 *
 * The garden clock is the foundation of every recommendation: it answers "where am I
 * right now relative to my own frost dates, and how much growing time is left?"
 *
 * NOTE: the zone and frost data here is approximate demo data. Production needs the USDA
 * 2023 hardiness map (zip -> zone) and NOAA climate normals (station -> frost dates).
 * See docs/data-and-costs.md section 1 - both are public domain and should be baked into
 * a shipped lookup table rather than fetched at runtime.
 *
 * Ported from prototype/garden_clock.py. Keep the two in sync.
 */

import type { GardenClock } from "./types";

/** A handful of real zips so the app can be exercised across the country. */
const DEMO_ZIPS: Record<string, [string, string]> = {
  "04101": ["Portland, ME", "5b"],
  "02108": ["Boston, MA", "7a"],
  "10001": ["New York, NY", "7b"],
  "20001": ["Washington, DC", "7b"],
  "30301": ["Atlanta, GA", "8a"],
  "33101": ["Miami, FL", "11a"],
  "37211": ["Nashville, TN", "7b"],
  "55401": ["Minneapolis, MN", "4b"],
  "60601": ["Chicago, IL", "6a"],
  "78701": ["Austin, TX", "8b"],
  "80202": ["Denver, CO", "6a"],
  "85001": ["Phoenix, AZ", "9b"],
  "94102": ["San Francisco, CA", "10a"],
  "97201": ["Portland, OR", "8b"],
  "98101": ["Seattle, WA", "8b"],
};

export const DEMO_ZIP_LIST = Object.keys(DEMO_ZIPS).sort();

/** Crude first-digit fallback so any zip produces something. Flagged as approximate. */
const REGION_FALLBACK: Record<string, [string, string]> = {
  "0": ["New England", "6a"],
  "1": ["NY / PA", "6b"],
  "2": ["Mid-Atlantic", "7b"],
  "3": ["Southeast", "8a"],
  "4": ["Ohio Valley", "6a"],
  "5": ["Upper Midwest", "4b"],
  "6": ["Central Plains", "6a"],
  "7": ["South Central", "8a"],
  "8": ["Mountain West", "5b"],
  "9": ["West Coast", "9a"],
};

/** Whole-zone midpoint frost dates: zone -> [[last month, day], [first month, day]] */
const ZONE_FROST: Record<number, [[number, number], [number, number]]> = {
  3: [[5, 15], [9, 15]],
  4: [[5, 8], [9, 27]],
  5: [[4, 30], [10, 8]],
  6: [[4, 20], [10, 20]],
  7: [[4, 5], [11, 1]],
  8: [[3, 20], [11, 15]],
  9: [[2, 20], [12, 5]],
  10: [[1, 15], [12, 20]],
  11: [[1, 1], [12, 31]],
};

export function parseZone(zone: string): [number, string] {
  const digits = zone.replace(/\D/g, "");
  const last = zone[zone.length - 1];
  const half = /[a-z]/i.test(last) ? last.toLowerCase() : "";
  return [parseInt(digits, 10), half];
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function daysBetween(from: Date, to: Date): number {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / MS_PER_DAY);
}

function frostDatesForYear(zone: string, year: number): [Date, Date] {
  const [rawNum, half] = parseZone(zone);
  const zoneNum = Math.max(3, Math.min(11, rawNum));
  const [[lm, ld], [fm, fd]] = ZONE_FROST[zoneNum];

  // The 'a' half of a zone is the colder one: later spring frost, earlier fall frost.
  const shift = half === "a" ? 7 : half === "b" ? -7 : 0;
  return [
    addDays(new Date(year, lm - 1, ld), shift),
    addDays(new Date(year, fm - 1, fd), -shift),
  ];
}

function seasonLabel(today: Date, lastFrost: Date, firstFrost: Date): string {
  if (today < lastFrost) return "Before last frost";
  if (today > firstFrost) return "After first frost";
  const span = daysBetween(lastFrost, firstFrost) || 1;
  const frac = daysBetween(lastFrost, today) / span;
  if (frac < 0.25) return "Early season";
  if (frac < 0.6) return "Mid season";
  if (frac < 0.85) return "Late season";
  return "Season winding down";
}

export function buildClock(zipCode: string, today: Date = new Date()): GardenClock {
  const zip = zipCode.trim().slice(0, 5);
  const known = DEMO_ZIPS[zip];
  const [place, zone] = known ?? REGION_FALLBACK[zip[0]] ?? ["Unknown region", "7a"];

  const [lastFrost, firstFrost] = frostDatesForYear(zone, today.getFullYear());
  const [zoneNum] = parseZone(zone);

  return {
    zipCode: zip,
    place,
    zone,
    zoneNum,
    today,
    lastFrost,
    firstFrost,
    approximate: !known,
    daysToFirstFrost: daysBetween(today, firstFrost),
    season: seasonLabel(today, lastFrost, firstFrost),
  };
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
