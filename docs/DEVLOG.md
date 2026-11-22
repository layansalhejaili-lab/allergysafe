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

## Appendix A: the five most important prompts

Pick the five most important prompts from the transcript and paste them **verbatim** (not shortened like above). Candidates so far: Prompt 1 (plan), Prompt 2 (build).
