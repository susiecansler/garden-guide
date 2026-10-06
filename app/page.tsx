import { Suspense } from "react";
import GardenForm from "./components/GardenForm";
import GardenGuide from "./components/GardenGuide";
import { DEMO_ZIP_LIST } from "@/lib/garden-clock";

/**
 * Static shell. The form and results read the query string in the browser (see GardenGuide),
 * so the whole site can be served as plain files from GitHub Pages.
 */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-16">
      <header className="mb-10">
        <h1 className="font-serif text-4xl sm:text-5xl">Garden Guide</h1>
        <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted">
          Tell us where you are and what you want. We&rsquo;ll tell you what to plant and,
          more importantly, <em className="not-italic font-medium text-ink">when</em>.
        </p>
      </header>

      <Suspense fallback={<GardenForm zip="" goal={null} have={[]} />}>
        <GardenGuide />
      </Suspense>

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
