# Prime

A personal training and nutrition plan for a 24-week lean bulk, built as a
small web app. It answers one question first: what do I do today? Then it
covers the week, the meals, the supplements and the weight trend.

**Live demo:** https://prime-fitness-os.vercel.app  
**Case study:** [case-study.html](case-study.html)

## Features

- **Overview**: today's session in one dark panel, the week at a glance,
  body weight against the plan, and today's supplements.
- **Today**: the workout, meals and supplements for the current day, with
  checkboxes that are saved.
- **Training**: four sessions (push, pull, legs, upper) with sets, reps,
  rest, coaching cues and demonstration images from the open
  [free-exercise-db](https://github.com/yuhonas/free-exercise-db).
- **Nutrition**: a 7-day meal plan, calorie and macro targets, and a
  hydration tracker.
- **Supplements**: what to take and when, with the timing rules that keep
  iron, vitamin D and the rest apart.
- **Progress**: a weight log, a chart against the planned gain rate and a
  guide for adjusting calories. Until the first weigh-in it shows clearly
  labelled sample data.
- **Food swaps**: substitutions by macro group.
- **Print and PDF**: clean training and meal sheets.

## Design

Light canvas, white cards and one dark panel for what matters today. One
typeface (Inter), one accent colour used only for progress, and an inline
SVG icon set. All colours, sizes, radii and durations are CSS custom
properties at the top of `styles.css`.

- Keyboard and screen reader support: skip link, focus moved on each route
  change, focus-trapped modal, labelled meters and charts.
- Text contrast meets WCAG AA on every screen (checked by a test).
- Below 900 px the sidebar becomes a bottom tab bar.
- Respects reduced motion.

The design spec, plan and explored directions are in `../design/`.

## Case study

[case-study.html](case-study.html) walks through the problem, before and
after screenshots, the three directions explored, the design system and the
build decisions. Its images are in `case-study/`.

## Tech

- HTML, CSS and vanilla JavaScript. No framework, no build step.
- Hash-based routing; state persists in `localStorage`.
- Browser tests in `../tests/` (headless Chromium via playwright-core):
  `node tests/run.js` from the project root.

## Run locally

Open `index.html` in a modern browser. No server, no dependencies.

```bash
# or serve it if you prefer
python -m http.server 8000
# then visit http://localhost:8000
```

## Deploy

Static site, so it works on any host. For Vercel:

1. Push this folder to GitHub.
2. Open [vercel.com/new](https://vercel.com/new) and import the repo.
3. Framework preset: **Other**.
4. Leave build and output settings blank.
5. Click **Deploy**.

## File layout

```
.
├── index.html        app shell: sidebar, tab bar, view container, icon sprite
├── styles.css        tokens, layout, components, views, print
├── data.js           the plan: training, meals, supplements, targets
├── app.js            router, state, views, events
├── case-study.html   portfolio write-up
├── case-study/       screenshots used by the case study
└── README.md
```

## License

Personal project. Exercise images are CC0 from
[yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db).
