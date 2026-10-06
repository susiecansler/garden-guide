import { PLANT_OPTIONS } from "@/lib/engine";
import type { GoalKey } from "@/lib/types";
import { Arrow } from "./Botanicals";
import HavePicker from "./HavePicker";

/** Plain-English goal labels. The engine's internal labels are more technical. */
const GOAL_CHOICES: Array<{ key: GoalKey; label: string; desc: string }> = [
  { key: "food", label: "Grow food", desc: "Vegetables and herbs you can eat" },
  { key: "fun", label: "Something new & fun", desc: "Flowers with personality" },
  { key: "pollinators", label: "Help pollinators", desc: "Bees, butterflies, birds" },
  { key: "easy", label: "Low effort, low water", desc: "Plant it and mostly forget it" },
  { key: "weeds", label: "Deal with weeds", desc: "What to do, and when" },
];

/** One numbered row of the form: index in the margin, content on the offset grid. */
function Step({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-12 gap-x-4 border-t border-rule-strong pt-5 pb-10 sm:pt-6 sm:pb-12">
      <span className="display col-span-12 mb-3 text-2xl text-ink-soft sm:col-span-2 sm:mb-0 sm:text-4xl lg:col-span-1 lg:col-start-2">
        {n}
      </span>
      <div className="col-span-12 sm:col-span-10 lg:col-span-9">{children}</div>
    </div>
  );
}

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
    <form method="GET" className="relative">
      <Step n="01">
        <div className="grid gap-x-10 gap-y-5 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <label htmlFor="zip" className="block font-serif text-3xl leading-tight sm:text-4xl">
              Where&rsquo;s your garden?
            </label>
            <p className="mt-2 max-w-sm text-ink-soft">
              Your zip code tells us your frost dates — that&rsquo;s what decides timing.
            </p>
          </div>
          <input
            id="zip"
            name="zip"
            required
            inputMode="numeric"
            pattern="[0-9]{5}"
            maxLength={5}
            defaultValue={zip}
            placeholder="37211"
            className="w-[5.2ch] border-0 border-b-2 border-ink bg-transparent pb-1 font-serif
                       text-6xl tracking-tight tabular-nums text-ink placeholder:text-ink/25
                       focus:border-fern focus:outline-none sm:text-7xl"
          />
        </div>
      </Step>

      <Step n="02">
        <fieldset>
          <legend className="font-serif text-3xl leading-tight sm:text-4xl">
            What do you want to do?
          </legend>
          <p className="micro mt-3 text-ink-soft">Pick one.</p>
          <div className="mt-6 grid border-t border-rule sm:grid-cols-2 lg:grid-cols-3">
            {GOAL_CHOICES.map((choice, i) => (
              <label
                key={choice.key}
                className="goal-option relative flex cursor-pointer gap-4 border-b border-rule px-3 py-5
                           sm:border-r sm:[&:nth-child(2n)]:border-r-0 lg:[&:nth-child(2n)]:border-r
                           lg:[&:nth-child(3n)]:border-r-0"
              >
                <input
                  type="radio"
                  name="goal"
                  value={choice.key}
                  defaultChecked={goal === choice.key}
                  className="sr-only"
                  required
                />
                <span className="micro w-5 shrink-0 pt-1.5 tabular-nums opacity-70">
                  {String.fromCharCode(97 + i)}.
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-xl leading-snug sm:text-2xl">
                    {choice.label}
                  </span>
                  <span className="goal-desc mt-1 block text-sm text-ink-soft">{choice.desc}</span>
                </span>
                <span
                  aria-hidden
                  className="goal-mark mt-2.5 size-2.5 shrink-0 rounded-full border border-current"
                />
              </label>
            ))}
          </div>
        </fieldset>
      </Step>

      <Step n="03">
        <details className="group" open={have.length > 0}>
          <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-serif text-3xl leading-tight sm:text-4xl">
              Already growing something?
            </span>
            <span className="micro text-ink-soft">(optional)</span>
            <span
              aria-hidden
              className="summary-sign grid size-10 shrink-0 place-items-center rounded-full border
                         border-fern text-fern transition-[transform,background-color,color]
                         duration-300 group-hover:bg-fern group-hover:text-cream"
            >
              <Arrow className="h-3 w-5 rotate-90" />
            </span>
          </summary>
          <p className="mt-3 max-w-md text-ink-soft">
            We&rsquo;ll skip what you have and suggest things that pair well with it.
          </p>
          <HavePicker options={PLANT_OPTIONS} initial={have} />
        </details>
      </Step>

      <div className="grid grid-cols-12 border-t border-rule-strong pt-6">
        <div className="col-span-12 sm:col-span-10 sm:col-start-3 lg:col-span-9 lg:col-start-3">
          <button
            type="submit"
            className="group inline-flex items-center gap-4 rounded-[2px] bg-btn px-7 py-4
                       text-base font-medium text-on-btn transition-[gap] duration-300
                       hover:gap-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-fern
                       focus-visible:ring-offset-4 focus-visible:ring-offset-cream"
          >
            Show me what to plant
            <Arrow className="h-3 w-5" />
          </button>
        </div>
      </div>
    </form>
  );
}
