"use client";

import { useSearchParams } from "next/navigation";
import { tornEdges } from "./Botanicals";
import ClockSummary from "./ClockSummary";
import GardenForm from "./GardenForm";
import RecommendationCard from "./RecommendationCard";
import { GOALS, recommendPlants, recommendWeedActions } from "@/lib/engine";
import { buildClock } from "@/lib/garden-clock";
import type { GoalKey, Recommendation } from "@/lib/types";

/**
 * Everything runs in the browser off the query string: the form is a plain GET, so every
 * result is a shareable URL, and the site can be hosted as static files. Running client-side
 * also means "today" is the visitor's date, not the date the site was built.
 */
export default function GardenGuide() {
  const params = useSearchParams();
  const zip = params.get("zip")?.trim() ?? "";
  const goalParam = params.get("goal")?.trim() ?? "";
  const goal = goalParam in GOALS ? (goalParam as GoalKey) : null;
  const have = params.getAll("have");

  const submitted = /^\d{5}$/.test(zip) && goal !== null;
  const clock = submitted ? buildClock(zip) : null;

  let recommendations: Recommendation[] = [];
  let waiting: string[] = [];

  if (clock && goal) {
    if (GOALS[goal].engine === "intervention") {
      ({ recommendations, waiting } = recommendWeedActions(clock));
    } else {
      recommendations = recommendPlants(clock, goal, have);
    }
  }

  return (
    <>
      <GardenForm zip={zip} goal={goal} have={have} />

      {clock && goal && (
        <div className="mt-16 sm:mt-24">
          <ClockSummary clock={clock} />

          <section className="mt-20 sm:mt-28">
            <div className="grid grid-cols-12 gap-x-4 pb-8">
              <h2 className="display col-span-12 text-5xl sm:text-7xl lg:col-span-9 lg:col-start-2">
                {recommendations.length > 0
                  ? GOALS[goal].label
                  : "Nothing worth doing right now"}
              </h2>
            </div>

            {recommendations.length > 0 ? (
              <div className="border-b border-rule-strong">
                {recommendations.map((rec, i) => (
                  <RecommendationCard key={rec.what} rec={rec} index={i + 1} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-12 border-t border-rule-strong pt-8">
                <p className="col-span-12 max-w-xl text-lg leading-relaxed sm:col-span-8 lg:col-start-3">
                  Your growing season has wrapped up for this goal. Check back in a few
                  weeks — planting windows open on a schedule, and we&rsquo;ll show you the
                  moment one does.
                </p>
              </div>
            )}
          </section>

          {waiting.length > 0 && (
            <section className="rise relative mt-20 grid grid-cols-12 gap-x-4 sm:mt-24">
              <div
                aria-hidden
                className="absolute inset-0 -left-4 -right-4 bg-lichen/60 sm:-left-8 sm:-right-8 lg:left-[8%] lg:right-0"
                style={{ clipPath: tornEdges(31, 9) }}
              />
              <div className="relative col-span-12 px-0 py-12 sm:py-14 lg:col-span-8 lg:col-start-3">
                <p className="micro text-soon">Coming up</p>
                <h2 className="display mt-3 text-4xl sm:text-5xl">
                  Not yet — wait for the right window
                </h2>
                <p className="mt-3 text-ink-soft">
                  Acting now would waste your effort. Here&rsquo;s when it pays off.
                </p>
                <ul className="mt-8 border-t border-rule-strong">
                  {waiting.map((line) => (
                    <li key={line} className="flex gap-4 border-b border-rule py-4 leading-relaxed">
                      <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full border border-soon" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
