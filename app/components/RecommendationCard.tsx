import type { Recommendation } from "@/lib/types";

/**
 * One recommendation in the fixed WHAT / WHEN / WHY / HOW shape.
 *
 * "Do this now" vs "coming up" gets the strongest visual signal on the card, because
 * timing is the whole point of the product.
 */
export default function RecommendationCard({
  rec,
  index,
}: {
  rec: Recommendation;
  index: number;
}) {
  const isOpen = rec.status === "open";

  return (
    <article
      className={`rounded-2xl border bg-card p-6 sm:p-7 ${
        isOpen ? "border-forest/35" : "border-line"
      }`}
    >
      <div className="flex items-start gap-4">
        <span
          className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full
                      font-serif text-lg ${
                        isOpen ? "bg-forest text-paper" : "bg-soon text-muted"
                      }`}
        >
          {index}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="font-serif text-xl">{rec.what}</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isOpen ? "bg-forest/12 text-forest" : "bg-soon text-muted"
              }`}
            >
              {isOpen ? "Do this now" : "Coming up"}
            </span>
          </div>

          <p className={`mt-1 text-sm ${isOpen ? "text-forest" : "text-muted"}`}>
            {rec.when}
          </p>

          <p className="mt-3 leading-relaxed">{rec.why}</p>

          {rec.notes.map((note) => (
            <p key={note} className="mt-2 text-sm italic text-sage">
              {note}
            </p>
          ))}

          <ol className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            {rec.how.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="shrink-0 tabular-nums text-muted">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <p className="mt-4 text-xs uppercase tracking-wide text-muted">
            Effort: {rec.difficulty}
          </p>
        </div>
      </div>
    </article>
  );
}
