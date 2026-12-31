# LittleVerse app

A free, offline-first parenting app built on the LittleVerse ages 1–18 curriculum.

## Tech
- Plain HTML, CSS and JavaScript modules. No build step, no framework, no server, no account.
- Data: the curriculum JSON files in `data/`, copied from `/mnt/project-files/littleverse/data/` by `python3 scripts/sync_data.py`.
- Family data (children, feedback, marks, reading log) stays in the browser's localStorage on the device. Backup and restore by copy and paste under More.
- Offline: `sw.js` caches the app and data on first visit (works when served over https, for example GitHub Pages or Netlify). `manifest.webmanifest` makes it installable on Android and desktop; it can later be wrapped with Capacitor for the Play Store and App Store.

## Files
- `js/data.js` loads every collection and normalises activities (age range, duration, supervision, setting, variations), so new curriculum fields or older sample shapes both work. Sample activities were used only while the curriculum was being written; the full curriculum now covers every stage.
- `js/engine.js` follows the curriculum's Part 9 and 10 rules: corrected age for preterm babies until 24 months, age tolerance, the stage's daily template and weekly plan, the parent's available minutes as a hard cap, the weighted score (category need, interest, level fit, novelty, planned repetition, context), harder/easier variations from feedback, level up / build foundations suggestions with parent confirmation, minimum plan for busy days, rest days, and talent trends (five signals, shown only after 4 observations in 3 weeks).
- `js/app.js` (v2, simpler design) has four tabs: Today (a few numbered steps, one open at a time, one-tap face feedback, busy-day basics), Food (a timed day of meals by age and diet, balanced plate, tips), Explore (activities by area, book picks with reasons, curiosity questions) and Child (tiles that open this age, progress, interests, feelings, history, reading log, safety, edit, backup). Pictures are inline SVG so it works offline. Old screen list: Today (with question of the day and a day template), Week, Activities (filters and detail), Growth (this age, learning paths, real-life moments, curiosity, history), Interests (talent discovery), Books (reading goals, 56 books, log), More (safety guides, supervision levels, backup, references).

## Safety rules built into the UI
No diagnosis, no gifted or behind labels, milestones framed as ranges with "talk to a doctor or teacher" guidance, supervision level on every activity, coach-only and multi-hour projects kept out of daily plans, evidence level shown per activity.

## Updating data
Run `python3 scripts/sync_data.py`, then republish or redeploy. Bump `V` in `sw.js` when app files change.

## Food data
`data/food_plans.json` is written by `scripts/food_plans.py` (app-owned, not from the curriculum): Indian-friendly meal ideas for four age groups, flagged veg / egg / non-veg, with general tips based on ICMR-NIN 2024, WHO and AAP/CDC choking guidance. No medical claims.

## Hosting
Live at https://vipinkmz1997.github.io/littleverse/ from the `main` branch of vipinkmz1997/littleverse. Bump `V` in `sw.js` on every change so phones pick up the new version.
