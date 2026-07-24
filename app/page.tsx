import ClockSummary from "./components/ClockSummary";
import GardenForm from "./components/GardenForm";
import RecommendationCard from "./components/RecommendationCard";
import { GOALS, recommendPlants, recommendWeedActions } from "@/lib/engine";
import { buildClock, DEMO_ZIP_LIST } from "@/lib/garden-clock";
import type { GoalKey, Recommendation } from "@/lib/types";

/**
 * Everything runs server-side off the query string: the form is a plain GET, so the core
 * flow needs no client JavaScript and every result is a shareable URL.
 */
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function all(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const zip = first(params.zip);
  const goalParam = first(params.goal);
  const goal = goalParam in GOALS ? (goalParam as GoalKey) : null;
  const have = all(params.have);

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
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-16">
      <header className="mb-10">
        <h1 className="font-serif text-4xl sm:text-5xl">Garden Guide</h1>
        <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted">
          Tell us where you are and what you want. We&rsquo;ll tell you what to plant and,
          more importantly, <em className="not-italic font-medium text-ink">when</em>.
        </p>
      </header>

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

      <footer className="mt-14 border-t border-line pt-6 text-sm leading-relaxed text-muted">
        <p>
          <strong className="text-ink">Early prototype.</strong> Planting dates come from
          hand-entered seed data that hasn&rsquo;t been verified against horticultural
          sources — don&rsquo;t bet a season on it. Exact zone data exists for{" "}
          {DEMO_ZIP_LIST.length} zip codes so far ({DEMO_ZIP_LIST.slice(0, 3).join(", ")},
          and {DEMO_ZIP_LIST.length - 3} more); anything else gets a regional estimate.
        </p>
        <p className="mt-3">
          We give planting and timing guidance. We don&rsquo;t judge whether anything is
          safe to eat, and we don&rsquo;t give instructions for applying products.
        </p>
      </footer>
    </main>
  );
}
