# Pricing Lab

A pricing discovery workspace for product marketers. It takes a PMM from "what should we charge, and how?" to a defensible recommendation, the value-based messaging that sells it, and an executive-ready workbook that a CFO can audit.

**Live demo:** https://jamesallgood99.github.io/pricing-lab/ (once GitHub Pages is enabled)

The demo runs on a fictional company, Acme Corp, moving its AI support agent (Acme Assist) from per-seat pricing to a hybrid model priced on automated resolutions. Every company, competitor, person and number in it is invented.

## What it does

| Tab | What you get |
| --- | --- |
| 1. Diagnose stage | Classifies the work as first pricing, a new product or add-on, an iteration, or a model change, and adapts the workflow to it |
| 2. Documents | Triangulates PRDs, persona docs, feature-benefit maps, competitor material and win/loss notes on four questions, and flags conflicts |
| 3. Competitors | Normalizes competitor pricing to cost per value unit at three customer sizes, with source, capture date and confidence |
| 4. Model and metric | Scores eight pricing models and candidate value metrics against the product profile; sliders show how the recommendation shifts |
| 5. Willingness to pay | Van Westendorp curves and price points per tier |
| 6. Packaging and price | Value target, cost floor, competitor band and WTP range on one scale per tier; feature-to-tier matrix with fence rationale checks |
| 7. Tier economics | Revenue, gross margin, CAC payback, LTV and LTV to CAC per tier, sensitivity sliders, 36-month scenarios and migration impact |
| 8. Discovery | Bang-for-buck ranking of built and proposed features (value vs. effort), usage-to-value, interview guide, budget and procurement map, hypothesis tracker |
| 9. Feedback and sentiment | Pricing reactions from sales, finance, prospects, CAB members and customers (Gong, Granola, Slack, surveys), scored and grouped by theme, with audience-gap alerts |
| 10. Value messaging | Value drivers, differentiation map, pricing battlecards per competitor, pricing-page copy and an objection library |
| 11. Pricing page | A customer-facing pricing page mockup built from the recommended model, tier prices and packaging, with a feature comparison table, billing toggle and accent color; downloads as a 2x PNG for leadership decks or creative briefs |
| 12. Executive export | An 11-sheet .xlsx: one-page summary with the decision requested, alternatives, packaging, benchmark, live-formula scenarios, tier economics, customer impact, messaging, feedback, evidence log and decision log |

## Design

Pricing Lab shares the GTM Simulator's design system: the same tokens, type (Instrument Sans), sidebar with verb hints, panels, chips, score tints, light and dark themes, project ribbon and product tour. Tiers use the simulator's variant colors (blue, green, violet).

## How it is built

Plain HTML, CSS and JavaScript with no build step, so it runs on GitHub Pages.

- `js/engine.js`: pure pricing logic (stage diagnosis, model scoring, Van Westendorp, price setting, unit economics, bang for buck, sentiment, triangulation, scenarios, messaging)
- `js/model.js`: computes the whole workspace from inputs; shared by the UI and the export
- `js/data.js`: the fictional Acme Corp demo data
- `js/app.js`, `js/charts.js`: the tabbed UI and small SVG charts
- `js/pricing-page.js`: the pricing page mockup and its PNG export (via [html-to-image](https://github.com/bubkoo/html-to-image))
- `js/export.js`: the executive workbook, built with [xlsx-js-style](https://github.com/gitbrent/xlsx-js-style)

In the demo, document extraction, sentiment and the Gong and Granola feeds run on seeded data and simple rules. In a production version those steps would call an LLM with source-linked extraction, and connect to Gong, Granola, product analytics, the CRM, the Competitive Intel Tracker and the win/loss engine.

## Run it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

## Tests

```
npm install
npm test
```

## Related tools

- [GTM Simulator](https://github.com/jamesallgood99/gtm-simulator): synthetic-market messaging tests (the synthetic buyer panel)
- [Competitive Intel Tracker](https://github.com/jamesallgood99/competitive-intel-tracker): competitor pricing and positioning changes
- [Win/loss engine](https://github.com/jamesallgood99/win-loss-engine): price-related loss reasons and buyer quotes
