"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { activeAllergens } from "@/lib/allergens/analyze";
import { allergenName } from "@/lib/i18n/format";
import { storageAvailable, useActive } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";
import { useAnalyzeUrl } from "./useAnalyzeUrl";

/** S2 — Recipe URL input. */
export function AnalyzeScreen() {
  const { t, locale } = useI18n();
  const a = t.analyze;
  const { profile } = useActive();
  const params = useSearchParams();
  const { analyze, pending } = useAnalyzeUrl();
  if (!profile) return null;
  const { ids, unknown } = activeAllergens(profile);

  return (
    <div className="container">
      <header className="page-head">
        <h1>{a.title}</h1>
      </header>
      {!storageAvailable() && <div className="notice notice-warn" role="status"><Icon name="alert" /> <span>{t.auth.storageBlocked}</span></div>}

      <form className="card" aria-busy={pending} onSubmit={(e) => { e.preventDefault(); analyze(String(new FormData(e.currentTarget).get("url") ?? "")); }}>
        <div className="field">
          <label htmlFor="url">{a.urlLabel}</label>
          <span id="url-hint" className="hint">{a.urlHint}</span>
          <input id="url" name="url" type="text" inputMode="url" dir="ltr" spellCheck={false} autoCapitalize="none" className="input" required
            defaultValue={params.get("url") ?? ""} autoComplete="url" placeholder="https://" aria-describedby="url-hint" />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={pending} aria-disabled={pending}>
          {pending ? <><span className="spinner" aria-hidden="true" /> {a.working}</> : <><Icon name="search" /> {a.submit}</>}
        </button>
        <p className="small muted" aria-live="polite">{pending ? a.working : a.supported}</p>
        <section className="link-help" aria-labelledby="links-h">
          <h2 id="links-h" className="small" style={{ fontSize: "0.95rem", margin: 0 }}>{a.linksTitle}</h2>
          <ul className="link-help-list small">
            <li><Icon name="check" size={16} className="link-yes" /> <span>{a.linksYes}</span></li>
            <li><Icon name="x" size={16} className="link-no" /> <span>{a.linksNo}</span></li>
          </ul>
        </section>
      </form>

      <div>
        <button type="button" className="linklike small" onClick={() => analyze("htp:/broken-recipe-link")} disabled={pending}>{a.tryBroken}</button>
      </div>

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
