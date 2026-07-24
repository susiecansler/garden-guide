# Garden Guide

An interactive web app that gives gardeners plain-language, personalized advice on what to
plant next — and what to do about what they already have.

> ### ⚠️ Early prototype — do not garden by this yet
>
> The plant and weed data in `data/` is **hand-entered and has not been verified against
> any horticultural source.** The planting dates are plausible, not checked. Following them
> could cost you a growing season.
>
> Exact hardiness-zone data currently exists for **15 zip codes**. Every other zip falls
> back to a rough regional estimate.
>
> This repo is public so the approach can be looked at and picked apart — not because the
> advice is ready to act on.

## The idea

Gardening advice online is either too generic ("plant tomatoes in spring!") or too technical
(soil pH tables, Latin binomials, extension-service PDFs). This app sits in the middle: you
tell it a few easy things about your garden, and it hands back a short list of concrete next
steps.

## Who it's for

Home gardeners — including beginners. Nobody should need to know what "USDA Zone 7b" means
to use this. They just type their zip code.

## What the user does

1. **Enter a zip code.** This is the one required input. From it we derive the hardiness zone,
   first/last frost dates, and rough climate.
2. **Pick a goal.** For example:
   - Add new/fun plants
   - Get rid of weeds
   - Attract pollinators
   - Grow food
   - Fix a plant that looks sick
   - Low-maintenance / low-water planting
3. **List existing plants** (optional). Free text or picked from a list — so recommendations
   account for what's already in the ground.
4. **Upload photos** (optional). Of a bed, a problem plant, or a weed they can't identify.
5. **Get recommendations.** A short, ranked list of next steps with *why* and *when*, not a
   wall of text.

## Design principles

- **Very easy guidance.** Short sentences. No jargon without a plain-English gloss.
- **Timing matters.** "Plant this in ~3 weeks" beats "plant in spring."
- **Show the reasoning briefly.** One line of why builds trust.
- **Photos are a shortcut, never a requirement.** Everything works without them.

## Run it

```bash
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000). No API keys or environment variables
needed — the recommendation engine is pure code with no external calls.

## How it's put together

| Path | What's there |
|---|---|
| `app/` | Next.js App Router UI. The form is a plain GET, so results render server-side and every answer is a shareable URL. |
| `lib/` | The recommendation engine — garden clock, filters, scoring, both engines. |
| `data/` | Plant and weed datasets. **Shared** by the app and the Python prototype so they can't drift. |
| `prototype/` | The original stdlib-Python implementation, kept as the reference. Fast to iterate on with zero API cost. |
| `docs/` | Design spec, data sourcing, and cost analysis. |

The two implementations are kept byte-for-byte identical in output — a change to one
should be mirrored in the other.

## Status

Working end to end for the planting and weed engines. No photo upload yet.

## Roadmap

- [x] Decide the tech stack — Next.js + TypeScript, deployed on Vercel
- [x] Zip code → hardiness zone + frost dates lookup
- [x] Goal picker UI
- [x] Existing-plants input
- [x] Recommendation engine (rules first, smarter later)
- [x] Results page with next steps
- [ ] Real zone and frost data for all ~41,000 US zip codes (currently 15)
- [ ] Expand the plant dataset past 22 — regional gaps are the biggest one
- [ ] Photo upload + plant/weed identification
- [ ] LLM pass to turn structured recommendations into warmer prose

## Open questions

- Web-only, or does this eventually want to be a phone app? Photos push toward mobile.
- Does it need accounts and saved gardens, or is each visit standalone?
- Is photo identification an off-the-shelf API or something we build?
