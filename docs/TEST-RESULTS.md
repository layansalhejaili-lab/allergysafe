# AllergySafe — test results (observed, 22 Nov 2026)

Only checks that were actually run are listed as passed. Re-run after Supabase and the Anthropic key are connected.

## Automated

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | Pass, no errors |
| Production build | `npm run build` | Pass (Next.js 15.5.29, 14 routes) |
| Unit tests: allergen rules, adaptive output, modified recipe, parser, URL safety, robots.txt | `npm test` | **29 / 29 pass** |
| Live extraction against real sites | `npm run check:urls` | See table below |

### Live extraction (run from the team laptop, Middle East network)

| URL | Result | Matches source? |
|---|---|---|
| tamingtwins.com/nutella-cake/ | OK: “Nutella Cake {Easy Recipe}”, 7 ingredients, 10 steps | First ingredient and first step match the page |
| budgetbytes.com/one-pot-creamy-cajun-chicken-pasta/ | OK: 17 ingredients, 9 steps | First ingredient and step match |
| kingarthurbaking.com/recipes/classic-birthday-cake-recipe | OK: 16 ingredients, 22 steps | First ingredient and step match |
| recipetineats.com/chocolate-cake/ | OK on first run (12 ingredients, 9 steps); **timeout** on the second run | Site speed varies; S5 “took too long” shown correctly |
| bbcgoodfood.com/recipes/banana-bread | Fail → `not_recipe` (site redirected to its regional home page bbcgoodfoodme.com) | Correct, truthful failure; may work from Vercel (US) |
| seriouseats.com, allrecipes.com, simplyrecipes.com | Fail → `blocked (403)` | Correct; AllergySafe does not bypass blocks |
| en.wikipedia.org/wiki/Banana_bread | Fail → `not_recipe` | Correct: an article is not treated as a recipe |
| `htp:/not-a-url` | Fail → `invalid_url` | Correct |

A teammate still needs to compare the full ingredient lists with the source pages by eye for the report (the script prints the first ingredient and first step only).

## Adaptive layer: different input → different output (reproducible)

Shown in the browser (dev preview) and covered by unit tests:

| Recipe | Profile | Observed result |
|---|---|---|
| Taming Twins Nutella cake | Hazelnut + Dairy | 4 likely (butter → Dairy; Nutella ×2, hazelnuts → Hazelnut). Swaps: dairy-free block / oil; seed-butter-cocoa / nut-free spread (with “often contains Dairy” warning) / peanut butter |
| Budget Bytes Cajun pasta | Gluten + Dairy | 3 likely: butter (Dairy), penne pasta (Gluten), cream cheese (Dairy) |
| King Arthur birthday cake | Eggs + Gluten | 2 likely (flour, eggs) + 1 check label (baking powder) |
| Nutella line | Hazelnut + “peanut” in Other | Peanut butter swap removed (unit test) |

## Browser checks (built-in browser, dev server)

| Check | Viewport | Result |
|---|---|---|
| W1 Welcome renders | 1440 | Pass |
| S3 analysis, English, light | 1440, 768, 375 | Pass; no horizontal overflow |
| S3/S4 Arabic: `lang="ar"`, `dir="rtl"`, mirrored nav, Arabic-Indic dates and counts, recipe quantities kept as published | 375, 1440 | Pass |
| S4 A+ ×2 → root font 20 px (125%), no overflow | 1440 | Pass |
| S4 Dark Mode toggled with keyboard (Space), visible focus ring | 1440 | Pass |
| Dark theme on S3 with desktop chat panel | 1440 | Pass |
| Chat sheet opens on phone; Escape closes it and focus returns to the button | 375 | Pass |
| Chat without API key shows honest “not set up” message, input disabled | 375, 1440 | Pass |
| axe-core 4.10 (WCAG 2 A/AA) on A1 sign-up (dark) | 1440 | 0 violations |
| axe-core on S3 and S4 (light, English) | 1440 | **1 failure found** (sidebar link contrast from opacity) → fixed |
| axe-core on S4 Arabic after the fix | 1440 | 0 violations |

## Not yet verified

These need the team's credentials, real people or a public deployment:

- Sign-up → S2, log out, log in, and the wrong-password error against a real Supabase project.
- Editing allergies in A3 changes the next analysis on the live database.
- History (S7) and saved swaps (S8) updating against the real database.
- Reject / restore, “I checked this label” and “Report a missed allergen” saving.
- The chat with a real Claude API key: a grounded answer, an unanswerable question, and a correction round trip.
- The public Vercel link opening in a private window.
- A full keyboard-only pass through sign-up → analysis → modified recipe.
- A screen-reader pass (VoiceOver or NVDA).
