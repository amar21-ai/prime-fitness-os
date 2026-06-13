# PRIME — Fitness OS

A personal fitness operating system combining training, nutrition, supplements,
and progress tracking in one premium dashboard. Built as a static
single-page app — no framework, no build step, opens in any browser.

**Live demo:** _(add your Vercel URL here once deployed)_

## Features

- **Overview** — command-center dashboard with today's mission briefing, weekly
  cycle, system status tiles, weight projection, energy balance, and a daily
  checklist.
- **Today** — drill-down into the current day's workout, meals, and supplements.
- **Training** — Push / Pull / Legs / Upper workouts with expandable exercise
  cards, real demonstration images (from the open-source
  [free-exercise-db](https://github.com/yuhonas/free-exercise-db)), coach cues,
  and form tips.
- **Nutrition** — 7-day rotating meal plan with macro rings, hydration tracker
  (clickable cup pips), key nutrient breakdown, and today-adherence scoring.
- **Supplements** — timing-safe stack with iron / D3 / Milga warnings,
  interaction rules, and a re-check schedule.
- **Progress** — 8-week weight log with projection chart and decision-tree
  adjustment guide (gain too slow / on-track / too fast).
- **Food Swaps** — quick substitution chart by macro group.

## Tech

- Pure HTML + CSS + vanilla JavaScript — no framework, no build step
- State persists in `localStorage`
- Hash-based routing (each view is a `#hash` URL)
- Dark-mode SaaS aesthetic: Archivo + Hanken Grotesk + Space Mono,
  warm-dark surfaces with a lime-green accent
- Material Symbols + emoji for iconography
- Exercise demo images pulled live from the GitHub-hosted free-exercise-db

## Run locally

Just open `index.html` in a modern browser. No server, no dependencies.

```bash
# or serve it locally if you prefer
python -m http.server 8000
# then visit http://localhost:8000
```

## Deploy

Static site — drops straight onto any host. For Vercel:

1. Push this repo to GitHub.
2. Open [vercel.com/new](https://vercel.com/new), import the repo.
3. Framework Preset: **Other** (it's vanilla static).
4. Build & Output settings: leave blank — Vercel serves `index.html` from
   the project root automatically.
5. Click **Deploy**.

## File layout

```
.
├── index.html        — app shell (sidebar + topbar + view container)
├── styles.css        — design system + every component
├── data.js           — client's plan (Azazy's data lives here)
├── app.js            — router, state, view renderers, event delegation
└── README.md
```

## License

Personal project. Exercise images are CC0 from
[yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db).
