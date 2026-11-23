"use client";
import Link from "next/link";
import { isAllergenId } from "@/lib/allergens/data";
import { allergenName, formatDateTime } from "@/lib/i18n/format";
import { deleteAnalysis, useActive } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";

/** S7 — Recipe history: only recipes this profile actually analyzed. Empty for a new profile. */
export function HistoryScreen() {
  const { t, locale } = useI18n();
  const h = t.history;
  const { data } = useActive();
  const items = data?.analyses ?? [];
  return (
    <div className="container">
      <header className="page-head">
        <h1>{h.title}</h1>
        <p className="sub">{h.intro}</p>
      </header>
      {items.length === 0 ? (
        <div className="card empty">
          <Icon name="history" size={40} />
          <p>{h.empty}</p>
          <Link href="/analyze" className="btn btn-primary">{h.analyzeAnother}</Link>
        </div>
      ) : (
        <ul className="list">
          {items.map((it) => (
            <li key={it.id} className="card">
              <div className="stack" style={{ gap: 4 }}>
                <h2 style={{ fontSize: "1.1rem" }}><bdi>{it.translations?.[locale]?.title ?? it.recipe.title}</bdi></h2>
                <span className="small muted"><bdi>{it.recipe.siteName}</bdi> · {formatDateTime(it.createdAt, locale)}</span>
              </div>
              <div className="row small">
                {it.summary.likely > 0 && <span className="tag tag-likely">✕ {h.likely(it.summary.likely)}</span>}
                {it.summary.check > 0 && <span className="tag tag-check">? {h.check(it.summary.check)}</span>}
                {!it.summary.likely && !it.summary.check && <span className="tag tag-ok">{t.analysis.summaryNone}</span>}
              </div>
              <p className="small muted">
                {h.profileThen}: {it.allergiesSnapshot.filter(isAllergenId).map((a) => allergenName(a, locale)).join(locale === "ar" ? "، " : ", ") || "—"}
                {it.otherSnapshot ? <> · <bdi>{it.otherSnapshot}</bdi></> : null}
              </p>
              <div className="row">
                <Link href={`/analysis/${it.id}`} className="btn btn-secondary btn-sm">{h.open}</Link>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => deleteAnalysis(it.id)}>
                  <Icon name="trash" size={16} /> {h.delete}<span className="sr-only">: {it.recipe.title}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && <Link href="/analyze" className="btn btn-primary">{h.analyzeAnother}</Link>}
    </div>
  );
}
