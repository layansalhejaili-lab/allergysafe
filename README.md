# AllergySafe

AllergySafe (by team MindLink, AI418 M3) is a working, responsive website. It reads a real recipe from a link and flags ingredients that may contain your allergens. It also proposes **unverified** swaps, builds a modified recipe and answers questions about that recipe in a text chat.

It is an educational prototype. It cannot confirm that any food or product is safe.

- Approved design: Direction A “Fresh Pantry” ([docs/m3-proposal.html](docs/m3-proposal.html))
- Setup of accounts, AI key and hosting: [docs/SETUP.md](docs/SETUP.md)
- What was tested and what failed: [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md)
- Development log for Appendix A: [docs/DEVLOG.md](docs/DEVLOG.md)

## Screens

| ID | Screen | Route | Change from M2 |
|---|---|---|---|
| W1 | Welcome | `/` | New in M3 |
| A1 | Create account + allergy checkboxes | `/signup` | Extends M2 **S1** (allergy profile moved into registration) |
| A2 | Log in | `/login` | New |
| A3 | Account settings (profile, allergies, personalisation, display, log out) | `/account` | New; also where M2 S1 is edited |
| S2 | Recipe URL input (profile button upper-left; mirrored in Arabic) | `/analyze` | Kept; profile summary and “why am I seeing this” added |
| S3 / S6 | Allergen analysis, English / Arabic RTL (same screen, language switch) | `/analysis/[id]` | Real data; M2 called the Arabic screen “S3 Arabic” |
| S4 | Modified recipe, Dark Mode, A+ / A− | `/analysis/[id]/recipe` | Changes shown as original crossed out → proposed |
| S5 | Recipe link error with specific cause and recovery | `/analyze/error` | Kept; 11 distinct causes |
| S7 | Recipe history (real, empty for new accounts) | `/history` | M2 figure 7 was labelled “S6” |
| S8 | Saved swaps + rejected swaps | `/saved` | M2 figure 9 was labelled “S7” |
| C1 | Recipe chat (desktop side panel, phone full-screen sheet) | on S3 | New conversational layer |

## The two AI layers

**1. Adaptive (rule-based, not a trained model).** Code: `src/lib/allergens/`.
- Input: the account's allergies (4 checkboxes + free-text “Other”), saved swaps, rejected swaps, the personalisation switch and the extracted ingredient lines.
- Output that changes the interface: which lines are flagged and how strongly (✕ likely / ? check label), warning text, which swaps appear and in what order (★ saved first), and swaps hidden when they contain another of your allergies.
- Unsure: “check label” items (chocolate, stock cubes, soy sauce…), lines the recipe calls “dairy-free”, and “Other” allergies the rules don't know, for which the app says it can't check them.
- User correction: Reject a swap (hidden until restored in S8), “Use this”, save or remove a preference, “I checked this label”, “Report a missed allergen”, edit allergies, turn personalisation off.

**2. Conversational (Claude API, text).** Code: `src/lib/chat.ts`, `src/app/api/chat/route.ts`, `src/components/ChatPanel.tsx`.
- Input: the question, the extracted recipe, the rule findings and the allergy list. Names and emails are never sent.
- Output: 1–4 labelled parts: **From the recipe**, **Suggestion · unverified**, **Not sure**.
- User correction: “That's wrong” (sends a correction the model must re-check against the recipe), Edit question, Retry, Clear conversation, Close.
- The default model is `claude-haiku-5-5` (cost estimate in SETUP.md). Without an API key the chat says it is off. It never shows canned replies.

## Running it

Node.js 20 or later is required. On the team laptop where Claude Code installed it, Node is in `~/.local/node/bin`; add it to your PATH first:

```bash
export PATH="$HOME/.local/node/bin:$PATH"
```

```bash
npm install
```

```bash
npm run dev
```

Other commands: `npm test` (unit tests), `npm run check:urls` (live extraction against real sites), `npm run build`.

## How recipe extraction works

`src/lib/recipe/`:
1. Validate the URL (http/https only, no private addresses, no credentials or odd ports).
2. Respect `robots.txt`.
3. Fetch on the server with a 12-second timeout, a 5 MB size limit and re-checked redirects.
4. Parse schema.org `Recipe` JSON-LD (including `@graph` and `HowToSection`), falling back to Microdata.

Pages without recipe data, blocked pages (403/429, bot challenges), missing pages, timeouts and redirects to a home page each lead to a specific S5 message. AllergySafe never substitutes a sample recipe and never bypasses blocks.

**Data limits and costs**
- Sites that block automated readers (in our test: Serious Eats, Allrecipes, Simply Recipes returned 403) cannot be analysed.
- Recipes without structured data cannot be analysed.
- The allergen word lists are English. Arabic-language recipe sites will mostly show “no matches”, so the UI always says that no match ≠ safe.
- Quantities are never converted; nutrition is never recalculated (stated on S4).
- Costs: Supabase and Vercel free plans; Claude API pay-as-you-go (about $0.0005–$0.0009 per chat question with Haiku 5.5).

## Security

- Passwords are handled by Supabase Auth and never stored by this app or in the browser.
- Sessions use HttpOnly cookies.
- Row-Level Security limits every table to its owner (`supabase/schema.sql`).
- The Anthropic key is only read on the server.
- `.env*` files are ignored by Git.
- `references/` (contains student IDs) is ignored by Git.

Known dependency advisory: Next.js 15.5 bundles a PostCSS version with published advisories that only affect processing untrusted CSS at build time, which this app does not do. Upgrading to Next 16 would clear it.

## Known limitations

See [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md#not-yet-verified). In short:
- Account flows and the live chat have not been run end-to-end yet, because they need the team's Supabase project and Anthropic key.
- Chat conversations are not saved; they reset when you leave the page.
- Changing the account email needs confirmation from the new address.
