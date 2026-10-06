import { formatDate } from "@/lib/garden-clock";
import type { GardenClock } from "@/lib/types";
import { FrostMark, LeafScan, tornEdges } from "./Botanicals";

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** Position of a date along the calendar year, 0–100. */
function yearPct(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1).getTime();
  const end = new Date(date.getFullYear() + 1, 0, 1).getTime();
  const pct = ((date.getTime() - start) / (end - start)) * 100;
  return Math.round(Math.min(100, Math.max(0, pct)) * 10) / 10;
}

/**
 * The "here's your garden" spread. Leads with frost-free days left, because that single
 * number does most of the work in the engine — see docs/recommendation-logic.md.
 */
export default function ClockSummary({ clock }: { clock: GardenClock }) {
  const left = clock.daysToFirstFrost;
  const last = yearPct(clock.lastFrost);
  const first = yearPct(clock.firstFrost);
  const today = yearPct(clock.today);

  return (
    <section className="rise relative mx-[calc(50%-50vw)] overflow-hidden">
      <div className="absolute inset-0 bg-parchment" style={{ clipPath: tornEdges(21, 10) }} />
      <LeafScan
        className="pointer-events-none absolute -right-10 -top-16 h-[130%] -rotate-[28deg] text-moss opacity-[0.14]"
        seed={9}
      />

      <div className="relative mx-auto grid max-w-[1240px] grid-cols-12 gap-x-4 gap-y-8 px-4 py-14 sm:px-8 sm:py-20">
        <div className="col-span-12 md:col-span-6 lg:col-span-5 lg:col-start-2">
          <p className="micro text-ink-soft">Your garden</p>
          <h2 className="display mt-3 text-5xl sm:text-6xl">{clock.place}</h2>
          <div className="micro mt-5 flex flex-wrap gap-x-5 gap-y-2 text-ink-soft">
            <span>
              Zone <span className="text-ink">{clock.zone}</span>
            </span>
            <span className="h-3 w-px self-center bg-rule-strong" aria-hidden />
            <span className="text-ink">{clock.season}</span>
          </div>
        </div>

        <div className="col-span-12 md:col-span-6 md:text-right lg:col-span-5">
          {left >= 0 ? (
            <p className="flex items-end gap-4 md:justify-end">
              <span className="display text-[clamp(6rem,20vw,10.5rem)] text-fern tabular-nums">
                {left}
              </span>
              <span className="mb-3 max-w-[9ch] text-left font-serif text-2xl italic leading-tight">
                frost-free {left === 1 ? "day" : "days"} left
              </span>
            </p>
          ) : (
            <p className="display text-5xl italic text-fern sm:text-6xl">First frost has passed</p>
          )}
        </div>

        {/* Season line: the growing window between frosts, with today marked on it. */}
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <div className="relative h-24">
            <div
              className="absolute top-9 h-6 bg-avocado/35"
              style={{ left: `${last}%`, width: `${Math.max(0, first - last)}%` }}
            />
            <div className="absolute inset-x-0 top-12 h-px bg-rule-strong" />
            {MONTHS.map((m, i) => (
              <span
                key={i}
                aria-hidden
                className="micro absolute top-14 -translate-x-1/2 text-ink-soft/70"
                style={{ left: `${((i + 0.5) / 12) * 100}%` }}
              >
                {m}
              </span>
            ))}

            <div className="absolute top-0 -translate-x-1/2 text-center" style={{ left: `${last}%` }}>
              <FrostMark className="mx-auto size-4 text-eucalyptus" />
              <div className="mx-auto mt-1 h-8 w-px bg-ink/40" />
            </div>
            <div className="absolute top-0 -translate-x-1/2 text-center" style={{ left: `${first}%` }}>
              <FrostMark className="mx-auto size-4 text-eucalyptus" />
              <div className="mx-auto mt-1 h-8 w-px bg-ink/40" />
            </div>
            <div className="absolute top-[2.6rem] -translate-x-1/2" style={{ left: `${today}%` }}>
              <div className="size-3.5 rounded-full border-2 border-parchment bg-forest dark:bg-ink" />
            </div>
            <span
              className="micro absolute top-[4.75rem] -translate-x-1/2 whitespace-nowrap text-ink"
              style={{ left: `${Math.min(94, Math.max(6, today))}%` }}
            >
              Today
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-6 border-t border-rule pt-5 sm:max-w-md">
            <div>
              <dt className="micro text-ink-soft">Last spring frost</dt>
              <dd className="mt-1 font-serif text-2xl">{formatDate(clock.lastFrost)}</dd>
            </div>
            <div>
              <dt className="micro text-ink-soft">First fall frost</dt>
              <dd className="mt-1 font-serif text-2xl">{formatDate(clock.firstFrost)}</dd>
            </div>
          </dl>

          {clock.approximate && (
            <p className="mt-6 max-w-lg border-l-2 border-olive pl-4 text-sm leading-relaxed text-ink-soft">
              <strong className="font-medium text-ink">Rough estimate.</strong> We don&rsquo;t have exact
              data for {clock.zipCode} yet, so these dates are a regional guess. Treat the
              timing as approximate.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
