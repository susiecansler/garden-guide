export type GoalKey = "food" | "fun" | "pollinators" | "easy" | "weeds";

export type FrostRef = "last_frost" | "first_frost";

export interface WindowPoint {
  ref: FrostRef;
  offset_days: number;
}

export interface PlantingWindow {
  method: string;
  start: WindowPoint;
  end: WindowPoint;
}

export interface Plant {
  id: string;
  name: string;
  scientific_name: string;
  category: string;
  type: string;
  zone_min: number;
  zone_max: number;
  sun: string;
  days_to_maturity: number | null;
  frost_tolerant: boolean;
  difficulty: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  windows: PlantingWindow[];
  why: string;
  how: string[];
}

export interface ControlWindow {
  method: string;
  /** Hands-on vs. involves a product. See docs/recommendation-logic.md section 9. */
  method_type: "manual" | "chemical";
  start: WindowPoint;
  end: WindowPoint;
  effectiveness: number;
  label: string;
  instruction: string;
}

export interface Weed {
  id: string;
  name: string;
  scientific_name: string;
  type: string;
  id_hints: string;
  key_fact: string;
  control_windows: ControlWindow[];
}

export interface GardenClock {
  zipCode: string;
  place: string;
  zone: string;
  zoneNum: number;
  today: Date;
  lastFrost: Date;
  firstFrost: Date;
  /** True when the zip wasn't in the demo table and we fell back to a regional guess. */
  approximate: boolean;
  daysToFirstFrost: number;
  season: string;
}

export interface Recommendation {
  /** Plant or weed id; also the photo filename in public/plants. */
  id: string;
  /** Plain plant or weed name, for photo alt text. */
  name: string;
  what: string;
  when: string;
  why: string;
  how: string[];
  difficulty: string;
  score: number;
  status: "open" | "soon";
  category: string;
  /** Scientific name, shown as field-guide metadata. */
  latin: string;
  notes: string[];
}

export interface RecommendResult {
  clock: GardenClock;
  goalLabel: string;
  recommendations: Recommendation[];
  /** Weeds whose best window hasn't opened yet - deliberately part of the answer. */
  waiting: string[];
  excluded: string[];
}
