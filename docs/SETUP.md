# AllergySafe setup guide (Supabase, Anthropic API, Vercel)

You create these accounts and paste the keys yourselves. Never paste a key into chat, a screenshot, the report or a Git commit.
Keys go into `.env.local` (on your computer, already ignored by Git) and into Vercel's Environment Variables.

| Service | What it does in AllergySafe | Cost for this project |
|---|---|---|
| Supabase | Real accounts (hashed passwords, sessions), profiles, history, saved swaps | Free plan |
| Anthropic API | The conversational AI layer (recipe chat) | Pay-as-you-go credits; estimate below |
| Vercel | Hosts the public prototype URL | Free Hobby plan |

---

## 1. Supabase (accounts and data) — free

1. Go to https://supabase.com → **Start your project** → sign in (GitHub works).
2. **New project**. Name: `allergysafe`. Generate a strong database password and keep it in a password manager (the app never needs it). Region: closest to your users (e.g. Frankfurt or Mumbai). Plan: **Free**.
3. When the project is ready: **SQL Editor → New query**, paste the whole file [`supabase/schema.sql`](../supabase/schema.sql), press **Run**. You should see "Success. No rows returned".
4. **Authentication → Sign In / Providers → Email**: keep Email enabled. For the usability study week, turn **Confirm email OFF** so test accounts can log in straight away (the free plan's built-in email sender allows only a few emails per hour). You can turn it back on later.
5. **Authentication → URL Configuration**: set **Site URL** to your Vercel URL once you have it (step 3), e.g. `https://allergysafe-mindlink.vercel.app`.
6. **Project Settings → API** (or **Connect**): copy
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   These two are designed to be public; Row-Level Security in `schema.sql` is what protects each account's data. **Do not** use the `service_role` / secret key anywhere.

Free-plan note: a free project pauses after about a week with no activity. Open the dashboard and press **Restore** if that happens before the study or the grading.

## 2. Anthropic API (conversational AI) — recommended model: Claude Haiku 5.5

**Why Haiku 5.5:** the chat answers short questions about one recipe that is already in the prompt. That is a simple grounded Q&A job, and Haiku 5.5 is the lowest-cost current Claude model. The app asks for a structured answer (recipe fact / unverified suggestion / not sure) and runs at low effort to keep answers fast and cheap. You can switch to a larger model later with one setting (`ANTHROPIC_MODEL`) if answers aren't good enough.

**Price (Anthropic list price, prompts under 100K tokens):** $0.10 per million input tokens, $0.50 per million output tokens.

**Estimated cost per chat question:** about 3,000–5,000 input tokens (instructions + the whole recipe + earlier messages) and about 300–700 output tokens ≈ **$0.0005–$0.0009 per question**.

| Usage | Estimated cost |
|---|---|
| Team testing, ~300 questions | ≈ $0.25 |
| Study: 5 participants × ~10 questions | ≈ $0.05 |
| 1,000 questions | ≈ $0.50–$0.90 |

These are estimates from the prompt size, not measured bills. Check real usage in the Console after testing.

**Steps**

1. Go to https://console.anthropic.com and create an account (a team member's account; the team pays).
2. **Settings → Billing**: add a payment method and buy the smallest credit amount offered. That is far more than this project needs.
3. **Settings → Limits**: set a low **monthly spend limit** (e.g. $5) so a leaked or abused key can't cost more.
4. **API Keys → Create Key**, name it `allergysafe-vercel`. Copy it once → `ANTHROPIC_API_KEY`.
5. Optional settings: `ANTHROPIC_MODEL` (default `claude-haiku-5-5`), `CHAT_HOURLY_LIMIT` (default 40 questions per account per hour).

Security built into the app: the key is only read on the server (`src/lib/chat.ts`), never sent to the browser; chat requires login; each account is rate-limited; the prompt contains the recipe and allergy list but never names or emails. Until the key is added, the chat panel says it isn't set up — it never shows fake answers.

## 3. Vercel (public prototype link) — free

1. Push this folder to a **private** GitHub repository (Claude Code can do this when you say so).
2. Go to https://vercel.com → sign in with GitHub → **Add New → Project** → import the repository. Framework preset: **Next.js** (auto-detected). Root directory: the repository root.
3. **Environment Variables** (before the first deploy): add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`, `CHAT_HOURLY_LIMIT`) for Production and Preview.
4. **Deploy.** Copy the URL, put it into Supabase **Site URL** (step 1.5).
5. **Settings → Deployment Protection**: make sure Vercel Authentication is **off for Production**, otherwise visitors are asked to log in to Vercel. Then open the URL in a **private/incognito window** to confirm anyone can open it (rubric requirement).

Region note: Vercel runs the extraction server in the US by default. Some recipe sites behave differently by country (for example BBC Good Food sent our test from the Middle East to its regional home page). Re-run the URL check after deploying.

## 4. Local development

```bash
npm install
```

```bash
cp .env.example .env.local
```

Fill in the values in `.env.local`, then:

```bash
npm run dev
```

Open http://localhost:3000. Before Supabase is configured, the account pages show a "not connected" notice, and the development-only page `/dev/preview?url=<recipe-url>&a=dairy,eggs` shows the analysis and modified recipe for any URL without saving anything.
