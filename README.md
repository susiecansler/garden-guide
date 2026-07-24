# Garden Guide

An interactive web app that gives gardeners plain-language, personalized advice on what to
plant next — and what to do about what they already have.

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

## Status

Early — repo just created. Nothing built yet.

## Roadmap

- [ ] Decide the tech stack
- [ ] Zip code → hardiness zone + frost dates lookup
- [ ] Goal picker UI
- [ ] Existing-plants input
- [ ] Recommendation engine (rules first, smarter later)
- [ ] Photo upload + plant/weed identification
- [ ] Results page with next steps

## Open questions

- Where does the plant data come from? (USDA, a public dataset, or hand-curated to start?)
- Web-only, or does this eventually want to be a phone app? Photos push toward mobile.
- Does it need accounts and saved gardens, or is each visit standalone?
- Is photo identification an off-the-shelf API or something we build?
