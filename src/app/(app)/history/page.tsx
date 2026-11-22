import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { deleteAnalysis } from "@/lib/actions/recipe";
import { isAllergenId } from "@/lib/allergens/data";
import { listAnalyses, requireProfile } from "@/lib/data";
import { allergenName, formatDateTime } from "@/lib/i18n/format";
import { getDict } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Recipe history" };

/** S7 — Recipe history: only recipes this account actually analyzed. Empty for new accounts. */
export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireProfile("/history");
  const [{ t, locale }, items, { deleted }] = await Promise.all([getDict(), listAnalyses(), searchParams]);
  const h = t.history;
  return (
    <div className="container">
      <header className="page-head">
        <h1>{h.title}</h1>
        <p className="sub">{h.intro}</p>
      </header>
      {deleted && <div className="notice notice-ok" role="status"><Icon name="check" /> {h.deleted}</div>}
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
                <h2 style={{ fontSize: "1.1rem" }}><bdi>{it.recipe.title}</bdi></h2>
                <span className="small muted"><bdi>{it.recipe.siteName}</bdi> · {formatDateTime(it.createdAt, locale)}</span>
              </div>
              <div className="row small">
                {(it.summary.likely ?? 0) > 0 && <span className="tag tag-likely">✕ {h.likely(it.summary.likely!)}</span>}
                {(it.summary.check ?? 0) > 0 && <span className="tag tag-check">? {h.check(it.summary.check!)}</span>}
                {!it.summary.likely && !it.summary.check && <span className="tag tag-ok">{t.analysis.summaryNone}</span>}
              </div>
              <p className="small muted">
                {h.profileThen}: {it.allergiesSnapshot.filter(isAllergenId).map((a) => allergenName(a, locale)).join(locale === "ar" ? "، " : ", ") || "—"}
                {it.otherSnapshot ? <> · <bdi>{it.otherSnapshot}</bdi></> : null}
              </p>
              <div className="row">
                <Link href={`/analysis/${it.id}`} className="btn btn-secondary btn-sm">{h.open}</Link>
                <form action={deleteAnalysis}>
                  <input type="hidden" name="analysisId" value={it.id} />
                  <button type="submit" className="btn btn-quiet btn-sm"><Icon name="trash" size={16} /> {h.delete}</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && <Link href="/analyze" className="btn btn-primary">{h.analyzeAnother}</Link>}
    </div>
  );
}
