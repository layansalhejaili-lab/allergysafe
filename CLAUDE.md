# Claude Code Project Instructions — MindLink M3

Read **SPEC.md** in full before writing or changing code. The M2 Figma screens describe **workflow, screen purposes and content hierarchy — not pixel-perfect styling**, not hardcoded Nutella Cake/hazelnut output. Implement **one website** for M3 Parts 1–2; the final M3 PDF report is separate.

## Non-negotiable engineering rules
1. **Plan before building.** Inspect existing files and write a brief architecture and implementation plan before edits. Build one tested vertical slice at a time rather than generating an unreviewed website in one pass.
2. **Preserve the UX, not sample data.** The new W1 Welcome, A1 Create Account, A2 Login and A3 Profile Settings come before/alongside the existing M2 S2–S8 recipe workflow. The original S1 allergy profile is integrated into A1/A3; document this screen-map change instead of silently renumbering old figures.
3. **Dynamic recipes must be real.** Analyze actual recipe content from supported URLs; do not assume every website can be parsed. Prefer structured Recipe metadata where available and implement truthful unsupported/invalid-URL recovery. Never substitute the sample Nutella recipe for a failed submitted URL.
4. **Keep the two required AI layers separate and testable.** Adaptive: UI changes based on current allergies and saved preferences. Conversational: working text chat about the current recipe with correction and uncertainty handling. **Voice is optional—do not add it unless asked.** Describe accurately whether logic uses rules, a model/API or disclosed Wizard of Oz.
5. **Do not make unsafe food claims.** Flag *potential* allergens; label substitutions **UNVERIFIED** and ask users to check full labels, cross-contact and manufacturer information. Never guarantee safety, nutritional equivalence or medically valid substitutions. Do not invent ingredients or instructions.
6. **Use secure account practices.** Do not store plaintext passwords or secrets in browser storage, commits, screenshots or source. *Team decision, 22 Nov 2026:* for the M3 hi-fi prototype, authentication was replaced by **local device profiles** (name + allergies in `localStorage`, no email/password). Always describe this as a prototype feature, never as real or secure authentication, and keep API keys server-side only.
7. **Accessibility is required.** Semantic HTML, visible keyboard focus, keyboard-usable controls, meaningful field labels, adequate contrast, text-and-icon warnings, readable resized text, functioning Dark Mode and mobile-responsive layout.
8. **Arabic is a real interface.** S6 must use natural Arabic, `lang="ar"`, `dir="rtl"`, and mirrored navigation where appropriate. Preserve correct display of URLs, quantities and numbers.
9. **Every required button must work. Do not silently simulate important flows.** Keep clear loading, success, error and retry states. Do not claim a feature was tested unless a reproducible check passed.
10. **Preserve academic evidence.** Track which screens/features changed from M2, why, what Claude Code generated, what the team modified manually, and the actual five most important prompts for Appendix A. Do not fabricate participants, interviews, results or feedback.

## Creative design and rubric gate
- Before writing code, **read `SPEC.md`, `references/` and `screenshots/`**. Report missing references. The team will supply M2 screenshots and PDFs; do not claim you inspected missing files.
- Do **not** recreate the wireframes pixel-for-pixel. Propose two attractive, clearly different visual styles with desktop and phone layouts; recommend one and wait for team approval before implementation.
- Make MindLink **mobile-first and responsive** at 375 px, 768 px and 1440 px, including Arabic RTL and conversational chat. Verify functionality across phone and laptop layouts.
- Treat the **Part 1 (25-point)** and **Part 2 (15-point)** rubric in `SPEC.md` as acceptance tests, not just design inspiration. Document exactly what passed and failed.
- M2 screenshots illustrate behavior; the Nutella recipe and allergy shown there are examples, not fixed app data. New account screens W1/A1/A2/A3 may be designed creatively.
- Include an error-and-recovery path, a correct Arabic RTL key screen, a shareable prototype URL and a plan for the team's 2–3 minute video. Ensure both AI layers demonstrate wrong/uncertain behavior and user correction.

## Recommended build order
1. Read the spec, examine M2 screens, propose the folder structure and test plan; **do not write code yet**.
2. Implement W1/A1/A2/A3 accounts and the S2 URL screen, using secure real authentication.
3. Implement dynamic server-side URL extraction + S5 error recovery; verify at least two different public recipe pages.
4. Implement S3 analysis and the **Adaptive AI** layer with two distinct allergy profiles; then S4 modified recipe and its display controls.
5. Implement S6 Arabic RTL, S7 actual history, S8 actual saved preferences.
6. Implement **Conversational AI text chat** grounded in the current recipe; handle unknown questions and corrections. Do not require voice.
7. Run end-to-end tests on desktop/mobile, keyboard navigation, login/logout, invalid URLs, different recipes, both AI layers, history, preferences, and accessibility settings.
8. Produce a README with setup, demo, data limits, test results and known limitations; produce a concise development log and list screenshots/video steps for the M3 report.

## Required honesty checks
- Profiles: local, device-only prototype profiles (team decision 22 Nov 2026); always disclosed as not real authentication.
- Recipe extraction: parsed from the submitted URL or reported as extraction failure; never fabricated.
- Personalized response: varies with the actual user profile; not a canned hazelnut response.
- Conversational response: grounded in the actual recipe and candid when uncertain.
- Replacement suitability: always unverified unless independently supported; never claim a brand is safe.
- Testing: report observed results and failures, not just assertions of success.
