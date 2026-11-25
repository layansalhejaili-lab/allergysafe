# AllergySafe: test results (observed)

Only checks that were actually run are listed as passed.

## Run 5: Gemini free-tier option (25 Nov 2026)

| Check | Result |
|---|---|
| `npm test` (adds `src/lib/gemini.test.ts`: response parsing, fenced JSON, thought parts skipped, malformed reply → error, safety block → refusal, key sent in header not URL, user/model roles, 429 → rate limit, no key → not configured, provider choice, model names) | **48 / 48 pass** |
| `npx tsc --noEmit`, `npm run build`, `npm run build:offline` | Pass |

The request format follows Google's generateContent REST docs (read 25 Nov 2026), and the calls are mocked in the tests.

**Not verified:** a real Gemini API call. It needs a `GEMINI_API_KEY`. After adding the key, test:
- a grounded answer;
- a "Not sure" answer;
- a "That's wrong" correction;
- Arabic ↔ English recipe translation.

## Run 4: offline demo file (22 Nov 2026)

`npm run build:offline` → `offline/AllergySafe-offline-demo.html` (394 KB). `tsc` passes and 39 / 39 unit tests pass.

Tested in the built-in browser. The file was first opened directly; the pane loads it as a `data:` page, which blocks storage, so the app showed its "can't save" warning. The same file was then served from a local static server so saving could be checked:

| # | Step | Viewport | Observed |
|---|---|---|---|
| 1 | Welcome → Create profile “U1 Test”, Hazelnut + Dairy | 1024 | Opened S2; offline banner on every screen |
| 2 | S2 lists 3 captured samples; Analyze Nutella cake | 1024 | S3: 4 likely (butter, Nutella ×2, hazelnuts), as on the live site |
| 3 | Save butter swap as preferred | 1024 | ★ “Your saved swap” shown |
| 4 | Open chat | 1024 | Says chat needs the live server; input disabled; no model credit shown (fixed in this run) |
| 5 | New profile “U2 Test”, Gluten + Dairy + Eggs | 375 | Saved to localStorage |
| 6 | Switch to Arabic, analyze Al-Ain tea cake | 375 | `lang="ar"`, `dir="rtl"`, Arabic-Indic digits, headings note, 4 likely |
| 7 | S4 for the tea cake | 375 | Arabic modified recipe with 16 crossed-out originals |
| 8 | Unknown link `https://www.example.com/some-recipe` | 375 | S5 “This demo file can't open new links” |
| 9 | “See what happens with a broken link” | 375 | S5 “This doesn't look like a web address” |
| 10 | Retry on S5 with `tamingtwins.com/nutella-cake` | 375 | S3 for the Nutella cake: 3 likely for U2 (vs 4 for U1) |
| 11 | History | 375 | Both recipes listed |
| 12 | Dark mode, then reload on `#/saved` | 1024 | Still dark, still U2, page restored |

**Not verified:** double-clicking the file from Finder in Chrome or Safari (`file://`). Those browsers normally allow saving there, but it wasn't observed. If they block it, the app warns and keeps data until the tab closes.

## Run 3: Arabic recipes, Wizard of Oz chat, translation (22 Nov 2026)

| Check | Result |
|---|---|
| `npm test` (now incl. Arabic matching, look-alikes, Arabic steps, heading-based parsing) | **39 / 39 pass** |
| `npx tsc --noEmit`, `npm run build` | Pass (adds `/wizard`, `/api/wizard/*`, `/api/translate`) |
| English sites after the parser change (Taming Twins, Budget Bytes, King Arthur) | Still extracted with standard data |

**Real Arabic recipe pages** (`scripts/arabic.live.ts`, profile Gluten + Dairy + Eggs + Hazelnut, Other: sesame, peanut):

| Site | Extraction | Flags observed |
|---|---|---|
| mawdoo3.com, طريقة عمل كيكة عادية | Headings fallback: 8 ingredients, 7 steps | دقيق → Gluten; حليب → Dairy; بيضات → Eggs; كريمة → Dairy; بيكنج باودر → Gluten (check label) |
| edarabia.com/ar/?p=969 | Headings fallback: 7 ingredients, 5 steps | دقيق, حليب, بيضة, زبدة flagged |
| al-ain.com, how-make-tea-cake | Headings fallback: 8 ingredients, 11 steps | زبدة غير مملحة, بيضات, دقيق, حليب flagged; بيكنج باودر check |
| puckarabia.com chocolate-chip-cookies (analysed by the team in the app) | Standard data | زبدة, بيض, دقيق flagged; شكولاتة الداكنة = Dairy check label. Missed spelling "بيكينج باودر", then added |
| atyabtabkha.com (2 recipes), cookpad.com | Blocked (403 / bot page) | Reported as blocked; not bypassed |
| en.wikipedia.org/wiki/Banana_bread | not_recipe | Still correctly rejected |

**Wizard of Oz chat** (browser, two tabs, `WIZARD_PIN` set, no Claude key):
1. Participant asked “Is the dark chocolate safe for my dairy allergy?” on the Puck Arabia cookies. The chat showed “Thinking…” and the note “Prototype assistant…”.
2. `/wizard` with the PIN showed the question, recipe title, link, allergy list and numbered ingredients with flags.
3. The wizard replied with a “From the recipe” part and a “Not sure” template part and pressed Send. The console said “Sent.”
4. Within ~3 s the participant's chat showed both labelled parts plus That's wrong / Edit question / Retry.

**Translation without a key:**
- Arabic interface showing an English recipe: every interface label was Arabic (script check found no English labels). A banner said the recipe text stays in English because the translation service isn't connected.
- English interface showing an Arabic recipe: the same banner appeared in English.

**Not verified:** real translation and real AI answers. Both need `ANTHROPIC_API_KEY`.

## Run 2: local-profile version, 22 Nov 2026

### Automated

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm run build` (Next.js 15.5.29, 13 routes, no Supabase) | Pass |
| `npm test`: rules, adaptive output, modified recipe, parser, URL safety, robots.txt | **29 / 29 pass** |
| `curl` POST `/api/extract` with `Origin: https://evil.example` | 403 (blocked, as intended) |
| `curl` POST `/api/extract` same origin, `htp:/x` | `{"ok":false,"code":"invalid_url"}` |
| POST `/api/chat` without an API key | 503 `not_configured` (no fake answer) |

### Full workflow in the built-in browser (dev server, cleared storage)

| # | Step | Viewport | Observed |
|---|---|---|---|
| 1 | W1 with no saved profile → Continue | 375 | “There's no saved profile on this device yet. Create one first.” |
| 2 | A1 submitted empty | 375 | Errors for name and allergy; focus moved to Name; nothing saved |
| 3 | A1: “U1 Test”, Hazelnut + Dairy → Create profile | 375 | Opened S2; profile saved in `localStorage`; “Checking for: Hazelnut, Dairy”; profile button upper-left |
| 4 | “See what happens with a broken link” | 375 | S5: “This doesn't look like a web address”, URL kept for editing |
| 5 | On S5, replaced URL with tamingtwins.com/nutella-cake/ → Try again | 375 | S3 with the real recipe: 4 likely (butter, Nutella ×2, hazelnuts) |
| 6 | “Save as my preferred swap” on vegetable oil (butter) | 375 | Oil moved to first place with ★ “Your saved swap” and is used in S4 |
| 7 | Reject “Peanut butter” on Nutella | 375 | Removed from suggestions; listed under “Rejected swaps” in S8 |
| 8 | Report a missed allergen (Caster sugar) | 375 | Line flagged “Flagged by you”; count 4 → 5 |
| 9 | A3: changed allergies to Gluten + Dairy → Save | 375 | “Saved…”; reopening the same recipe showed Gluten + Dairy, 2 likely + 2 check-label, and the “profile changed” note |
| 10 | Analyzed budgetbytes.com Cajun pasta from S2 (Enter key) | 375 | S3: butter, penne, cream cheese flagged; butter swap already ★ oil (saved preference applied to a new recipe) |
| 11 | S7 History | 375 | Both real recipes listed with allergies at the time; Open works |
| 12 | S8 Saved swaps | 375 | Shows the saved oil swap and the rejected peanut butter with “Show again” |
| 13 | S4 for the pasta | 375 | Shows gluten-free pasta, dairy-free cheese and oil, consistent with S3 |
| 14 | Arabic on S3 | 375 | `lang="ar"`, `dir="rtl"`, mirrored, Arabic-Indic dates and counts, recipe quantities as published |
| 15 | Second profile “U2 Test” (Eggs + Other “sesame, kiwi”) | 375 | Separate empty history; “kiwi ?” shown as unknown/uncheckable |
| 16 | Switch profile → Continue with 2 profiles | 375 | “Choose your profile” list with U1 and U2 |
| 17 | Opening `/history` with no open profile | 1440 | Returned to Welcome |
| 18 | Delete profile | 1440 | In-page confirmation (“can't be undone”) with Cancel |
| 19 | Dark mode, laptop, chat panel visible | 1440 | Pass; chat shows the honest “not connected” message |

### Accessibility (axe-core 4.10, WCAG 2 A/AA)

| Screen | Result |
|---|---|
| W1 Welcome (dark, 1440) | 0 violations |
| S3 analysis (dark, 1440) | 0 violations |
| A3 Profile settings (dark, 1440) | 0 violations |

## Not yet verified

- **Conversational AI with a real key.** These need `ANTHROPIC_API_KEY`:
  - a grounded answer;
  - an unanswerable question (“Not sure”);
  - the “That's wrong” correction round trip.
- The public Vercel link in a private window.
- Behaviour in a browser that blocks storage. The code warns, but this hasn't been observed in a real private window.
- A complete keyboard-only pass from Welcome to S4 and a screen-reader pass.
- A teammate comparing the full extracted ingredient lists with the source pages by eye.

## Run 1: Supabase version (superseded)

The first build used Supabase accounts. Its extraction, rules, responsive, Arabic and accessibility checks are in Git history (commit `1f6abef`). Account flows were never run, because the team switched to local profiles before connecting Supabase.

Live extraction from that run, still valid (same code):
- **Worked:** Taming Twins, Budget Bytes and King Arthur Baking.
- **RecipeTin Eats:** worked once, then timed out.
- **Correctly reported as blocked (403):** Serious Eats, Allrecipes, Simply Recipes.
- **Correctly reported as not a recipe:** a Wikipedia article.
- **BBC Good Food:** redirected to its regional home page.
