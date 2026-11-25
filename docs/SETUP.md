# AllergySafe setup guide (Claude API key, Vercel)

The prototype has **no database and no accounts service**. Profiles, recipe history and saved swaps live in each visitor's browser (see README, “Local profiles”). Only two things need setting up:

| Service | What it does in AllergySafe | Cost |
|---|---|---|
| Anthropic API | The conversational AI layer (recipe chat) | Pay-as-you-go credits; estimate below |
| Vercel | Hosts the public prototype URL and runs the two server endpoints | Free Hobby plan |

Never paste a key into chat, a screenshot, the report or a Git commit. Keys go into `.env.local` on your computer (ignored by Git) and into Vercel's Environment Variables.

---

## 1. Anthropic API (conversational AI): recommended model Claude Haiku 5.5

**Recipe translation is separate:** since 25 Nov 2026 recipe text is translated with DeepL (section 1c), not with the chat AI. This key is only for the chat.

**Why Haiku 5.5:** the chat answers short questions about one recipe that is already in the prompt. That's a simple grounded Q&A job, and Haiku 5.5 is the lowest-cost current Claude model. The app asks for a structured answer (recipe fact / unverified suggestion / not sure) at low effort to keep answers quick and cheap. You can change the model later with one setting (`ANTHROPIC_MODEL`).

**Price (Anthropic list price, prompts under 100K tokens):** $0.10 per million input tokens and $0.50 per million output tokens.

**Estimated cost per question:** about 3,000–5,000 input tokens (instructions + the whole recipe + earlier messages) and about 300–700 output tokens. That comes to **$0.0005–$0.0009 per question**.

| Usage | Estimated cost |
|---|---|
| Team testing, ~300 questions | ≈ $0.25 |
| Study: 5 participants × ~10 questions | ≈ $0.05 |
| 1,000 questions | ≈ $0.50–$0.90 |

These are estimates from the prompt size, not measured bills. Check real usage in the Console after testing.

**Steps**
1. Go to https://console.anthropic.com and create an account. Use a team member's account; the team pays.
2. **Settings → Billing:** add a payment method and buy the smallest credit amount offered.
3. **Settings → Limits:** set a low **monthly spend limit**, for example $5. Because the prototype has no logins, this cap is what protects you if the public link is abused.
4. **API Keys → Create Key**, name it `allergysafe`, and copy it once.
5. Open `.env.local` in the project folder, set `ANTHROPIC_API_KEY=` to the key and save. Restart `npm run dev`.
6. Optional settings:
   - `ANTHROPIC_MODEL` (default `claude-haiku-5-5`);
   - `CHAT_HOURLY_LIMIT` (default 60 questions per visitor IP per hour).

How the key is protected:
- It is read only by the server (`src/lib/chat.ts`) and never sent to the browser.
- The chat endpoint refuses requests from other websites and is rate-limited per IP address.
- The prompt contains the recipe and allergy list, never the profile name.
- Until the key is set, the chat panel says it isn't connected. It never shows invented answers.

## 1b. Free alternative: Google Gemini API (free tier)

If the team doesn't want to pay for Claude, AllergySafe can use **Google's Gemini API free tier** for the chat. (Recipe translation uses DeepL, section 1c.) No credit card is needed.

**Model:** `gemini-3.5-flash-lite` by default. Google's models page marks it "Stable", and the pricing page lists it as free of charge on the free tier (both checked 25 Nov 2026). You can change it with `GEMINI_MODEL`.

**Before you choose it, know the trade-offs:**
- **Privacy:** Google's pricing page says free-tier content is "used to improve our products". AllergySafe sends the recipe, the allergy list and the questions, never the profile name. The chat footer tells users not to type personal details. Say this in the report.
- **Reliability:** in live tests (25 Nov) Google sometimes answered 503 "overloaded". AllergySafe retries and falls back to `gemini-3.8-flash` (`GEMINI_FALLBACK_MODEL`). If both are busy, the chat says it couldn't answer and offers Retry. This is why translation was moved to DeepL.
- **Limits:** free-tier requests per minute and per day are limited and can change. If the limit is reached, the chat shows its "too many questions" message. Check the current limits in AI Studio before the study.
- **Report:** in Part 2, say the conversational layer uses Google Gemini (free tier), not Claude.

**Steps**
1. Go to https://aistudio.google.com and sign in with a team Google account.
2. Click **Get API key → Create API key** and copy it once.
3. Open `.env.local`, set `GEMINI_API_KEY=` to the key, save, and restart `npm run dev`.
4. Leave `ANTHROPIC_API_KEY` empty. If both keys are set, Claude is used unless you add `AI_PROVIDER=gemini`.
5. For Vercel, add `GEMINI_API_KEY` under **Environment Variables** and redeploy.

The key is read only on the server (`src/lib/gemini.ts`) and sent to Google in a request header, never in the page or the URL. Never paste it into chat, screenshots or Git.

## 1c. Recipe translation: DeepL API Free (recommended, free)

Recipe text (title, ingredients, steps) is translated with **DeepL**, a dedicated translation service, separately from the chat. The interface (buttons, headings, warnings, navigation) is translated by AllergySafe's own built-in dictionaries and needs no API, so Arabic RTL works with or without any key.

**Why DeepL:**
- It is a dedicated translation engine, not a chat model, so it doesn't invent, merge or skip lines.
- DeepL's developer page says "Start free, no credit card required". When the free quota is used up it answers "quota exceeded" (HTTP 456), so you are blocked, not billed.
- It can leave marked parts untouched. AllergySafe marks every number and fraction, so quantities come back exactly as published and are then checked.

**Limits (check them when you sign up; the docs we could read didn't show every detail):**
- **Free quota:** a monthly character limit. One recipe is roughly 1,500–3,000 characters, so a 500,000-character quota would cover hundreds of recipes. Check your own quota in the DeepL account.
- **Arabic support:** must be confirmed with your key. The live test checks it.
- **Privacy:** only the recipe text (public web content) is sent, never the profile name or allergies. We could not confirm DeepL's Free-API data terms; read them at sign-up and mention this in the report.
- **Accuracy:** machine translation can still mistranslate an ingredient name. The page labels it, offers Show original, and allergens are always checked on the original text.

**What happens on failure:** the whole translation is rejected (never shown half-done) if:
- any line comes back untranslated;
- any number changed;
- DeepL is busy, the quota is used up, or the key is wrong.

The page then shows the original recipe with a warning and **Try again**.

**Steps**
1. Go to https://www.deepl.com/pro-api and choose the **DeepL API Free** plan. Don't pick a paid plan or a trial.
2. Create the account. If it asks for a payment method, stop and tell the team; don't add one without approval.
3. Open **Account → API Keys** and copy the key. Free keys end in `:fx`.
4. In Vercel → allergysafe → **Settings → Environment Variables**, add `DEEPL_API_KEY` for Production, save, then **Deployments → ⋯ → Redeploy** the latest deployment.
5. For local use, put it after `DEEPL_API_KEY=` in `.env.local`.

## 2. No key yet? Disclosed Wizard of Oz chat

The M3 brief allows **Wizard of Oz** (a teammate plays the AI) if you declare it in Part 2. AllergySafe supports it so the conversational layer still works in sessions:

1. In `.env.local` set a team-only PIN, e.g. `WIZARD_PIN=` followed by 6 digits (one was generated for you on the team laptop). If a Claude key is also set and you still want the wizard, add `CHAT_MODE=wizard`.
2. Run the app on the study laptop: `npm run dev` (or `npm run build` then `npm start`).
3. The wizard opens **`/wizard`** on another device on the same Wi‑Fi (use the "Network" address that `npm run dev` prints, e.g. `http://192.168.x.x:3000/wizard`), out of the participant's sight, and enters the PIN.
4. When the participant asks a question, it appears in the console with the recipe, the rule findings and the allergy list. Reply in 1–4 labelled parts (From the recipe / Suggestion · unverified / Not sure). Templates help keep answers consistent. The participant's chat waits up to 3 minutes.
5. Rules for the wizard: answer only from the recipe shown; never say a product is safe; use "Not sure" when the recipe doesn't say. This mirrors the AI's instructions.
6. In the chat, answers are labelled "Prototype assistant", not "Claude". After each session, tell the participant that a team member wrote the chat answers (debrief). Write in the report (Part 2) that the conversational layer was Wizard of Oz.

Limits: the question queue lives in the running server's memory. It works on the study laptop, but **not reliably on Vercel** (serverless instances don't share memory). Use the laptop for Wizard of Oz sessions.

## 3. Vercel (public prototype link): free

1. The code is already in the private GitHub repository `layansalhejaili-lab/allergysafe`.
2. Go to https://vercel.com, sign in with that GitHub account, then **Add New → Project** and import `allergysafe`. The framework (Next.js) is detected automatically.
3. **Environment Variables:** add `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`, `CHAT_HOURLY_LIMIT`).
4. Click **Deploy** and copy the URL.
5. **Settings → Deployment Protection:** make sure Vercel Authentication is **off for Production**. Then open the URL in a **private/incognito window** to confirm anyone can open it (rubric requirement).

Notes:
- In a private window the browser may block or wipe saved data when it closes. The app shows a warning when it can't save.
- Vercel runs the server in the US by default. Some recipe sites behave differently by country (BBC Good Food sent our Middle East test to its regional home page). Re-run the URL check after deploying.

## 4. For the usability study

- Use one browser on one laptop. Each participant creates a profile with a code (U1…U5), not their real name.
- After the session, open **Profile settings → Delete this profile** to remove their data. Clearing the browser's site data for AllergySafe removes everything.
- Keep the chat key active during the sessions; the Conversational AI layer must be exercised by at least one task.
