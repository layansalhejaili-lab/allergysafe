# MindLink — AI418 M3 Product Specification (Parts 1 and 2)

## 1. Goal and source of truth
Build **one working, responsive, high-fidelity MindLink website** for AI418 M3 Parts 1 and 2. The M2 Figma frames are **examples of the intended screen layout and user workflow**, not fixed recipe content or hardcoded data. Preserve their purposes, accessible controls and navigation while making the application functional.

MindLink helps people with food allergies review recipe ingredients for **potential** allergens and explore **unverified** substitutions. It is an educational prototype, **not** a system that can certify food or products as allergy-safe.

## 2. Product scope and screen map
> **Change, 22 Nov 2026 (team decision):** AllergySafe is a hi-fi prototype, so the account flow was simplified to **local device profiles**. W1 offers *Create Profile / Continue*; A1 collects a name and allergy checkboxes; A2 (Log In) was replaced by *Continue* (choose a profile saved on this device); A3 edits name and allergies. Profiles, history and saved preferences are stored in the browser's `localStorage`. There are no emails, passwords or server accounts, and this is documented as a prototype feature, not authentication. Text below that requires real authentication is superseded by this note.

A new account flow comes **before** the original M2 recipe flow. Keep the original M2 screen references in the report and identify new screens by clear names or prefixed IDs to prevent confusion.

### New screens before S2
- **W1 — Welcome (new in M3):** Welcome message and two prominent functional buttons: **Create Account** and **Log In**.
- **A1 — Create Account (extends original M2 S1):** Collect name, email, password, and food allergy selections using visible checkboxes (Gluten, Hazelnut, Dairy, Eggs, Other with free-text entry). Validate required fields, show readable feedback, and create the user account securely. Registration then navigates to S2.
- **A2 — Log In (new in M3):** Email and password; show recoverable errors for invalid credentials. On successful login, go to S2.
- **A3 — Account Settings (new in M3):** Reached using a small, labeled **profile icon at the upper-left of S2** in English LTR layout. Let the user view and update name, email and allergy selections, manage preferences, and log out. Updated allergies must affect subsequent analyses. In Arabic RTL, position controls appropriately for the mirrored interface.

### Existing M2 workflow screens
- **S2 — Recipe URL Input:** Working recipe URL input and **Analyze Recipe** action. Show a visible upper-left profile/account control. Provide links to history (S7) and preferences (S8). An invalid, unsupported or inaccessible URL leads to S5 with a way back.
- **S3 — English Allergen Analysis:** Display the actual retrieved recipe title and ingredients, flags for potential allergens based on the active user profile, a prominent icon **and** readable warning, proposed substitutions clearly labeled **UNVERIFIED**, a save/remove preference option, a **View Modified Recipe** action, and access to the conversational chat.
- **S4 — Modified Recipe:** Display the extracted recipe with proposed changes clearly distinguished from original ingredients, quantities and instructions. The recipe and substitutions must remain consistent with S3. Provide working **Dark Mode** and **A+ / A−** font-size controls. Explain when directions or nutritional information cannot be reliably updated.
- **S5 — Recipe Link Error:** Explain errors precisely (invalid URL, inaccessible site, not a recipe, unsupported data, network issue). Allow **Try Again** and **Back to Recipe Input**, preserving or editing the URL.
- **S6 — Arabic RTL Allergen Analysis:** Equivalent key analysis screen with natural Arabic content, `lang="ar"` and `dir="rtl"`, and correctly mirrored reading order. English–Arabic switching works in both directions. Format numbers/dates suitably without mangling URL text.
- **S7 — Recipe History:** Show recipes actually analyzed by the account, with title and stored summary; reopening a prior analysis should work. Do not prefill pretend user history, The initial history is empty for a new account.
- **S8 — Saved Replacement Preferences:** Show preferences actually saved for the account; review, update and remove them. Do not invent saved selections.

**Original M2 S1** was the allergy profile. In M3 it is incorporated into A1 (registration) and A3 (profile editing). Note this explicit change in the Part 1 report. Do not silently change M2 figure references.

## 3. Core user journey
1. Visitor opens W1 and chooses **Create Account** or **Log In**.
2. On account creation, the user fills in name, email, password and allergy checkboxes; on login, enters existing credentials.
3. Successful registration/login opens S2 (Recipe URL Input).
4. User can open A3 using S2's small profile icon and edit profile/allergies; they then return to S2.
5. User submits a recipe link. MindLink attempts to retrieve and extract the **actual recipe**.
6. On success S3 presents analysis tailored to current allergies; on failure S5 explains the issue and supports recovery.
7. User reviews proposed **unverified** substitutions, can save a preference, and opens S4 for the updated recipe.
8. User can use S6 Arabic, S7 history, S8 saved preferences and text-based conversational help.

## 4. Dynamic recipe-URL requirement
The Nutella cake, hazelnut selection and brand names pictured in M2 are **illustrative test cases**, not fixed defaults.

- Accept user-submitted URLs for publicly accessible recipe pages on **multiple sites**. Aim for broad compatibility, but **do not promise every URL works**.
- Fetch pages **server-side** where needed. First parse structured recipe metadata such as `schema.org/Recipe` JSON-LD; support other clearly identifiable formats when feasible. Respect site access restrictions and avoid bypassing paywalls, logins or anti-bot blocks.
- Extract **real** title, ingredient list, quantities, instructions and source URL whenever available. Do not invent missing data or treat unrelated articles as recipes.
- Make potential allergen detection depend on the user's selected allergies. It can use transparent rules for common ingredients, with uncertainty messaging for ambiguous compounds, brands and cross-contact.
- Generate a clearly distinguished **proposed** modified recipe. Maintain original source information and identify substitutions rather than silently rewriting content. If ingredient quantities or cooking instructions cannot reliably be adjusted, mark this explicitly.
- When URL parsing fails, show S5 and allow retrying or using another link; do not quietly substitute a Nutella cake demo.
- Do not rely on a fixed demonstration recipe or hardcoded analysis as the core workflow. Real submitted links must produce genuine extracted recipe data, or show a truthful failure state.
- Explain unsupported sites and potential server costs or API dependencies in the README and M3 report.

## 5. AI Layer 1 — Adaptive personalization (required)
- Adapt warnings and proposed replacements to **the current account's allergy profile**, not just a fixed hazelnut example.
- Saved replacement preferences must affect later relevant results where appropriate, with clear opt-in and an option to reject, delete or disable personalized suggestions.
- Provide at least two reproducible examples showing **different inputs → different outputs** (e.g., same recipe with hazelnut vs dairy profile).
- Simple documented rule-based adaptation is acceptable under the M3 brief. Do not call deterministic rules a trained model.
- When information is uncertain, display a warning such as: **"Suitability not verified. Check the full product label, cross-contact warnings and manufacturer information."** The user can reject a recommendation or change the allergy profile.

## 6. AI Layer 2 — Conversational AI (required; text chat)
- A working, accessible **text-based chat** allows users to ask questions about the **currently loaded actual recipe**, flagged ingredients and why substitutions are marked unverified.
- Answer using the extracted recipe data and available analysis; distinguish source facts from generated suggestions. Do not invent ingredients or assert an allergy-safe product.
- Provide a clear uncertainty/failure response; let the user rephrase, edit, retry or close the conversation.
- Implement conversational chat using a working model/API with server-side credential handling. Do not substitute hardcoded replies or falsely portray canned responses as a working model. If an external model is unavailable, disclose the blocker rather than claiming completion. The course allows disclosed Wizard of Oz, but this team is choosing a functional website implementation.
- **Voice is optional and is not required in this specification.** Do not add voice listening unless the team explicitly requests it. If a model/API is used, API keys belong on the server and must never appear in client source or a shared repository.

## 7. Account security and persistence
> Superseded for M3 by the local-profile decision in §2 (22 Nov 2026). API keys must still stay server-side.
- Prefer a trusted authentication service or server-side accounts with properly hashed passwords and protected sessions. **Never save plaintext passwords in localStorage, logs or client-side source code.**
- Implement actual account creation, login, logout, and protected user-specific data. Do not use simulated login or store real credentials insecurely.
- Persist user profile, allergy settings, history and saved preferences according to the chosen method; clearly disclose if data is limited to a session or device.
- Do not put user account data, participant names or API secrets into AI prompts, public logs or demonstrations.

## 8. Visual direction, responsive design, and source references
- The M2 Figma screenshots are **workflow and information references, NOT pixel-perfect templates**. Redesign creatively with a coherent modern product identity; improve visual hierarchy, spacing, layouts, typography, cards, navigation and icons without removing required functions or warnings.
- **Before coding**, propose **two distinct visual directions** (palette, typography, desktop/mobile layout and navigation patterns), recommend one, and obtain team approval. Do not choose final styling without approval.
- Use responsive, mobile-first layouts on **phones, tablets, laptops and desktops**. Test at **375 px, 768 px and 1440 px** viewport widths, including registration, recipe analysis, chat, Arabic RTL and error recovery; avoid horizontal overflow and tiny touch targets.
- Read the files in `references/` (M2 report, official M2 feedback, M3 assignment) and the original M2 screen images in `screenshots/` before planning. They are provided by the team; if any are missing, list the missing files instead of pretending they were reviewed.
- Suggested reference image filenames: `S1_Allergy_Profile.png`, `S2_Recipe_URL.png`, `S3_Allergen_Analysis.png`, `S4_Modified_Recipe.png`, `S5_Error_Recovery.png`, `S6_Arabic_Analysis.png`, `S7_Recipe_History.png`, `S8_Saved_Preferences.png`. The team will add screenshots; do not claim they exist before inspecting the folder.
- The new W1 Welcome, A1 Create Account, A2 Log In and A3 Account Settings screens **have no M2 screenshots**. Design them creatively in the chosen style. Make the profile icon visible and accessible on S2.
- All extracted recipe content must be dynamic. Nutella Cake, hazelnut and specific brand names in old screenshots are **examples only**.

## 9. M3 grading rubric — implementation acceptance criteria
### Part 1 — Hi-fi prototype (25 points)
- Hi-fi interface with real colors, labels and usable controls, not grey wireframes.
- **Main task works end-to-end**, including an **error screen with a working recovery path**.
- At least one **correct Arabic RTL screen**; language toggle and navigation work.
- A working prototype URL opens to anyone with the link (verify in a private browser window).
- A **2–3 minute screen recording** shows the main task and both AI layers; provide a clear recording checklist for the team.

### Part 2 — Two working AI layers (15 points)
- **Adaptive** and **Conversational (text)** layers both work in the actual website and are each exercised by at least one of the three participant tasks.
- Each layer must visibly handle a **wrong or uncertain** result and give the user a functional way to **correct, reject, edit, retry or undo** it.
- Verify both layers with real interactions; record evidence, including a reproducible uncertain/incorrect case and recovery. **Voice is optional and not required.**

## 8. High-fidelity design and accessibility (Part 1)
- Replace grayscale screens with a coherent food-oriented style. Suggested palette: forest green `#246B51`, cream `#F8F4EA`, sage `#D5E7D8`, amber `#B45309`; verify actual text contrast before use.
- Maintain meaningful labels, icons, heading hierarchy, clear selections, loading/error/success feedback and mobile responsiveness.
- Make all interactive controls keyboard-usable with visible focus. Associate labels with fields; use warning text plus symbols (not color alone). Aim for >=4.5:1 contrast for standard text.
- S6 must read naturally in Arabic RTL. Maintain readable layout under Dark Mode and A+ / A− font enlargement.
- The new login/account screens must be simple enough not to distract from recipe tasks.

## 10. Required test scenarios and acceptance criteria
- Create an account with at least one allergy, reach S2, edit that allergy through the profile icon, and see changes affect subsequent analysis.
- Log out and log in with real authentication; incorrect credentials show a readable, recoverable error.
- Analyze **at least two real recipes from different supported public sites** and verify the extracted details match those sources; test one unsupported URL and one malformed URL.
- Analyze the same recipe with different allergies; the adaptive warning changes.
- Save/remove a replacement preference and confirm S8 updates; analyze a recipe and confirm S7 updates.
- Open S4, change text size and Dark Mode; switch S3/S6 languages; complete an important path by keyboard only.
- Test a conversational question on the current recipe plus an unknown/unanswerable question, with recovery.
- Show a clear analysis failure rather than invented results when extraction does not work.
- Provide a working, shareable prototype link and a 2–3 minute video demonstrating the main workflow and **both** AI layers.

## 11. M3 reporting and handoff
- **Part 0:** Record three actual changes based on the official M2 feedback, with their locations. Feedback included small callouts, thin accessibility retest evidence, and usability tasks that gave away control names and lacked M1 criteria.
- **Part 1:** Screenshot every implemented screen and record what the user does and what changed from M2 (including the new welcome/auth/profile flow).
- **Part 2:** Document both layers' type, inputs→outputs, implementation method, wrong/unsure behavior, user correction, and which participant task tests them. For the template's Voice question say **No; text chat is used** if voice is not implemented.
- **Appendix A:** Include actual `SPEC.md`, `CLAUDE.md` if used, the five most important **verbatim** Claude Code prompts, and an accurate log of what the agent built vs. manual changes.
- **Parts 3–5** happen after the working prototype is prepared: five eligible real participants each complete three tasks, results/SUS are recorded, and three observed issues are fixed with before/after screenshots. Do not fabricate study data.

## 12. Definition of done (Parts 1–2)
A non-developer can securely register and log in, access the Recipe URL screen, analyze supported real recipe URLs, see allergy-dependent warnings and unverified suggestions, inspect the modified recipe, use text chat with honest uncertainty, correct/edit profile data, use saved preferences/history, switch to Arabic RTL, and recover from an unsupported URL. The whole website is navigable, visually hi-fi, and has been tested with documented limitations.
