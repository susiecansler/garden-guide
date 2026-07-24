import { formatDate } from "@/lib/garden-clock";
import type { GardenClock } from "@/lib/types";

/**
 * The "here's your garden" card. Leads with frost-free days left, because that single
 * number does most of the work in the engine — see docs/recommendation-logic.md.
 */
export default function ClockSummary({ clock }: { clock: GardenClock }) {
  const left = clock.daysToFirstFrost;

  return (
    <section className="rounded-2xl border border-line bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-serif text-2xl">{clock.place}</h2>
        <span className="text-sm text-muted">
          Zone {clock.zone} · {clock.season}
        </span>
      </div>

      <p className="mt-4 font-serif text-3xl text-forest">
        {left >= 0 ? (
          <>
            {left} frost-free {left === 1 ? "day" : "days"} left
          </>
        ) : (
          <>First frost has passed</>
        )}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm">
        <div>
          <dt className="text-muted">Last spring frost</dt>
          <dd className="mt-0.5 text-base">{formatDate(clock.lastFrost)}</dd>
        </div>
        <div>
          <dt className="text-muted">First fall frost</dt>
          <dd className="mt-0.5 text-base">{formatDate(clock.firstFrost)}</dd>
        </div>
      </dl>

      {clock.approximate && (
        <p className="mt-5 rounded-lg bg-soon px-4 py-3 text-sm text-muted">
          <strong className="text-ink">Rough estimate.</strong> We don&rsquo;t have exact
          data for {clock.zipCode} yet, so these dates are a regional guess. Treat the
          timing as approximate.
        </p>
      )}
    </section>
  );
}
