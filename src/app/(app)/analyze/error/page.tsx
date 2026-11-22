import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SubmitButton } from "@/components/SubmitButton";
import { analyzeRecipe } from "@/lib/actions/recipe";
import { getDict } from "@/lib/i18n/server";

/** Recipe extraction can take up to ~15 s (12 s fetch timeout + parsing). */
export const maxDuration = 30;

export const metadata: Metadata = { title: "Recipe link error" };

/** S5 — Recipe link error with the specific cause, Try again and Back to recipe input. */
export default async function ErrorPage({ searchParams }: { searchParams: Promise<{ reason?: string; url?: string; detail?: string }> }) {
  const { t } = await getDict();
  const { reason = "network", url = "", detail } = await searchParams;
  const e = t.error;
  const [title, body] = e.reasons[reason] ?? e.reasons.network;
  const redirectHost = detail?.startsWith("redirect_home:") ? detail.slice("redirect_home:".length) : null;
  return (
    <div className="container">
      <Link href={`/analyze?url=${encodeURIComponent(url)}`} className="back-link"><Icon name="arrowLeft" className="flip" /> {t.nav.back}</Link>
      <section className="card" aria-labelledby="err-h">
        <div className="notice notice-danger" role="alert">
          <Icon name="alert" size={24} label="⚠" />
          <div className="stack" style={{ gap: 6 }}>
            <h1 id="err-h" style={{ fontSize: "1.3rem" }}>{e.title}</h1>
            <strong>{title}</strong>
            <span>{body}</span>
            {redirectHost && <span>{e.redirectHome(redirectHost)}</span>}
          </div>
        </div>
        <p className="small muted">{e.noFake}</p>
        <form action={analyzeRecipe} className="stack">
          <div className="field">
            <label htmlFor="url">{e.urlLabel}</label>
            <input id="url" name="url" type="text" inputMode="url" dir="ltr" className="input" defaultValue={url} required autoComplete="url" />
          </div>
          <div className="row">
            <SubmitButton className="btn btn-primary" pendingText={t.analyze.working}><Icon name="refresh" /> {e.tryAgain}</SubmitButton>
            <Link href="/analyze" className="btn btn-secondary">{e.back}</Link>
          </div>
        </form>
        {detail && !redirectHost && (
          <details className="disclosure small">
            <summary>{e.technical}</summary>
            <code dir="ltr" style={{ display: "block", marginTop: 4 }}>{reason}: {detail}</code>
          </details>
        )}
      </section>
    </div>
  );
}
