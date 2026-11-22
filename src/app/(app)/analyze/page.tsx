import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SubmitButton } from "@/components/SubmitButton";
import { activeAllergens } from "@/lib/allergens/analyze";
import { analyzeRecipe } from "@/lib/actions/recipe";
import { requireProfile } from "@/lib/data";
import { allergenName } from "@/lib/i18n/format";
import { getDict } from "@/lib/i18n/server";

/** Recipe extraction can take up to ~15 s (12 s fetch timeout + parsing). */
export const maxDuration = 30;

export const metadata: Metadata = { title: "Analyze a recipe" };

/** S2 — Recipe URL input. */
export default async function AnalyzePage({ searchParams }: { searchParams: Promise<{ url?: string; welcome?: string }> }) {
  const profile = await requireProfile();
  const { t, locale } = await getDict();
  const { url } = await searchParams;
  const a = t.analyze;
  const { ids, unknown } = activeAllergens(profile);
  return (
    <div className="container">
      <header className="page-head">
        <h1>{a.title}</h1>
      </header>

      <form action={analyzeRecipe} className="card">
        <div className="field">
          <label htmlFor="url">{a.urlLabel}</label>
          <span id="url-hint" className="hint">{a.urlHint}</span>
          <input id="url" name="url" type="text" inputMode="url" spellCheck={false} autoCapitalize="none" dir="ltr" className="input" required defaultValue={url}
            autoComplete="url" placeholder="https://" aria-describedby="url-hint" />
        </div>
        <SubmitButton className="btn btn-primary btn-block" pendingText={a.working}>
          <Icon name="search" /> {a.submit}
        </SubmitButton>
        <p className="small muted">{a.supported}</p>
      </form>

      <form action={analyzeRecipe}>
        <input type="hidden" name="url" value="htp:/broken-recipe-link" />
        <button type="submit" className="linklike small">{a.tryBroken}</button>
      </form>

      <section className="card soft" aria-labelledby="profile-h">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 id="profile-h" style={{ fontSize: "1rem" }}>{a.checkingFor}</h2>
          <Link href="/account" className="btn btn-quiet btn-sm"><Icon name="edit" size={16} /> {a.edit}</Link>
        </div>
        <div className="row">
          {ids.length ? ids.map((id) => <span key={id} className="chip">{allergenName(id, locale)}</span>) : <span>{a.noAllergies}</span>}
          {unknown.map((u) => <span key={u} className="chip" style={{ background: "var(--amber-bg)", color: "var(--amber-ink)" }}><bdi>{u}</bdi> ?</span>)}
        </div>
        <details className="disclosure">
          <summary>{a.why}</summary>
          <p className="small" style={{ marginTop: 6 }}>{a.whyBody(profile.personalize)}</p>
        </details>
      </section>

      <div className="grid-2">
        <Link href="/history" className="card" style={{ textDecoration: "none", color: "inherit" }}>
          <span className="row" style={{ color: "var(--green)" }}><Icon name="history" /> <strong>{a.historyCard}</strong></span>
          <span className="small muted">{a.historyBody}</span>
        </Link>
        <Link href="/saved" className="card" style={{ textDecoration: "none", color: "inherit" }}>
          <span className="row" style={{ color: "var(--green)" }}><Icon name="bookmark" /> <strong>{a.savedCard}</strong></span>
          <span className="small muted">{a.savedBody}</span>
        </Link>
      </div>
      <p className="footer-note">{t.app.disclaimer}</p>
    </div>
  );
}
