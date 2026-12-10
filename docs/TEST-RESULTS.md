# AllergySafe: test results (observed)

Only checks that were actually run are listed as passed.

## Run 10: usability study fixes F2–F4 (27 Nov 2026)

**Changes (commits `8277534`, `7acf09e`, `12fbf0e`), requested by the team after its usability study:**
- **F2, Arabic account creation (S1):** the Arabic Welcome button “إنشاء ملف” is now “إنشاء حساب”; the form's submit button is “إنشاء الحساب”. Profiles are still local prototype profiles, not real authentication (the screen's disclosure text is unchanged).
- **F3, unsupported recipe links (S3/S4 input and S5 error):**
  - The recipe input screen has a “Which links work?” section (✓ single recipe page with a written ingredient list; ✗ social media posts, home pages, search results, lists, PDFs, images), in English and Arabic.
  - TikTok, Instagram, YouTube, Facebook, X, Snapchat, Threads and Pinterest links stop before any download (new error code `social_media`, `src/lib/recipe/social.ts`).
  - S5 then shows a platform-specific title and explanation (“TikTok links can't be analyzed”) and three next steps. The offline demo uses the same check.
- **F4, text size:** A−/A+ added to the main interface: phone/tablet top bar, desktop sidebar and the public header (Welcome, Create account, Contact). All copies follow one shared setting (also the ones on S4 and Profile settings).
  - The phone header wraps at large text.
  - The labels stay “A−/A+” (left-to-right) in Arabic.

| Check | Result |
|---|---|
| `tsc`, `npm run build`, `npm run build:offline` | Pass |
| `npm test` (unit tests, `src/`) | **63 / 63 pass**, in 4 test files. 6 tests are new in `src/lib/recipe/url.test.ts`: TikTok full/short/mobile links, 7 other platforms, look-alike sites not blocked, EN/AR message for every platform, broken link still `invalid_url`, F2 labels |
| Live recipe-link checks (`scripts/check-urls.live.ts`, `scripts/arabic.live.ts`) | **2 / 2 pass**. These are separate from `npm test`: they fetch real recipe websites, so their results depend on those sites and the network. Run with `npm run check:urls`. *Correction (10 Dec 2026): this row previously said “`npm test` 65 / 65”, which counted the 63 unit tests and these 2 live checks together.* |

**Live Production, https://allergysafe-mocha.vercel.app** (pseudonymous test profile “U-test”; headless Chrome and the built-in browser):

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | F2 Arabic Welcome button | **Pass** | Button text “إنشاء حساب”; form button “إنشاء الحساب” creates the local profile and opens S2 |
| 2 | F3 TikTok link (`https://www.tiktok.com/@homecook/video/…`) | **Pass** | `POST /api/extract` → `{"ok":false,"code":"social_media","detail":"tiktok"}`; S5 shows “TikTok links can't be analyzed”, the explanation and 3 steps; link kept in the field for Try again; no sample recipe shown |
| 3 | F3 other platforms (local, same code) | **Pass** | `vm.tiktok.com` → tiktok, `instagram.com/reel` → instagram; malformed link still “doesn't look like a web address” |
| 4 | F3 Arabic S5 (phone, local) | **Pass** | “لا يمكن تحليل روابط تيك توك”, Arabic steps with Arabic-Indic numbering, RTL |
| 5 | F3 guidance on S2 | **Pass** | “Which links work?” with ✓/✗ icons and text, EN and AR, 375/768/1440 px |
| 6 | F4 controls visible on main screens | **Pass** | Phone 375/390 px and tablet 768 px: top bar; desktop 1440 px: sidebar with percentage; Welcome/Create/Contact: public header |
| 7 | F4 keyboard | **Pass** | Real Tab key on Welcome reaches “Increase text size” (`:focus-visible`, 3 px outline); Enter and Space each raise the size (→125%, announced “Text size: 125%”); Shift+Tab, Enter lowers it |
| 8 | F4 shared setting | **Pass** | Header A+ on Profile settings updates the Profile settings control too (all show 112%); limits disable A− at 90% and A+ at 160% |
| 9 | F4 no sideways scrolling, phone 375 px | **Pass** (after fix) | Every size 90–160% × EN/AR × Welcome, Create, Contact, S2, S5, History, Saved, Profile settings: `scrollWidth` = 375. **First found failing:** at 125–160% the public header (13 px) and the contact email button overflowed; fixed in `12fbf0e` and re-measured live |
| 10 | F4 Arabic | **Pass** | Controls labelled “تصغير النص” / “تكبير النص”; after `7acf09e` the visible labels read “A−/A+” instead of the mirrored “−A/+A” seen in the first capture |

**Report figures** (live site, 27 Nov 2026), in `docs/m3-figures/`:
- Figure 12: `figure-12-arabic-create-account-button.png`
- Figure 13: `figure-13-tiktok-link-error.png`
- Figure 14: `figure-14-text-size-controls-desktop.png`; extra phone views `figure-14b-…phone.png` and `figure-14c-…phone-arabic.png`

**Not verified:** S3/S4 analysis screens at 160% on a phone (no recipe was analyzed in this run; their layout code didn't change); screen-reader speech (only the live-region text was checked); real Instagram/YouTube links on the live site (only TikTok was sent live; the rest are unit-tested).

## Run 9: Contact & Support (25 Nov 2026)

**Change (commit `3ebc9cf`):**
- A footer on every page with a “Contact & Support” link to `/contact`, the message “Experiencing an issue or have feedback? Contact our team.” (Arabic: “هل تواجه مشكلة أو لديك ملاحظات؟ تواصل مع فريقنا.”) and `mailto:hci.project.mindlink@gmail.com`.
- A public `/contact` page with the message, an email button, a privacy note and a “not for medical help” warning.
- The footer sits outside `<main>` (the page's contentinfo), above the phone tab bar.

| Check | Result |
|---|---|
| `tsc`, `npm test` (57 / 57), `npm run build` (new `/contact` route), `npm run build:offline` | Pass |

**Live Production, https://allergysafe-mocha.vercel.app** (test profile deleted afterwards):

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Footer on every page (English) | **Pass** | Present, outside `<main>`, link text “Contact & Support” → `/contact`, `mailto:hci.project.mindlink@gmail.com`, on: W1 `/`, A1 `/profile/new`, `/contact`, S2 `/analyze`, S3 analysis, S4 modified recipe, S5 error, S7 history, S8 saved, A3 account, and the 404 page |
| 2 | Contact link (mouse) | **Pass** | Footer link → `/contact` “Contact & Support”. Email button `mailto:…`, accessible name “Email the team: hci.project.mindlink@gmail.com” |
| 3 | Keyboard | **Pass** | Real Tab key from the last item in main → “Contact & Support” (`:focus-visible`, 3 px outline) → Tab → email link (3 px outline) → Shift+Tab, Enter → `/contact` opened |
| 4 | Arabic `/contact`, phone 375 px | **Pass** | `lang="ar"`, `dir="rtl"`, title “التواصل والدعم”, exact Arabic message, email kept LTR, Arabic warning, no horizontal scroll |
| 5 | Arabic S3 footer, phone 375 px | **Pass** | Footer fully visible above the fixed tab bar (email link bottom 732 px < tab bar top 747 px), aligned on the RTL start side; analysis unchanged |

**Not verified:** that clicking the email opens an email app. It depends on the device's mail client, which the test browser doesn't have; the `mailto:` address was checked.

## Run 8: recipe translation removed; original language plus browser translation (25 Nov 2026)

**Change (commit `b31836f`):**
- DeepL and `/api/translate` are removed.
- Recipe text is shown exactly as published, marked with `lang="en"`/`lang="ar"`. When its language differs from the interface, a note suggests the browser's Translate option.
- The interface stays bilingual through the built-in dictionaries.
- Gemini is used for the chat only, and the Adaptive rules are unchanged.

| Check | Result |
|---|---|
| `npm test` (translation tests removed with the code) | **57 / 57 pass** |
| `tsc`, `npm run build` (no `/api/translate` route), `npm run build:offline` | Pass |
| Live `POST /api/translate` | 404 (removed) |

**Live Production, https://allergysafe-mocha.vercel.app, phone size 375 × 812** (test profile Hazelnut + Dairy, deleted afterwards):

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Adaptive: English recipe, English interface | **Pass** | Taming Twins Nutella cake: 4 likely. “Save as my preferred swap” → ★. No language note (languages match) |
| 2 | **S6 Arabic RTL with no external translation service** | **Pass** | `lang="ar"`, `dir="rtl"`, 0 English interface labels, profile button on the right, Arabic-Indic date and counts (٤ likely), no horizontal scroll. Recipe kept in English (`lang="en"`) with the Arabic note suggesting the browser's Translate option |
| 3 | Arabic recipe, Arabic interface | **Pass** | Al-Ain tea cake: زبدة غير مملحة and حليب flagged Dairy (2 likely). No language note. Lines marked `lang="ar"` |
| 4 | S4 modified recipe in Arabic | **Pass** | RTL, 7 originals crossed out, unverified dairy-free swaps, “غير مُتحقَّق منه” tag |
| 5 | Chat (Gemini): Arabic question | **Pass after Retry** | First: Google 429; the chat showed the Arabic “busy, wait about a minute, then Retry” message. After Retry: Arabic answer in 2.6 s citing ingredient 1 (butter), ingredient 7 (milk) and step 10 (buttercream), all correct, plus an unverified suggestion |
| 6 | Arabic recipe, English interface | **Pass** | `dir="ltr"`, English note “This recipe is shown in its original language (Arabic)…”, recipe kept in Arabic (`lang="ar"`), same 2 likely |
| 7 | Chat (Gemini): English uncertain question | **Pass** | “Does this recipe say which brand of butter to use?” → From the recipe: no brand for ingredient 1; Not sure: not in the recipe. 1.5 s |
| 8 | Error and recovery path | **Pass** | “See what happens with a broken link” → S5 “This doesn't look like a web address”, editable URL, Try again, Back to recipe input |

**Not verified:** using a real browser's built-in Translate feature on the page (Chrome or Safari menu). That is outside the app and depends on the participant's browser.

## Run 7: translation separated from Gemini, DeepL (25 Nov 2026)

**Change:**
- Gemini answers the chat only.
- Recipe translation uses DeepL API Free (`src/lib/deepl.ts`). Quantities are protected and checked, and translation is all-or-nothing.
- The interface uses the built-in dictionaries.

| Check | Result |
|---|---|
| `npm test` (adds `deepl.test.ts`: quantity protection and restore, Free endpoint and header auth, `AR`/`EN-US` codes, changed number → rejected, quota 456 not retried, 503 retried once, batching of long recipes, all-or-nothing, no key; Gemini timeout → fallback) | **68 / 68 pass** |
| `tsc`, `npm run build`, `npm run build:offline` | Pass |

**Live Production, https://allergysafe-mocha.vercel.app** (deploys `9cfb251` → `408c8c6` → `02923e2`; test profile Hazelnut + Dairy, deleted afterwards). No `DEEPL_API_KEY` was set yet.

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Chat: grounded answer | **Pass** | “Which ingredients contain dairy?” → ingredients 1, 5, 7 (correct), plus a Not sure part. 1.5–2.0 s |
| 2 | Chat: uncertain answer | **Pass** | Factory/peanut question → only Not sure; check the label. 1.5 s |
| 3 | Chat: correction | **Fail, then Pass** | First try: `gemini_timeout` (no reply in 13 s; timeouts weren't retried). Fixed in `408c8c6` (timeout → fallback model). Retest: “ingredient 2 lists only '225 g Caster sugar' and does not mention dairy”; points to Report a missed allergen. 1.5 s |
| 4 | Chat: Arabic question | **Fail, then Pass** | Twice HTTP 429 from Google (free-tier per-minute limit after several quick questions). The chat now says “The free AI service is busy… wait about a minute, then press Retry” (`02923e2`). After a minute: Arabic answer citing ingredient 3 (4 eggs) and step 3. 3.0 s |
| 5 | Arabic RTL interface without any translation key | **Pass** | `lang="ar"`, `dir="rtl"`, 0 English interface labels, allergen summary ٤ likely, recipe kept in English with the banner “translation service (DeepL) isn't connected” |
| 6 | Recipe translation EN ↔ AR with DeepL | **Not run** | Needs `DEEPL_API_KEY` in Vercel (team step). |

## Run 6: live Production tests, Gemini (25 Nov 2026)

**Site:** https://allergysafe-mocha.vercel.app (public, no Vercel login). **AI:** Google Gemini free tier, key set in Vercel (not shown). **Profile:** test profile “U9 Live test”, Hazelnut + Dairy, deleted afterwards. Tested in the built-in browser.

**Deployment**
- Vercel blocked commit `740cf35` because the commit author email didn't match a GitHub account.
- This repository's author email was set to the GitHub noreply address, and commit `5106992` deployed.
- Later fixes `d90c088` → `1ec25f5` → `6aef9ff` → `721b7e4` → `d638290` all deployed automatically.

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Live recipe extraction | **Pass** | Taming Twins Nutella cake: 4 likely (same as local) |
| 2 | Conversational AI, grounded answer | **Pass** | “Which ingredients contain dairy?” → From the recipe: ingredients 1 (butter), 5 and 7 (Nutella), matching the page; plus a Not sure part about branded items. 3.0 s |
| 3 | Uncertain answer | **Pass** | “Is the Nutella made in a factory that also handles peanuts?” → only **Not sure**: the recipe doesn't say; check the label. 2.0 s |
| 4a | User correction (first try) | **Fail** | “That's wrong: caster sugar (ingredient 2) contains dairy” → `502 bad_output` (Gemini reply didn't match the answer format). Fixed in `d90c088`: earlier answers are sent back in Gemini's JSON shape, label variants are accepted, and one retry is allowed |
| 4b | User correction (after fix) | **Pass** | Same correction → From the recipe: “ingredient 2 lists only 225 g Caster sugar and does not mention dairy”; Not sure: check the label, use “Report a missed allergen”. It did not simply agree |
| 5 | Arabic question in chat | **Pass after one manual Retry** | First try `502 upstream` (Google error). After Retry: answer in Arabic citing ingredient 3 (eggs) and the step that beats them. On `d638290`: Arabic dairy question answered in 2.1 s citing ingredients 10 (butter) and 16 (cream cheese), both correct |
| 6a | Translation EN → AR (first version) | **Fail** | Only the title was translated. All 7 ingredient lines and 10 steps came back in English, but were labelled “machine translation”. Fixed in `1ec25f5`: the server now checks the output really is Arabic/English, retries, and otherwise shows “translation failed, try again” |
| 6b | Translation AR → EN | **Pass** | Al-Ain tea cake in the English interface: title, 8/8 ingredient lines and steps in English, labelled, with “Show original”. Allergens checked on the Arabic original (2 likely) |
| 6c | Translation EN → AR (after fixes) | **Fail (Google overload)** | Budget Bytes pasta in the Arabic interface: the page showed the honest “translation failed” state 4 times. Error code `gemini_503` (model overloaded), even with the fallback model added in `d638290`. Direct requests with the same text: 1 of 2, then 1 of 3 succeeded, with real Arabic lines (e.g. “2 ملعقة صغيرة بابريكا مدخنة”). No false translations were shown |
| 7 | Chat footer disclosure | **Pass** | “Answers by Gemini 3.5 Flash-Lite / Gemini 3.8 Flash (the second when the first is busy) via Google's free Gemini API… Google may use questions… don't type personal details” (English and Arabic) |
| 8 | Cross-site request to `/api/extract` | **Pass** | 403 |

**Conclusion:** the conversational layer works live: grounded answers, uncertainty and correction all passed. Gemini's free tier is unreliable at times (HTTP 503 / timeouts). Recipe translation is the most affected, because it sends the longest requests. When it fails, the app says so and offers Try again; it never shows untranslated text as a translation. For the study and the video, test right before the session, use Retry when needed, or use a paid key (Claude, or Gemini paid tier) for more reliable answers.

**Unit tests after these fixes:** 59 / 59 pass; `tsc` and `npm run build` pass.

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
