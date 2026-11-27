"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";
import { useAnalyzeUrl } from "./useAnalyzeUrl";

/** S5 — Recipe link error: the specific cause, the editable URL, Try again and Back to recipe input. */
export function ErrorScreen() {
  const { t } = useI18n();
  const e = t.error;
  const params = useSearchParams();
  const reason = params.get("reason") ?? "network";
  const url = params.get("url") ?? "";
  const detail = params.get("detail");
  const { analyze, pending } = useAnalyzeUrl();
  const [title, body] = e.reasons[reason] ?? e.reasons.network;
  const redirectHost = detail?.startsWith("redirect_home:") ? detail.slice("redirect_home:".length) : null;
  // F3: social media links get a platform-specific title, explanation and next steps.
  const platform = reason === "social_media" && detail ? e.social.platforms[detail] : undefined;

  return (
    <div className="container">
      <Link href={`/analyze?url=${encodeURIComponent(url)}`} className="back-link"><Icon name="arrowLeft" className="flip" /> {t.nav.back}</Link>
      <section className="card" aria-labelledby="err-h">
        <div className="notice notice-danger" role="alert">
          <Icon name="alert" size={24} label="⚠" />
          <div className="stack" style={{ gap: 6 }}>
            <h1 id="err-h" style={{ fontSize: "1.3rem" }}>{e.title}</h1>
            <strong>{platform ? e.social.title(platform) : title}</strong>
            <span>{platform ? e.social.body(platform) : body}</span>
            {redirectHost && <span>{e.redirectHome(redirectHost)}</span>}
          </div>
        </div>
        {reason === "social_media" && (
          <section className="stack" style={{ gap: 6 }} aria-labelledby="err-steps-h">
            <h2 id="err-steps-h" style={{ fontSize: "1rem" }}>{e.social.stepsTitle}</h2>
            <ol className="small err-steps">
              {e.social.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </section>
        )}
        <p className="small muted">{e.noFake}</p>
        <form key={url} className="stack" onSubmit={(ev) => { ev.preventDefault(); analyze(String(new FormData(ev.currentTarget).get("url") ?? "")); }}>
          <div className="field">
            <label htmlFor="url">{e.urlLabel}</label>
            <input id="url" name="url" type="text" inputMode="url" dir="ltr" spellCheck={false} className="input" defaultValue={url} required autoComplete="url" />
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? <><span className="spinner" aria-hidden="true" /> {t.analyze.working}</> : <><Icon name="refresh" /> {e.tryAgain}</>}
            </button>
            <Link href="/analyze" className="btn btn-secondary">{e.back}</Link>
          </div>
        </form>
        {detail && !redirectHost && reason !== "social_media" && (
          <details className="disclosure small">
            <summary>{e.technical}</summary>
            <code dir="ltr" style={{ display: "block", marginTop: 4 }}>{reason}: {detail}</code>
          </details>
        )}
      </section>
    </div>
  );
}
