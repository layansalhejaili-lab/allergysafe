# AllergySafe

AllergySafe (by team MindLink, AI418 M3) is a working, responsive **hi-fi prototype website**. It reads a real recipe from a link and flags ingredients that may contain your allergens. It proposes **unverified** swaps and builds a modified recipe. It also answers questions about that recipe in a text chat.

It is an educational prototype. It cannot confirm that any food or product is safe.

- Approved design: Direction A “Fresh Pantry” ([docs/m3-proposal.html](docs/m3-proposal.html))
- Setup (Claude API key, hosting): [docs/SETUP.md](docs/SETUP.md)
- What was tested and what failed: [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md)
- Development log for Appendix A: [docs/DEVLOG.md](docs/DEVLOG.md)

## Local profiles (prototype feature, not authentication)

On 22 Nov 2026 the team chose to replace real accounts with **local device profiles**:
- A profile is a name plus allergy checkboxes. There is no email and no password.
- Profiles, recipe history and saved swaps are stored in the browser's `localStorage` on this device only. Code: `src/lib/store.ts`.
- Several profiles can live on one device, and **Continue** lets you pick one. This suits running five study participants on one laptop.
- Anyone using the same browser can open, edit or delete these profiles. Clearing browser data deletes them.
- Nothing is protected, so participants should use codes such as “U1”, not real names.
- If the browser blocks storage (some private windows), the app warns that data will be lost when the page closes.

This is **not** real or secure authentication and must not be described as such in the report.

## Screens

| ID | Screen | Route | Change from M2 |
|---|---|---|---|
| W1 | Welcome: **Create profile / Continue** | `/` | New in M3 |
| A1 | Create profile: name + allergy checkboxes (+ “Other”) | `/profile/new` | Extends M2 **S1** (allergy profile) |
| A2 | Continue: open or choose a profile saved on this device | on `/` | Replaces the planned log-in screen |
| A3 | Profile settings: name, allergies, personalisation, display, language, switch or delete profile | `/account` | New; also where M2 S1 is edited |
| S2 | Recipe URL input (profile button upper-left; mirrored in Arabic) | `/analyze` | Kept; profile summary and “why am I seeing this” added |
| S3 / S6 | Allergen analysis, English / Arabic RTL (same screen, language switch) | `/analysis/[id]` | Real data; M2 called the Arabic screen “S3 Arabic” |
| S4 | Modified recipe, Dark Mode, A+ / A− | `/analysis/[id]/recipe` | Changes shown as original crossed out → proposed |
| S5 | Recipe link error with specific cause and recovery | `/analyze/error` | Kept; 11 distinct causes |
| S7 | Recipe history (real, empty for a new profile) | `/history` | M2 figure 7 was labelled “S6” |
| S8 | Saved swaps + rejected swaps | `/saved` | M2 figure 9 was labelled “S7” |
| C1 | Recipe chat (desktop side panel, phone full-screen sheet) | on S3 | New conversational layer |

## The two AI layers

**1. Adaptive (rule-based, not a trained model).** Code: `src/lib/allergens/`. It runs in the browser.

- **Input:** the profile's allergies (4 checkboxes + free-text “Other”), saved swaps, rejected swaps, the personalisation switch and the extracted ingredient lines.
- **Output that changes the interface:**
  - which lines are flagged and how strongly (✕ likely / ? check label);
  - the warning text;
  - which swaps appear, and in what order (★ saved swaps first, also on later recipes);
  - swaps hidden when they contain another of your allergies.
- **When unsure, it says so:**
  - “check label” items (chocolate, stock cubes, soy sauce…);
  - lines the recipe itself calls “dairy-free”;
  - “Other” allergies the rules don't know (shown with “?”, with a message that they can't be checked).
- **How the user corrects it:**
  - Reject a swap (hidden until restored in S8);
  - “Use this”;
  - save or remove a preference;
  - “I checked this label”;
  - “Report a missed allergen”;
  - edit allergies (the same saved recipe re-adapts and says the profile changed);
  - turn personalisation off.

**2. Conversational (Claude API or Gemini API, text).** Code: `src/lib/chat.ts`, `src/lib/gemini.ts`, `src/app/api/chat/route.ts`, `src/components/ChatPanel.tsx`.

- **Input:** the question, the saved recipe, the allergy list and the swap choices. The profile name is never sent. The server recomputes the rule findings itself.
- **Output:** 1–4 labelled parts: **From the recipe**, **Suggestion · unverified**, **Not sure**.
- **How the user corrects it:**
  - “That's wrong” sends a correction, which the model must re-check against the recipe;
  - Edit question;
  - Retry;
  - Clear conversation;
  - Close.
- **Model:** `claude-haiku-5-5` by default (pay-as-you-go, cost estimate in SETUP.md), or Google `gemini-3.5-flash-lite` on Gemini's **free tier** when only `GEMINI_API_KEY` is set (SETUP.md 1b). On the free tier Google may use the content to improve its products; the chat footer says so. Gemini replies are checked against the same answer format, and a malformed reply is shown as an error, not guessed.
- **Modes** (`src/lib/chat.ts`):
  - **AI**: when `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` is set (Claude is preferred; `AI_PROVIDER` forces one).
  - **Disclosed Wizard of Oz**: when only `WIZARD_PIN` is set (or `CHAT_MODE=wizard`). A study team member answers from `/wizard` in the same labelled format, and the chat shows "Prototype assistant". This must be declared in M3 Part 2; see SETUP.md.
  - **Off**: neither is set; the chat says it isn't connected. It never shows canned replies.

## Arabic recipes and translation

- **Arabic allergen detection:** each rule also has Arabic words. Matching ignores diacritics and hamza/ة/ى spelling variants, and accepts attached و/ف/ب/ل/ك and ال (e.g. "والزبدة", "بالبيض") but not longer words (so "بيضاء" ≠ "بيض"). Exceptions include "جوز الهند" (coconut), "جوزة الطيب" (nutmeg) and "حليب جوز الهند" (coconut milk).
- **Arabic recipe sites:** many don't publish standard recipe data. If a page has an "المكونات"/"Ingredients" heading with a list **and** a "طريقة التحضير"/"Method" heading with a list, AllergySafe reads those. S3 then shows a note to compare with the original. Tested on Mawdoo3, Edarabia, Al-Ain and Puck Arabia; some sites (Atyab Tabkha, Cookpad) block automated readers.
- **Translation (separate from the chat):** the whole interface switches language using built-in dictionaries (no API). When the recipe's own text is in the other language, it is translated with **DeepL API Free** (`src/lib/deepl.ts`, `src/lib/translate.ts`). Every number and fraction is protected so quantities come back exactly as published, and they are checked afterwards. The translation is all-or-nothing: if any line is untranslated or any number changed, the original is shown with a warning and Try again. It is cached per recipe, labelled, with Show original. Allergen rules always run on the original text.

## Running it

Node.js 20+ is required. On the team laptop it is installed in `~/.local/node/bin`:

```bash
export PATH="$HOME/.local/node/bin:$PATH"
```

```bash
npm install
```

```bash
npm run dev
```

Other commands:
- `npm test`: unit tests.
- `npm run check:urls`: live extraction against real sites.
- `npm run build`: production build.

Stop `npm run dev` before running `npm run build`, because they share the `.next` folder. If the dev site shows “Cannot find module”, stop it, delete `.next` and start it again.

## Offline demo file (for presenting)

`npm run build:offline` creates **`offline/AllergySafe-offline-demo.html`**, a single file you can double-click and present without a server or internet. It contains the real screens and the real Adaptive rules. The differences are disclosed on screen:
- It can analyze only three recipes captured from real sites on 22 Nov 2026 (two English, one Arabic). Other links go to S5 with an honest message, and the broken-link demo still works.
- The chat and recipe translation are off, because they need the server.
- Profiles are saved in that browser for this file only.

Use the live site (or `npm run dev`) to demo real link extraction, the chat or Wizard of Oz.

## Server parts

The prototype has no database. The server does only two things that a browser can't do safely:
1. **`/api/extract`**: fetches the recipe page and parses it (see below).
2. **`/api/chat`**: calls the Claude or Gemini API, and **`/api/translate`** calls DeepL. Keys never reach the browser.

Both endpoints:
- refuse requests from other websites (same-origin check);
- have a best-effort per-IP rate limit;
- validate input sizes.

The Anthropic monthly spend cap is the hard cost limit.

## How recipe extraction works

The code is in `src/lib/recipe/`. The steps are:
1. Validate the URL: http/https only, no private addresses, no credentials or odd ports.
2. Respect `robots.txt`.
3. Fetch on the server, with a 12-second timeout, a 5 MB limit and every redirect re-checked.
4. Parse schema.org `Recipe` JSON-LD (including `@graph` and `HowToSection`), falling back to Microdata.

Each failure leads to a specific S5 message:
- pages without recipe data;
- blocked pages (403/429, bot challenges);
- missing pages;
- timeouts;
- redirects to a home page.

AllergySafe never substitutes a sample recipe and never bypasses blocks.

**Data limits and costs**
- Sites that block automated readers can't be analysed. In testing, Serious Eats, Allrecipes and Simply Recipes returned 403.
- Recipes without structured data can't be analysed.
- Allergen word lists cover English and Arabic, but no word list is complete, so the UI always says that no match does not mean safe.
- Quantities are never converted and nutrition is never recalculated (stated on S4).
- Hosting is on Vercel's free plan.
- The chat uses the Claude API pay-as-you-go, about $0.0005–$0.0009 per question with Haiku 5.5.

## Security notes

- The Anthropic key is read only on the server.
- `.env*` files and `references/` (which contains student IDs) are ignored by Git.
- Local profiles are not secured (see above).
- Next.js 15.5 bundles a PostCSS version with published advisories. They only affect build-time processing of untrusted CSS, which this app doesn't do.

## Known limitations

- Profiles and history exist only in one browser. They don't sync between devices and are lost if browser data is cleared.
- Chat conversations aren't saved; they reset when you leave the page.
- The chat needs an `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` (AI), or a `WIZARD_PIN` (Wizard of Oz); recipe translation needs a `DEEPL_API_KEY`.
- The Wizard of Oz queue works on a single running server (the study laptop), not reliably on Vercel.
- Gemini's free tier is sometimes overloaded (HTTP 503). The chat retries once and falls back to a second free model; if that also fails, the user sees “couldn't answer” with Retry (TEST-RESULTS Run 6). Recipe translation no longer uses Gemini.
- DeepL Free has a monthly character quota. When it's used up, translation shows the original recipe with a warning.
