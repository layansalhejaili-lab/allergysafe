# AllergySafe development log (for M3 Appendix A)

Tool: **Claude Code** (desktop app), model Claude Opus 5.5. Each entry below says what the agent generated and what the team decided or changed by hand.
Keep adding entries. Teammates should record their own manual edits here with their initials.

## Session 1: 22 Nov 2026

### Prompt 1 (planning; verbatim from the team)

> I'm building AllergySafe, a functional AI-powered recipe customization website. Please read SPEC.md, CLAUDE.md, and all files in the screenshots/ and references/ folders before starting. … Do not start coding yet. Show me your proposed designs and implementation plan first so I can review and approve them.

*(Full text is in the Claude Code transcript; paste it in full into Appendix A.)*

**Agent output**
- Read SPEC.md, CLAUDE.md, the 3 PDFs and the 14 screenshots.
- Listed 13 gaps and conflicts:
  - product name;
  - three different screen numberings;
  - brand swaps vs the safety rules;
  - API key on a public link;
  - Arabic digits;
  - and others.
- Proposed two visual directions with mockups ([m3-proposal.html](m3-proposal.html)), the stack, the AI-layer design and a day-by-day plan.

### Team decisions (manual, from Prompt 2)

- Direction A “Fresh Pantry”.
- Product name AllergySafe; MindLink is the team name.
- Ask for a cost-effective chat model and explain costs before buying anything.
- Arabic-Indic digits in the Arabic UI; original recipe quantities preserved.
- Test accounts only; five real participants.
- GitHub connected; help needed with Supabase and Vercel.

### Prompt 2 (build; verbatim from the team)

> 1. Design: Option A — Fresh Pantry. 2. Product name: AllergySafe. MindLink is our team name. 3. AI model: Recommend a cost-effective model for the Conversational AI layer. Explain the API setup and costs before I purchase anything. 4. Arabic: Use Arabic-Indic digits in the Arabic interface, while preserving original recipe quantities. 5. Study accounts: Use test accounts, not participants' real personal information. The usability study will still involve five real participants. 6. GitHub: I have connected my GitHub account. Please help me set up Supabase and Vercel when needed. I also want the website to be fully functional, responsive, and capable of analyzing real recipe URLs from supported websites. Please start coding now. …

**Agent output**
- Installed Node.js 24 LTS into `~/.local/node` (the laptop had no Node). The download was checked against the official SHA-256 checksum.
- Built a Next.js 15 + TypeScript app with these parts:
  - Recipe extraction (`src/lib/recipe`): JSON-LD/Microdata parsing, SSRF protection, robots.txt, 11 error types.
  - Rule-based adaptive engine (`src/lib/allergens`): 15 allergen groups, “check label” rules, swaps with conflict filtering, preference ordering, user corrections.
  - Proposed modified-recipe builder: diff of original vs proposed, no invented text.
  - Supabase auth and database with Row-Level Security (`supabase/schema.sql`).
  - All screens: W1, A1, A2, A3, S2–S8, plus the chat.
  - Full English/Arabic dictionary with RTL layout; dark mode; A+/A−.
  - Claude API chat route with structured, labelled answers, rate limiting and an honest “not configured” state.
  - A development-only preview page.
- Tests: 29 unit tests, a live URL check and browser checks at 375/768/1440 px. Results are in [TEST-RESULTS.md](TEST-RESULTS.md).

**Bugs found by the agent's own checks and fixed**
- “unsalted butter” was not replaced inside “Beat the butter…” steps. Fixed by matching shorter words from the same rule.
- Nutella was not flagged for Dairy. Added chocolate/hazelnut spreads as a Dairy “check label” item.
- “cream cheese” matched “cream” instead of “cheese”. The longest phrase now wins.
- The phone top bar was crowded at 375 px. The brand word is hidden on narrow screens.
- The chat button overlapped “View modified recipe”. Moved it.
- Sidebar links failed the axe contrast check. Removed the opacity.
- BBC Good Food redirected to its regional home page. Added a specific S5 message.

**Manual changes by the team:** *(fill in)*

### Prompt 3 (GitHub; verbatim): “Yes, push it”

**Agent output**
- Made the first commit (`1f6abef`).
- Installed the GitHub CLI into `~/.local/bin` (checksum verified).
- Created the private repository `layansalhejaili-lab/allergysafe` and pushed `main`.

**Manual:** the team member signed in to GitHub in the browser themselves (device code).

### Prompt 4 (verbatim, summarised in the transcript): set up Supabase and remove the duplicate warning

**Agent output**
- Replaced two identical “Supabase not configured” warnings with one user-facing message and disabled the form while accounts were unavailable.
- Wrote Supabase setup steps.

**Superseded** by Prompt 5 before Supabase was connected.

### Prompt 5 (verbatim, first lines): switch to a simpler prototype

> For AI418 M3, AllergySafe is a working Hi-Fi (High-Fidelity) Prototype, not a production-ready commercial website. … 1. Remove the Supabase dependency for this prototype. 2. Simplify the account system … 3. Use browser `localStorage` … 4. Do not require real email addresses, passwords, or account authentication. … 9. Clearly document the simplified local profile system as a prototype feature, not real authentication. …

**Team decision (manual)**
- Replaced real accounts with local device profiles.
- This changed CLAUDE.md rule 6 and SPEC §2/§7; the agent added dated notes to both, and the team should review them.

**Agent output**
- **Removed:** Supabase (packages, schema, middleware, server actions, log-in and sign-up routes) and the dev-only preview page.
- **Added `src/lib/store.ts`:** `localStorage` store for several profiles, per-profile history (max 40) and preferences, with a warning when the browser blocks storage.
- **New screens:**
  - W1: Create profile / Continue, with a profile chooser when several profiles exist;
  - A1: name + allergies;
  - A3: edit profile, personalisation, display, language, switch profile, delete profile with in-page confirmation.
- **Server work reduced to two endpoints:**
  - `/api/extract` (recipe extraction);
  - `/api/chat` (Claude API), now sent the recipe and allergy list from the browser and recomputing findings itself.
  - Both have a same-origin check and a per-IP rate limit.
- **Converted screens:** S2–S8 now read and write local data. The adaptive rules and chat behaviour are unchanged.
- **Tested:** full workflow in the browser, axe scans, curl checks and a production build ([TEST-RESULTS.md](TEST-RESULTS.md), Run 2).

**Problems found and fixed during testing**
- A test script submitted the header language form instead of the profile form. This was a test mistake, not an app bug.
- Leftover “account” wording on S7 and S2 was changed to “profile” in English and Arabic.

**Not yet done:** the chat has not been tested with a real Claude API key.

### Prompt 6 (verbatim)

> first why dose the comuncation ai layer do not work , and if there is no way to make it connected to real ai agent, how can we make it as the wizard of oz method, second translate every thing in the page when switched the language if Arabic make it in English and vice versa, also when Arabic recipe entered it doesn't detect any allergen although they exists

**Diagnosis**
- **Chat:** no `ANTHROPIC_API_KEY` was configured, so the chat was intentionally off.
- **Arabic recipes, cause 1:** the allergen dictionary had English words only.
- **Arabic recipes, cause 2:** most Arabic recipe sites tested don't publish schema.org recipe data, so extraction failed before detection started.

**Agent output**
- **Arabic allergen detection:**
  - Arabic words added for all 15 allergen groups;
  - matching folds diacritics and hamza/ة/ى and handles attached و/ف/ب/ل/ك + ال;
  - exceptions such as coconut, nutmeg and coconut milk;
  - 10 new unit tests.
- **Extraction fallback:** reads "المكونات / Ingredients" and "طريقة التحضير / Method" headings with lists. It requires both, and S3 shows a note when it is used.
- **Disclosed Wizard of Oz:**
  - chat modes ai / wizard / off;
  - server-memory question queue;
  - PIN-protected `/wizard` console with recipe context, labelled reply parts and templates;
  - the participant chat polls for the answer and shows "Prototype assistant".
- **Translation:**
  - `/api/translate` (Claude) translates the recipe text when its language differs from the interface;
  - cached per recipe, labelled, with "Show original";
  - honest banner when there is no key;
  - allergen rules still use the original text.
- **Also translated:** history titles and the S4 legend label.
- **Tested:** browser and live checks ([TEST-RESULTS.md](TEST-RESULTS.md), Run 3).

**Team decision still needed (manual):** use a real Claude key (recommended; needed for translation) or run the chat as Wizard of Oz, and declare it in Part 2.

### Prompt 7 (verbatim)

> no send me the website in HTML file that i can download and present

**Agent response:** explained that one downloaded HTML file has no server, so it can't fetch recipe links or run the chat. Offered three options; the team chose **"Clickable offline demo"**.

**Agent output**
- `offline/`: a separate build (`npm run build:offline`) that bundles the **real** screens and allergen rules with esbuild into one self-contained file, `offline/AllergySafe-offline-demo.html` (~400 KB).
- Server-only pieces are swapped for small offline stand-ins:
  - `next/link` and `next/navigation` become a hash router;
  - the language switch uses localStorage instead of a cookie;
  - link analysis can open only three recipes captured from real sites by the app's own extractor on 22 Nov 2026 (Taming Twins Nutella cake, Budget Bytes Cajun pasta, Al-Ain Arabic tea cake). Any other valid link goes to S5 with "This demo file can't open new links". A sample recipe is never shown in place of a different link.
- Chat and translation are off in the file, with an on-screen explanation. A banner on every screen says it is an offline demo.
- Fix found while testing: the chat footer named "Claude Haiku 5.5" even when the chat was off. It is now shown only when the chat is connected (also on the live site).
- **Tested:** see [TEST-RESULTS.md](TEST-RESULTS.md), Run 4.

### Prompt 8 (verbatim)

> is there real AI API is available without additional charges

**Agent response:** searched current sources:
- Claude's API has no ongoing free tier, only a small new-account credit whose amount isn't officially confirmed.
- Google's Gemini API has a free tier with no card, but free-tier content may be used to improve Google's products.
- GitHub Models was reportedly retired.

The team chose **"Add Gemini free tier"** (verbatim button reply).

**Agent output**
- `src/lib/ai.ts`: provider choice. Claude if `ANTHROPIC_API_KEY` is set, else Gemini if `GEMINI_API_KEY` is set; `AI_PROVIDER` forces one.
- `src/lib/gemini.ts`: a small REST client for Gemini `generateContent`:
  - the key goes in a header, never the URL;
  - it asks for a JSON reply and validates it with zod;
  - a malformed reply becomes an error, and safety blocks become a refusal.
- Chat and recipe translation use Gemini when it is the active provider. The grounding prompt and the labelled answer format stay the same.
- The chat footer names the model ("Gemini 3.5 Flash-Lite") and warns that, on the free tier, Google may use questions to improve its products. Privacy text no longer names only Claude.
- **Manual step for the team:** create the key in Google AI Studio and put it in `.env.local` / Vercel (SETUP.md 1b).
- **Tested:** mocked unit tests only ([TEST-RESULTS.md](TEST-RESULTS.md), Run 5). No real Gemini call yet.

### Deployment fix (25 Nov 2026)

Vercel blocked the automatic deployment of commit `740cf35` because the commit author email couldn't be matched to a GitHub account. This repository's Git author email (repository setting only) was changed to the account's GitHub noreply address. Earlier commits were not rewritten. The next commit was then pushed to trigger a new deployment.

## Appendix A: the five most important prompts

Pick the five most important prompts from the transcript and paste them **verbatim** (not shortened like above). Candidates so far: Prompt 1 (plan), Prompt 2 (build), Prompt 5 (switch to local profiles), Prompt 6 (Arabic detection, Wizard of Oz, translation).

### Prompt 9 (verbatim, first lines)

> I have added GEMINI_API_KEY to Vercel and redeployed AllergySafe. Please check whether the latest Gemini integration and bilingual translation changes are committed and pushed to GitHub. Verify that the current Production deployment contains those changes. If not, push the latest code and deploy it. Then test the live Conversational AI, an uncertain answer, user correction, and Arabic/English translation on the deployed website.

**Agent work:**
- Found that the Gemini work wasn't committed. Committed and pushed it.
- Diagnosed two Vercel blockers: the commit author email, and Vercel Authentication. The team fixed the protection setting and supplied the URL.
- Ran the live tests and fixed three problems found in them:
  - a correction reply in the wrong format (`d90c088`);
  - untranslated text labelled as a translation (`1ec25f5`);
  - Google 503 overloads, handled with a retry, a content-free error code and a fallback model (`6aef9ff`, `721b7e4`, `d638290`).
- **Results:** [TEST-RESULTS.md](TEST-RESULTS.md), Run 6.
- **Still failing:** English → Arabic recipe translation during Google free-tier overloads.


### Prompt 10 (verbatim, first lines)

> I want to separate recipe translation from Gemini. Please make the following changes to AllergySafe: 1. Keep Gemini for Conversational AI only… 2. Use a separate, reliable translation solution for recipe ingredients and cooking instructions. Prefer a free solution… 3. Keep interface translations… built into the website without requiring an API… 6. If translation fails, display the original recipe text with a clear warning and a retry option. Never present incomplete translations as successful. 7. Do not enable paid services or billing without my approval.

**Agent research:** compared free options.
- **Google Cloud Translation and Azure:** both need a billing account or card, which rule 7 doesn't allow.
- **MyMemory:** small, inconsistent daily limits.
- **Cloudflare Workers AI m2m100:** a 10,000 neurons/day free allocation, but a weaker model.
- **Chosen: DeepL API Free.** It is a dedicated translation engine. DeepL's developer page says "Start free, no credit card required", and over the quota it returns HTTP 456 (blocked, not billed). It can leave tagged text untouched, which protects quantities.
- **Not confirmed from the docs:** Arabic support, the exact free monthly quota, and the Free-API data terms. These are to be checked with the team's key.

**Agent output**
- `src/lib/deepl.ts`:
  - every number and fraction is wrapped in `<n>` tags with `ignore_tags`, then checked identical after translation;
  - long recipes are split into batches;
  - errors: 456 quota, 429/5xx retried once, 403.
- `src/lib/translate.ts`:
  - DeepL only, all-or-nothing;
  - rejects untranslated lines;
  - cached translations are tagged `deepl-1`, so old Gemini translations stored in browsers are ignored.
- **UI:**
  - the failure state shows the original recipe with a ⚠ warning ("Nothing was partly translated") and a Try again button;
  - the translated label says "Machine translation by DeepL. Quantities are kept exactly as published…".
- **Chat hardening:**
  - a Gemini timeout now falls back to the second model;
  - a Google 429 shows "busy, wait a minute, Retry".
- **Tested:** [TEST-RESULTS.md](TEST-RESULTS.md), Run 7. Chat and Arabic RTL passed live. Translation awaits the team's DeepL key.

### Prompt 11 (verbatim, first lines)

> I want to simplify the translation feature in AllergySafe. Please remove the DeepL dependency. I don't want to create another API account or key just for translation. Keep all interface elements fully bilingual in English and Arabic, with correct RTL and LTR layouts. Display recipe ingredients and instructions in their original language. Users may use their browser's built-in translation feature if they want to translate the recipe.

**Team decision (manual, 25 Nov 2026):** no recipe translation service. This supersedes Prompt 10's DeepL work, which was never connected (no key was created).

**Agent output**
- Deleted `src/lib/deepl.ts`, `src/lib/translate.ts`, `/api/translate` and their tests. Removed `DEEPL_API_KEY` from the env files and the cached-translation field from local storage.
- `src/components/screens/RecipeLanguageNote.tsx`:
  - detects the recipe's language;
  - when it differs from the interface, shows a bilingual note: "shown in its original language, exactly as published… use your browser's Translate option… allergens are checked on this original text".
- Recipe title, ingredients and steps carry `lang="en"`/`lang="ar"` on S3 and S4, so the browser's Translate feature and screen readers treat them correctly.
- Unchanged:
  - the interface dictionaries (English and Arabic);
  - the Adaptive rules;
  - the Gemini chat;
  - the main workflow (S2 → S3/S6 → S4, S5, S7, S8).
- **Tested live:** [TEST-RESULTS.md](TEST-RESULTS.md), Run 8. All 8 checks passed (one chat question needed Retry after a Google 429).

### Prompt 12 (verbatim, first lines)

> Please add a Contact & Support section to AllergySafe to satisfy the M3 contact requirement. Add a visible "Contact & Support" link in the footer of every page. Display the team email: hci.project.mindlink@gmail.com. Make the email clickable using a mailto link. Include the message: "Experiencing an issue or have feedback? Contact our team." Provide the Arabic version: "هل تواجه مشكلة أو لديك ملاحظات؟ تواصل مع فريقنا."

**Agent output**
- `src/components/SiteFooter.tsx`, `src/lib/contact.ts`:
  - a footer on every page (app screens, public screens, 404), placed outside `<main>`;
  - it holds the Contact & Support link, the message and the mailto email, with the email in an LTR `<bdi>` for Arabic.
- `/contact` page (`ContactScreen.tsx`):
  - the team-supplied English and Arabic messages, used verbatim;
  - an email button, a privacy note and a "not for medical help" warning, all agent-written.
- **CSS:** only the footer spacing (above the phone tab bar). The rest of the design is unchanged.
- **Tested live:** [TEST-RESULTS.md](TEST-RESULTS.md), Run 9. All checks passed.

### Prompt 13 (verbatim, first lines)

> We completed our usability study and identified three usability problems. Please implement the following changes: F2 – Arabic account creation (S1): Change the Arabic button label from "إنشاء ملف" to "إنشاء حساب" to make its purpose clearer. F3 – Unsupported recipe links (S3/S4): Add clear instructions about supported recipe website links and display a specific, helpful error message for unsupported TikTok and other social media links. F4 – Text size accessibility: Add accessible A+ and A− controls to the main interface so users can adjust text size without returning to profile settings.

**Source of the findings:** the team's own usability study. The agent didn't see the study data and invented no participant details.

**Agent output**
- **F2:**
  - `dict.ts`: Arabic Welcome button “إنشاء حساب”.
  - Agent choice: the form button was also changed, to “إنشاء الحساب”, for consistency.
- **F3:**
  - `src/lib/recipe/social.ts`: a list of social media hosts, checked in `normalizeUrl` before any download, so no request is made to those sites. The new error code is `social_media`, with the platform as detail.
  - The S5 screen gets a platform-specific title, explanation and three “to check this recipe” steps.
  - The S2 screen gets a “Which links work?” section.
  - All the wording (EN/AR) is agent-written from the team's brief.
- **F4:**
  - `TextSizeControls` gains a compact mode with a screen-reader-only percentage. All copies follow the shared `data-fs` value.
  - Placement: phone/tablet top bar, desktop sidebar and public header.
- **Fixes found while testing:**
  - Mirrored “−A/+A” labels in Arabic.
  - The phone page scrolled sideways at 125–160% (public header, contact email button).
- **Unchanged:** the recipe workflow, the Adaptive rules, the Gemini chat and the visual design (except the A−/A+ buttons and the link guidance).
- **Tested:** [TEST-RESULTS.md](TEST-RESULTS.md), Run 10. Figures 12–14 are in `docs/m3-figures/`.

