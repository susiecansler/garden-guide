"use client";

import { useSearchParams } from "next/navigation";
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
        <div className="mt-10 space-y-6">
          <ClockSummary clock={clock} />

          <div>
            <h2 className="mb-4 font-serif text-2xl">
              {recommendations.length > 0
                ? GOALS[goal].label
                : "Nothing worth doing right now"}
            </h2>

            {recommendations.length > 0 ? (
              <div className="space-y-4">
                {recommendations.map((rec, i) => (
                  <RecommendationCard key={rec.what} rec={rec} index={i + 1} />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-line bg-card p-6 leading-relaxed">
                Your growing season has wrapped up for this goal. Check back in a few
                weeks — planting windows open on a schedule, and we&rsquo;ll show you the
                moment one does.
              </p>
            )}
          </div>

          {waiting.length > 0 && (
            <section className="rounded-2xl border border-line bg-soon p-6 sm:p-7">
              <h2 className="font-serif text-xl">Not yet — wait for the right window</h2>
              <p className="mt-1 text-sm text-muted">
                Acting now would waste your effort. Here&rsquo;s when it pays off.
              </p>
              <ul className="mt-4 space-y-3">
                {waiting.map((line) => (
                  <li key={line} className="flex gap-3 leading-relaxed">
                    <span className="text-clay" aria-hidden>
                      &bull;
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
