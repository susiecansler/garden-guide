import { Suspense } from "react";
import { Fern, LeafScan, Sprig, tornEdges } from "./components/Botanicals";
import GardenForm from "./components/GardenForm";
import GardenGuide from "./components/GardenGuide";
import { DEMO_ZIP_LIST } from "@/lib/garden-clock";

/**
 * Static shell. The form and results read the query string in the browser (see GardenGuide),
 * so the whole site can be served as plain files from GitHub Pages.
 */
export default function Home() {
  return (
    <main className="relative mx-auto w-full max-w-[1240px] px-4 sm:px-8">
      <header className="relative grid grid-cols-12 pt-10 pb-14 sm:pt-16 lg:pb-24">
        {/* Collage: torn moss field, celery wash, leaf scan and a fern breaking out. */}
        <div aria-hidden className="pointer-events-none absolute right-[-1rem] top-0 h-[13.5rem] w-[58%] sm:inset-y-0 sm:right-0 sm:h-auto sm:w-[46%] lg:w-[40%]">
          <div
            className="absolute right-[6%] top-[8%] h-[58%] w-[70%] rotate-[3deg] bg-moss/80 mix-blend-multiply dark:mix-blend-normal dark:bg-sage/70"
            style={{ clipPath: tornEdges(4, 9) }}
          />
          <div className="absolute right-[38%] top-[34%] h-[46%] w-[52%] -rotate-[4deg] rounded-[46%_54%_38%_62%/55%_40%_60%_45%] bg-celery/90 mix-blend-multiply dark:mix-blend-normal" />
          <LeafScan className="absolute right-[2%] top-[2%] h-[78%] rotate-[22deg] text-eucalyptus opacity-60" />
          <Fern className="absolute right-[18%] top-[-6%] h-[108%] -rotate-[8deg] text-forest opacity-90 dark:text-ink" />
        </div>

        <p className="micro vertical absolute left-0 top-16 hidden text-ink-soft lg:block">
          Field guide
        </p>

        <h1 className="display relative col-span-12 text-[clamp(4.25rem,17vw,11.5rem)] lg:col-start-2 lg:col-span-8">
          <span className="block">Garden</span>
          <span className="block pl-[0.9em] italic text-fern">Guide</span>
        </h1>

        <div className="relative col-span-12 mt-8 sm:col-span-8 lg:col-start-2 lg:col-span-5">
          <div className="mb-4 h-px w-16 bg-rule-strong" />
          <p className="max-w-md text-lg leading-relaxed sm:text-xl">
            Tell us where you are and what you want. We&rsquo;ll tell you what to plant and,
            more importantly,{" "}
            <em className="font-serif text-[1.15em] italic text-fern">when</em>.
          </p>
        </div>
      </header>

      <Suspense fallback={<GardenForm zip="" goal={null} have={[]} />}>
        <GardenGuide />
      </Suspense>

      <footer className="relative mt-24 grid grid-cols-12 gap-y-6 border-t border-rule-strong pt-8 pb-16 text-sm leading-relaxed text-ink-soft">
        <Sprig className="col-span-2 h-24 text-botanical opacity-70 sm:col-span-1" />
        <p className="col-span-10 sm:col-span-6 lg:col-span-5">
          <strong className="font-medium text-ink">Early prototype.</strong> Planting dates come from
          hand-entered seed data that hasn&rsquo;t been verified against horticultural
          sources — don&rsquo;t bet a season on it. Exact zone data exists for{" "}
          {DEMO_ZIP_LIST.length} zip codes so far ({DEMO_ZIP_LIST.slice(0, 3).join(", ")},
          and {DEMO_ZIP_LIST.length - 3} more); anything else gets a regional estimate.
        </p>
        <p className="col-span-10 col-start-3 sm:col-span-4 sm:col-start-auto lg:col-start-9">
          We give planting and timing guidance. We don&rsquo;t judge whether anything is
          safe to eat, and we don&rsquo;t give instructions for applying products.
        </p>
      </footer>
    </main>
  );
}
