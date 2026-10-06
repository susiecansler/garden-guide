import { PHOTO_CREDITS } from "@/lib/photos";
import type { Recommendation } from "@/lib/types";
import { Sprig, tornEdges } from "./Botanicals";

const EFFORT_LEVEL: Record<string, number> = { Easy: 1, Moderate: 2, Involved: 3, Advanced: 4 };

/**
 * One recommendation as a field-guide entry, in the fixed WHAT / WHEN / WHY / HOW shape.
 *
 * "Do this now" vs "coming up" gets the strongest visual signal on the entry, because
 * timing is the whole point of the product. Entries alternate their offset on the grid so
 * the list reads like a magazine page, not a stack of identical cards.
 */
export default function RecommendationCard({
  rec,
  index,
}: {
  rec: Recommendation;
  index: number;
}) {
  const isOpen = rec.status === "open";
  const featured = index === 1 && isOpen;
  const shifted = index % 2 === 0;
  const effort = EFFORT_LEVEL[rec.difficulty] ?? 2;
  const credit = PHOTO_CREDITS[rec.id];

  return (
    <article
      className="rise relative grid grid-cols-12 gap-x-4 gap-y-5 border-t border-rule-strong py-10 sm:py-14"
      style={{ animationDelay: `${120 + index * 90}ms` }}
    >
      {featured && (
        <>
          <div
            aria-hidden
            className="absolute inset-y-4 -left-4 right-[-1rem] bg-now-wash sm:-left-8 lg:left-[4%] lg:right-[6%]"
            style={{ clipPath: tornEdges(index * 13 + 5, 8) }}
          />
          <Sprig
            className="pointer-events-none absolute -top-24 right-2 h-32 rotate-[18deg] text-botanical opacity-80 sm:right-[8%] lg:-top-28 lg:h-40"
            seed={index * 7}
          />
        </>
      )}

      {/* Margin: index numeral and timing status. */}
      <div
        className={`relative col-span-12 flex items-start gap-5 sm:col-span-2 sm:flex-col sm:gap-4 ${
          shifted ? "lg:col-start-2" : ""
        }`}
      >
        <span
          className={`display text-6xl tabular-nums sm:text-7xl ${
            isOpen ? "text-now" : "text-transparent [-webkit-text-stroke:1px_var(--soon)]"
          }`}
        >
          {String(index).padStart(2, "0")}
        </span>
        <span
          className={`micro mt-3 flex items-center gap-2 sm:mt-0 ${isOpen ? "text-now" : "text-soon"}`}
        >
          <span
            aria-hidden
            className={`size-2 rounded-full ${isOpen ? "bg-now" : "border border-current"}`}
          />
          {isOpen ? "Do this now" : "Coming up"}
        </span>
      </div>

      {/* Photo: a torn-edge crop, tilted, breaking left out of the margin column. */}
      {credit && (
        <figure className="relative col-span-12 sm:col-span-10 sm:col-start-3 lg:col-span-3 lg:col-start-10 lg:row-start-1 lg:-ml-10">
          <div
            className={`relative aspect-[4/3] overflow-hidden bg-lichen sm:aspect-[16/9] lg:aspect-[4/5] ${
              shifted ? "rotate-[1.5deg]" : "-rotate-[1.5deg]"
            }`}
            style={{ clipPath: tornEdges(index * 17 + 3, 9) }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimizer */}
            <img
              src={`${process.env.NEXT_PUBLIC_BASE_PATH}/plants/${rec.id}.jpg`}
              alt={rec.name}
              loading="lazy"
              className="size-full object-cover mix-blend-multiply dark:mix-blend-normal"
            />
          </div>
          <figcaption className="mt-2 text-[0.6875rem] leading-snug text-ink-soft">
            Photo:{" "}
            <a href={credit.source} target="_blank" rel="noopener" className="underline decoration-rule-strong underline-offset-2 hover:text-ink">
              {credit.artist}
            </a>{" "}
            · {credit.license}
          </figcaption>
        </figure>
      )}

      {/* Main entry. */}
      <div
        className={`relative col-span-12 sm:col-span-10 sm:col-start-3 lg:row-span-2 lg:row-start-1 lg:col-span-6 ${
          shifted ? "lg:col-start-4" : "lg:col-start-3"
        }`}
      >
        <p className="micro flex flex-wrap gap-x-3 text-ink-soft">
          <span>{rec.category.replace(/_/g, " ")}</span>
          <span aria-hidden>·</span>
          <span className="font-serif text-xs normal-case italic tracking-normal">{rec.latin}</span>
        </p>
        <h3 className="display mt-3 text-4xl leading-[0.95] sm:text-5xl">{rec.what}</h3>
        <p
          className={`mt-4 inline-block border-b pb-1 text-sm font-medium ${
            isOpen ? "border-now text-now" : "border-soon text-soon"
          }`}
        >
          {rec.when}
        </p>

        <p className="mt-6 text-lg leading-relaxed">{rec.why}</p>

        <ol className="mt-7 border-t border-rule text-[0.95rem] leading-relaxed">
          {rec.how.map((step, i) => (
            <li key={step} className="flex gap-4 border-b border-rule py-3">
              <span className="micro w-5 shrink-0 pt-1 tabular-nums text-ink-soft">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Marginalia: field notes and effort. */}
      <aside
        className="relative col-span-12 space-y-5 sm:col-span-10 sm:col-start-3 lg:col-span-3 lg:col-start-10 lg:row-start-2"
      >
        {rec.notes.map((note) => (
          <p
            key={note}
            className="border-l border-sage pl-4 font-serif text-[0.95rem] italic leading-relaxed text-ink-soft"
          >
            {note}
          </p>
        ))}
        <div className="micro flex items-center gap-3 text-ink-soft">
          Effort
          <span className="flex gap-1" aria-hidden>
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`h-2.5 w-1 ${n <= effort ? "bg-ink" : "bg-rule-strong/40"}`}
              />
            ))}
          </span>
          <span className="text-ink">{rec.difficulty}</span>
        </div>
      </aside>
    </article>
  );
}
