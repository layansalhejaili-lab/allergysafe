# AllergySafe

AllergySafe (by team MindLink, AI418 M3) is a working, responsive **hi-fi prototype website**. It reads a real recipe from a link and flags ingredients that may contain your allergens. It proposes **unverified** swaps and builds a modified recipe. It also answers questions about that recipe in a text chat.

It is an educational prototype. It cannot confirm that any food or product is safe.

## Project links

- **Live website (M3 prototype):** https://allergysafe-mocha.vercel.app
- **Figma M2 prototype:** https://www.figma.com/proto/XoQHEwMaB3y0p7SmADQu2t/MindLink?node-id=1-2&page-id=0%3A1&starting-point-node-id=1%3A2

## Documentation

- Approved design: Direction A “Fresh Pantry” ([docs/m3-proposal.html](docs/m3-proposal.html))
- Setup (Gemini or Claude API key, Wizard of Oz PIN, Vercel hosting): [docs/SETUP.md](docs/SETUP.md)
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
| W1 | Welcome: **Create profile / Continue** (Arabic: “إنشاء حساب / متابعة”) | `/` | New in M3; Arabic label changed after the usability study (F2) |
| A1 | Create profile: name + allergy checkboxes (+ “Other”) | `/profile/new` | Extends M2 **S1** (allergy profile) |
| A2 | Continue: open or choose a profile saved on this device | on `/` | Replaces the planned log-in screen |
| A3 | Profile settings: name, allergies, personalisation, display, language, switch or delete profile | `/account` | New; also where M2 S1 is edited |
| S2 | Recipe URL input (profile button upper-left; mirrored in Arabic) | `/analyze` | Kept; profile summary, “why am I seeing this” and “Which links work?” (usability fix F3) added |
| S3 / S6 | Allergen analysis, English / Arabic RTL (same screen, language switch) | `/analysis/[id]` | Real data; M2 called the Arabic screen “S3 Arabic” |
| S4 | Modified recipe, Dark Mode, A+ / A− | `/analysis/[id]/recipe` | Changes shown as original crossed out → proposed |
| S5 | Recipe link error with specific cause and recovery | `/analyze/error` | Kept; 12 distinct causes, including a platform-specific message for TikTok and other social media links (F3) |
| S7 | Recipe history (real, empty for a new profile) | `/history` | M2 figure 7 was labelled “S6” |
| S8 | Saved swaps + rejected swaps | `/saved` | M2 figure 9 was labelled “S7” |
| C1 | Recipe chat (desktop side panel, phone full-screen sheet) | on S3 | New conversational layer |

Display controls: A− / A+ (90–160%), Dark Mode and the English/Arabic switch are in the header of every screen (phone/tablet top bar, desktop sidebar), not only in Profile settings and S4 (usability fix F4). A “Contact & Support” footer and `/contact` page are on every screen.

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

**2. Conversational (Google Gemini API on the live site, text).** Code: `src/lib/ai.ts`, `src/lib/chat.ts`, `src/lib/gemini.ts`, `src/app/api/chat/route.ts`, `src/components/ChatPanel.tsx`.

- **Input:** the question, the saved recipe, the allergy list and the swap choices. The profile name is never sent. The server recomputes the rule findings itself.
- **Output:** 1–4 labelled parts: **From the recipe**, **Suggestion · unverified**, **Not sure**.
- **How the user corrects it:**
  - “That's wrong” sends a correction, which the model must re-check against the recipe;
  - Edit question;
  - Retry;
  - Clear conversation;
  - Close.
- **Active provider (live site):** **Google Gemini API, free tier.** The team set `GEMINI_API_KEY` in Vercel, and live tests (TEST-RESULTS Runs 6–8) confirmed that Gemini answers. The chat uses `gemini-3.5-flash-lite` (`GEMINI_MODEL`), and `gemini-3.8-flash` (`GEMINI_FALLBACK_MODEL`; `none` turns it off) answers when the first model is overloaded (503) or times out. The server calls Gemini's REST API directly; the key is sent in a request header, never in the URL or the page.
  - On the free tier Google may use the content to improve its products; the chat footer says so.
  - Replies are checked (zod) against the labelled answer format. A malformed reply is retried once, then shown as an error, never guessed. A Google 429 shows a “busy, wait a minute” message with Retry.
- **Optional provider:** Anthropic Claude (`claude-haiku-5-5`, `ANTHROPIC_MODEL`) through `@anthropic-ai/sdk`, pay-as-you-go (cost estimate in SETUP.md). It is used only if `ANTHROPIC_API_KEY` is set; then Claude is preferred unless `AI_PROVIDER=gemini`. It is not used on the live site.
- **Modes** (`src/lib/chat.ts`):
  - **AI**: when `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` is set (Claude is preferred if both are set; `AI_PROVIDER` forces one). This is the live site's mode, with Gemini.
  - **Disclosed Wizard of Oz**: when only `WIZARD_PIN` is set (or `CHAT_MODE=wizard`). A study team member answers from `/wizard` in the same labelled format, and the chat shows "Prototype assistant". This must be declared in M3 Part 2; see SETUP.md.
  - **Off**: neither is set; the chat says it isn't connected. It never shows canned replies.

## Arabic recipes and language

- **Arabic allergen detection:** each rule also has Arabic words. Matching ignores diacritics and hamza/ة/ى spelling variants, and accepts attached و/ف/ب/ل/ك and ال (e.g. "والزبدة", "بالبيض") but not longer words (so "بيضاء" ≠ "بيض"). Exceptions include "جوز الهند" (coconut), "جوزة الطيب" (nutmeg) and "حليب جوز الهند" (coconut milk).
- **Arabic recipe sites:** many don't publish standard recipe data. If a page has an "المكونات"/"Ingredients" heading with a list **and** a "طريقة التحضير"/"Method" heading with a list, AllergySafe reads those. S3 then shows a note to compare with the original. Tested on Mawdoo3, Edarabia, Al-Ain and Puck Arabia; some sites (Atyab Tabkha, Cookpad) block automated readers.
- **Language:** the whole interface (buttons, headings, warnings, navigation, errors, chat labels) is built in English and Arabic, with no API needed. Arabic uses `lang="ar"`, `dir="rtl"`, a mirrored layout and Arabic-Indic digits. **Recipe text (title, ingredients, steps) is always shown in its original language, exactly as published,** and is marked with its language (`lang`) so the browser's own Translate feature and screen readers handle it correctly. When the recipe's language differs from the interface, a note suggests using the browser's Translate option. Allergen rules always run on this original text. (Team decision, 25 Nov 2026: no translation service.)

## Running it

Node.js 20+ is required. On the team laptop it is installed in `~/.local/node/bin`:

```bash
export PATH="$HOME/.local/node/bin:$PATH"
```

```bash
npm install
```

Create your local settings file from the template, then fill in the values you need (see "Environment variables" below):

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Other commands:
- `npm test`: unit tests in `src/` (63 at the last run).
- `npm run check:urls`: 2 live extraction checks against real recipe sites (separate from `npm test`; results depend on those sites and the network).
- `npm run typecheck`: TypeScript check.
- `npm run build`: production build.
- `npm run build:offline`: the offline demo file (below).

## Environment variables

Settings are read only on the server, from `.env.local` on your computer (ignored by Git) or from the Vercel project's Environment Variables. `.env.example` is the committed template; it lists every name with an empty value and must never hold real values. None of them is needed for recipe extraction or the Adaptive layer; they only control the chat. “—” means optional, with the default used when it isn't set.

| Name | Used for | Where it is set |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key (chat) | Vercel (active provider); `.env.local` if you want the chat locally |
| `GEMINI_MODEL` | Main Gemini model (default `gemini-3.5-flash-lite`) | — |
| `GEMINI_FALLBACK_MODEL` | Model used when the main one is busy (default `gemini-3.8-flash`; `none` = off). Not listed in `.env.example` | — |
| `ANTHROPIC_API_KEY` | Optional Claude API key | Optional; not used on the live site |
| `ANTHROPIC_MODEL` | Claude model (default `claude-haiku-5-5`) | — |
| `AI_PROVIDER` | Force `gemini` or `claude` | — |
| `CHAT_HOURLY_LIMIT` | Chat questions per visitor IP per hour (default 60) | — |
| `WIZARD_PIN` | Team-only PIN for the disclosed Wizard of Oz console at `/wizard` | Study laptop (`.env.local`) |
| `CHAT_MODE` | Force `ai` or `wizard` | — |

Never paste a key or PIN into chat, screenshots, the report or a commit.

Stop `npm run dev` before running `npm run build`, because they share the `.next` folder. If the dev site shows “Cannot find module”, stop it, delete `.next` and start it again.

## Offline demo file (for presenting)

`npm run build:offline` creates **`offline/AllergySafe-offline-demo.html`**, a single file you can double-click and present without a server or internet. It contains the real screens and the real Adaptive rules. The differences are disclosed on screen:
- It can analyze only three recipes captured from real sites on 22 Nov 2026 (two English, one Arabic). Other links go to S5 with an honest message, and the broken-link demo still works.
- The chat is off, because it needs the server.
- Profiles are saved in that browser for this file only.

Use the live site (or `npm run dev`) to demo real link extraction, the chat or Wizard of Oz.

## Server parts

The prototype has no database. The server does only two things that a browser can't do safely:
1. **`/api/extract`**: fetches the recipe page and parses it (see below).
2. **`/api/chat`**: calls the Gemini API (or Claude, if configured) for the chat only. The key never reaches the browser.

Both endpoints:
- refuse requests from other websites (same-origin check);
- have a best-effort per-IP rate limit (extraction 30 per minute; chat `CHAT_HOURLY_LIMIT`, default 60 per hour);
- validate input sizes.

The live chat uses Gemini's free tier, which has no billing; Google's free-tier rate limits are the hard limit. If Claude is ever enabled, set a monthly spend cap in the Anthropic Console (SETUP.md).

## How recipe extraction works

The code is in `src/lib/recipe/`. The steps are:
1. Validate the URL: http/https only, no private addresses, no credentials or odd ports. Social media links (TikTok, Instagram, YouTube, Facebook, X, Snapchat, Threads, Pinterest) are stopped here, before any download (`src/lib/recipe/social.ts`).
2. Respect `robots.txt`.
3. Fetch on the server, with a 12-second timeout, a 5 MB limit and every redirect re-checked.
4. Parse the page (`src/lib/recipe/parse.ts`), in this order:
   1. schema.org `Recipe` JSON-LD (including `@graph` and `HowToSection`);
   2. schema.org Microdata;
   3. **page-headings fallback**, for sites without standard recipe data (common on Arabic sites): an “Ingredients”/“المكونات” heading followed by a list of at least 2 items **and** a “Method”/“طريقة التحضير” heading followed by a list. Requiring both keeps ordinary articles out. S3 then shows a note to compare with the original.

   A page with recipe data but no title or no ingredients is reported as incomplete. Missing data is never filled in.

Each failure leads to a specific S5 message, for example:
- social media links (platform-specific title and next steps);
- pages without recipe data;
- blocked pages (403/429, bot challenges);
- missing pages;
- timeouts;
- redirects to a home page.

AllergySafe never substitutes a sample recipe and never bypasses blocks.

**Data limits and costs**
- Sites that block automated readers can't be analysed. In testing, Serious Eats, Allrecipes and Simply Recipes returned 403.
- Recipes with neither structured data nor clear “Ingredients” and “Method” headings with lists can't be analysed.
- Allergen word lists cover English and Arabic, but no word list is complete, so the UI always says that no match does not mean safe.
- Quantities are never converted and nutrition is never recalculated (stated on S4).
- Hosting is on Vercel's free plan.
- The live chat uses the Gemini API free tier (no cost, but rate-limited and sometimes overloaded). If Claude is enabled instead, it costs about $0.0005–$0.0009 per question with Haiku 5.5 (estimate, SETUP.md).

## Security notes

- API keys (Gemini, and Claude if set) and the Wizard of Oz PIN are read only on the server and never sent to the browser.
- `.env`, `.env.local` and `.env.*.local` files and `references/` (which contains student IDs) are ignored by Git. Only the empty template `.env.example` is committed.
- Local profiles are not secured (see above).
- Next.js 15.5 bundles a PostCSS version with published advisories. They only affect build-time processing of untrusted CSS, which this app doesn't do.

## Known limitations

- Profiles and history exist only in one browser. They don't sync between devices and are lost if browser data is cleared.
- Chat conversations aren't saved; they reset when you leave the page.
- The chat needs a `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` (AI), or a `WIZARD_PIN` (Wizard of Oz).
- The Wizard of Oz queue works on a single running server (the study laptop), not reliably on Vercel.
- Gemini's free tier is sometimes overloaded (HTTP 503). The chat retries once and falls back to a second free model; if that also fails, the user sees “couldn't answer” with Retry (TEST-RESULTS Run 6).
