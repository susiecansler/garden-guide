import { PLANT_OPTIONS } from "@/lib/engine";
import type { GoalKey } from "@/lib/types";

/** Plain-English goal labels. The engine's internal labels are more technical. */
const GOAL_CHOICES: Array<{ key: GoalKey; label: string; desc: string }> = [
  { key: "food", label: "Grow food", desc: "Vegetables and herbs you can eat" },
  { key: "fun", label: "Something new & fun", desc: "Flowers with personality" },
  { key: "pollinators", label: "Help pollinators", desc: "Bees, butterflies, birds" },
  { key: "easy", label: "Low effort, low water", desc: "Plant it and mostly forget it" },
  { key: "weeds", label: "Deal with weeds", desc: "What to do, and when" },
];

export default function GardenForm({
  zip,
  goal,
  have,
}: {
  zip: string;
  goal: GoalKey | null;
  have: string[];
}) {
  return (
    <form
      method="GET"
      className="rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-sm"
    >
      <div className="mb-7">
        <label htmlFor="zip" className="block font-serif text-xl mb-1">
          Where&rsquo;s your garden?
        </label>
        <p className="text-sm text-muted mb-3">
          Your zip code tells us your frost dates — that&rsquo;s what decides timing.
        </p>
        <input
          id="zip"
          name="zip"
          required
          inputMode="numeric"
          pattern="[0-9]{5}"
          maxLength={5}
          defaultValue={zip}
          placeholder="37211"
          className="w-40 rounded-lg border border-line bg-paper px-4 py-3 text-lg
                     tracking-wider tabular-nums focus:border-forest focus:outline-none
                     focus:ring-2 focus:ring-forest/25"
        />
      </div>

      <fieldset className="mb-7">
        <legend className="font-serif text-xl mb-1">What do you want to do?</legend>
        <p className="text-sm text-muted mb-3">Pick one.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {GOAL_CHOICES.map((choice) => (
            <label
              key={choice.key}
              className="goal-card cursor-pointer rounded-xl border border-line
                         bg-paper px-4 py-3 transition-colors hover:border-sage"
            >
              <input
                type="radio"
                name="goal"
                value={choice.key}
                defaultChecked={goal === choice.key}
                className="sr-only"
                required
              />
              <span className="block font-medium">{choice.label}</span>
              <span className="goal-desc block text-sm text-muted">{choice.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <details className="mb-7 group" open={have.length > 0}>
        <summary className="cursor-pointer font-serif text-xl marker:text-sage">
          Already growing something?{" "}
          <span className="font-sans text-sm font-normal text-muted">(optional)</span>
        </summary>
        <p className="mt-1 mb-3 text-sm text-muted">
          We&rsquo;ll skip what you have and suggest things that pair well with it.
        </p>
        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-3">
          {PLANT_OPTIONS.map((plant) => (
            <label key={plant.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="have"
                value={plant.id}
                defaultChecked={have.includes(plant.id)}
                className="size-4 accent-[var(--forest)]"
              />
              {plant.name}
            </label>
          ))}
        </div>
      </details>

      <button
        type="submit"
        className="rounded-xl bg-forest px-6 py-3 font-medium text-paper
                   transition-opacity hover:opacity-90 focus:outline-none
                   focus:ring-2 focus:ring-forest/40 focus:ring-offset-2
                   focus:ring-offset-card"
      >
        Show me what to plant
      </button>
    </form>
  );
}
