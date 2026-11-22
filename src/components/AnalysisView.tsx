import Link from "next/link";
import type { AnalysisResult, IngredientResult, PreferenceInput } from "@/lib/allergens/analyze";
import { ALLERGEN_BY_ID, type AllergenId } from "@/lib/allergens/data";
import { SWAPS_BY_TRIGGER } from "@/lib/allergens/swaps";
import { acceptSwap, addManualFlag, removeManualFlag, toggleChecked } from "@/lib/actions/recipe";
import { rejectSwap, removePreference, savePreference } from "@/lib/actions/prefs";
import type { Dict, Locale } from "@/lib/i18n/dict";
import { allergenName, formatDate, listFormat } from "@/lib/i18n/format";
import type { Recipe } from "@/lib/recipe/types";
import { Icon } from "./Icon";

type Props = {
  t: Dict;
  locale: Locale;
  analysisId: string;
  recipe: Recipe;
  result: AnalysisResult;
  prefs: (PreferenceInput & { id?: string })[];
  profileChanged: boolean;
  readOnly?: boolean;
  chat?: React.ReactNode;
  modifiedHref: string;
};

function triggerFor(ing: IngredientResult, swapId: string): string {
  return ing.triggerKeys.find((k) => (SWAPS_BY_TRIGGER[k] ?? []).includes(swapId)) ?? ing.triggerKeys[0] ?? "";
}

/** S3 (English) and S6 (Arabic RTL) allergen analysis. Same component; language comes from the locale. */
export function AnalysisView({ t, locale, analysisId, recipe, result, prefs, profileChanged, readOnly, chat, modifiedHref }: Props) {
  const a = t.analysis;
  const names = (ids: AllergenId[]) => listFormat(ids.map((id) => allergenName(id, locale)), locale);
  const flagged = result.ingredients.filter((i) => i.status === "likely");
  const hidden = (k: string, v: string | number) => <input type="hidden" name={k} value={String(v)} />;
  const off = readOnly ? { disabled: true } : {};

  return (
    <div className="analysis-grid">
      <div className="stack" style={{ gap: 20, minWidth: 0 }}>
        <Link href="/analyze" className="back-link"><Icon name="arrowLeft" className="flip" /> {t.nav.back}</Link>

        <header className="recipe-head">
          <h1><bdi>{recipe.title}</bdi></h1>
          <div className="recipe-meta">
            <span>
              {a.source}:{" "}
              <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">
                <bdi>{recipe.siteName}</bdi> <Icon name="external" size={14} />
                <span className="sr-only"> ({a.openOriginal})</span>
              </a>
            </span>
            <span>{a.extracted}: {formatDate(recipe.extractedAt, locale)}</span>
            {recipe.yield && <span>{a.serves}: <bdi>{recipe.yield}</bdi></span>}
          </div>
        </header>

        <section className="card soft" aria-label={a.checkingFor}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div className="row">
              <span className="muted">{a.checkingFor}:</span>
              {result.activeAllergens.length ? (
                result.activeAllergens.map((id) => <span key={id} className="chip">{allergenName(id, locale)}</span>)
              ) : (
                <span>{a.noAllergies}</span>
              )}
              {result.unknownOther.map((o) => <span key={o} className="chip" style={{ background: "var(--amber-bg)", color: "var(--amber-ink)" }}><bdi>{o}</bdi> ?</span>)}
            </div>
            <Link href={`/account?next=/analysis/${analysisId}`} className="btn btn-quiet btn-sm">
              <Icon name="edit" size={16} /> {a.editAllergies}
            </Link>
          </div>
          {profileChanged && <p className="small muted">{a.profileChanged}</p>}
        </section>

        {/* Warning sits above substitutions (M2 rationale: Golden Rule 5 over Rule 8). */}
        <section aria-labelledby="summary-h" className="stack" style={{ gap: 10 }}>
          <h2 id="summary-h" className="sr-only">{a.checkingFor}</h2>
          {result.counts.likely > 0 || result.counts.check > 0 ? (
            <div className={`notice ${result.counts.likely ? "notice-danger" : "notice-warn"}`}>
              <Icon name="alert" size={22} label="⚠" />
              <div className="stack" style={{ gap: 4 }}>
                {result.counts.likely > 0 && <strong>{a.summaryLikely(result.counts.likely)}</strong>}
                {result.counts.check > 0 && <span>{a.summaryCheck(result.counts.check)}</span>}
                <span className="small">{t.app.unverifiedWarning}</span>
              </div>
            </div>
          ) : (
            <div className="notice notice-info">
              <Icon name="info" size={22} />
              <div className="stack" style={{ gap: 4 }}>
                <strong>{result.activeAllergens.length ? a.summaryNone : a.noAllergies}</strong>
                <span className="small">{a.summaryNoneNote}</span>
              </div>
            </div>
          )}
          {result.unknownOther.length > 0 && (
            <div className="notice notice-warn">
              <Icon name="help" size={22} label="?" />
              <span>{a.unknownOther(listFormat(result.unknownOther, locale))}</span>
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="ing-h">
          <div className="stack" style={{ gap: 4 }}>
            <h2 id="ing-h">{a.ingredients}</h2>
            <p className="small muted">{a.ingredientsIntro}</p>
          </div>
          <ul className="ing-list">
            {result.ingredients.map((ing) => (
              <li key={ing.index}>
                <div className="ing-line">
                  <span className="txt"><bdi>{ing.text}</bdi></span>
                  <span className="ing-flags">
                    {ing.flags.map((f) => {
                      const cls = f.level === "check" ? (ing.status === "checked" ? "tag-ok" : "tag-check") : "tag-likely";
                      const sym = f.level === "check" ? (ing.status === "checked" ? "✓" : "?") : "✕";
                      return (
                        <span key={f.allergen} className={`tag ${cls}`}>
                          <span aria-hidden="true">{sym}</span>
                          <span className="sr-only">
                            {f.level === "check" ? (ing.status === "checked" ? a.checked : a.check) : f.level === "manual" ? a.manual : a.likely}:{" "}
                          </span>
                          {allergenName(f.allergen, locale)}
                        </span>
                      );
                    })}
                  </span>
                </div>
                {ing.flags.length > 0 && (
                  <div className="ing-why">
                    {ing.flags.map((f, i) => (
                      <span key={f.allergen}>
                        {i > 0 && " · "}
                        {f.level === "manual" ? a.manual : a.matched(f.term)}
                        {f.why ? ` — ${f.why[locale]}` : ""}
                      </span>
                    ))}
                  </div>
                )}
                {(ing.status === "check" || ing.status === "checked" || ing.flags.some((f) => f.level === "manual")) && (
                  <div className="row">
                    {(ing.status === "check" || ing.status === "checked") && (
                      <form action={toggleChecked}>
                        {hidden("analysisId", analysisId)}
                        {hidden("index", ing.index)}
                        <button type="submit" className="btn btn-quiet btn-sm" {...off}>
                          {ing.status === "checked" ? <>{a.checked} · {a.undoChecked}</> : <><Icon name="check" size={16} /> {a.markChecked}</>}
                        </button>
                      </form>
                    )}
                    {ing.flags.filter((f) => f.level === "manual").map((f) => (
                      <form key={f.allergen} action={removeManualFlag}>
                        {hidden("analysisId", analysisId)}
                        {hidden("index", ing.index)}
                        {hidden("allergen", f.allergen)}
                        <button type="submit" className="btn btn-quiet btn-sm" {...off}>{a.removeFlag} ({allergenName(f.allergen, locale)})</button>
                      </form>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {result.activeAllergens.length > 0 && (
            <details className="disclosure">
              <summary>{a.report}</summary>
              <form action={addManualFlag} className="stack" style={{ marginTop: 8 }}>
                <p className="small muted">{a.reportIntro}</p>
                {hidden("analysisId", analysisId)}
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="report-ing">{a.reportIngredient}</label>
                    <select id="report-ing" name="index" className="select input" {...off}>
                      {result.ingredients.map((ing) => (
                        <option key={ing.index} value={ing.index}>{ing.text.slice(0, 70)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="report-all">{a.reportAllergen}</label>
                    <select id="report-all" name="allergen" className="select input" {...off}>
                      {result.activeAllergens.map((id) => <option key={id} value={id}>{allergenName(id, locale)}</option>)}
                    </select>
                  </div>
                </div>
                <div><button type="submit" className="btn btn-secondary btn-sm" {...off}>{a.reportSubmit}</button></div>
              </form>
            </details>
          )}
        </section>

        {flagged.length > 0 && (
          <section className="stack" aria-labelledby="swaps-h">
            <div className="stack" style={{ gap: 4 }}>
              <h2 id="swaps-h">{a.swaps}</h2>
              <p className="small muted">{a.swapsIntro} {result.personalized ? a.rejectedNote : ""}</p>
            </div>
            {flagged.map((ing) => (
              <div key={ing.index} className="swap-group">
                <h3><bdi>{ing.text}</bdi></h3>
                <p className="small muted">{a.likely}: {names(ing.flags.filter((f) => f.level !== "check").map((f) => f.allergen))}</p>

                {ing.customPreference && (
                  <div className={`swap ${ing.chosen?.kind === "custom" ? "is-used" : ""}`}>
                    <div className="row"><span className="tag tag-unverified">{a.unverified}</span><span className="chip">★ {a.yourChoice}</span></div>
                    <div className="swap-title"><bdi>{ing.customPreference}</bdi></div>
                    <form action={removePreference}>
                      {hidden("analysisId", analysisId)}
                      {hidden("id", "")}
                      {hidden("triggerKey", ing.triggerKeys[0] ?? "")}
                      <button type="submit" className="btn btn-quiet btn-sm" {...off}>{t.saved.remove}</button>
                    </form>
                  </div>
                )}

                {ing.swaps.map((opt) => {
                  const used = ing.chosen?.kind === "swap" && ing.chosen.swap.id === opt.swap.id;
                  const trig = triggerFor(ing, opt.swap.id);
                  const savedPref = prefs.find((p) => p.triggerKey === trig && p.swapId === opt.swap.id);
                  return (
                    <div key={opt.swap.id} className={`swap ${used ? "is-used" : ""}`}>
                      <div className="row">
                        <span className="tag tag-unverified">{a.unverified}</span>
                        {opt.source === "saved" && <span className="chip">★ {a.savedChoice}</span>}
                        {used && <span className="chip"><Icon name="check" size={14} /> {a.using}</span>}
                      </div>
                      <div className="swap-title">{opt.swap.text[locale]}</div>
                      <p className="small">{opt.swap.note[locale]}</p>
                      {opt.oftenWarning.length > 0 && (
                        <p className="small" style={{ color: "var(--amber-ink)" }}>
                          <Icon name="alert" size={14} /> {a.oftenContains(names(opt.oftenWarning))}
                        </p>
                      )}
                      <div className="swap-actions">
                        <form action={acceptSwap}>
                          {hidden("analysisId", analysisId)}
                          {hidden("index", ing.index)}
                          {hidden("swapId", opt.swap.id)}
                          <button type="submit" className={`btn btn-sm ${used ? "btn-primary" : "btn-secondary"}`} aria-pressed={used} {...off}>
                            {a.use}
                          </button>
                        </form>
                        {savedPref ? (
                          <form action={removePreference}>
                            {hidden("analysisId", analysisId)}
                            {hidden("id", savedPref.id ?? "")}
                            {hidden("triggerKey", trig)}
                            <button type="submit" className="btn btn-quiet btn-sm" aria-pressed="true" {...off}>
                              <Icon name="check" size={16} /> {a.savedPref}
                            </button>
                          </form>
                        ) : (
                          <form action={savePreference}>
                            {hidden("analysisId", analysisId)}
                            {hidden("triggerKey", trig)}
                            {hidden("swapId", opt.swap.id)}
                            {hidden("label", ing.text.slice(0, 120))}
                            <button type="submit" className="btn btn-quiet btn-sm" {...off}>
                              <Icon name="bookmark" size={16} /> {a.savePref}
                            </button>
                          </form>
                        )}
                        <form action={rejectSwap}>
                          {hidden("analysisId", analysisId)}
                          {hidden("swapId", opt.swap.id)}
                          <button type="submit" className="btn btn-quiet btn-sm" {...off}>
                            <Icon name="x" size={16} /> {a.reject}
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                })}

                {ing.noSwapReason && (
                  <p className="small"><Icon name="info" size={14} /> {ing.noSwapReason === "all_conflict" ? a.noSwapConflict : a.noSwapNone}</p>
                )}

                <p className="small muted"><Icon name="alert" size={14} /> {t.app.unverifiedWarning}</p>

                {ing.triggerKeys[0] && ing.triggerKeys[0] in SWAPS_BY_TRIGGER && !ing.customPreference && (
                  <details className="disclosure">
                    <summary>{a.customLabel}</summary>
                    <form action={savePreference} className="stack" style={{ marginTop: 8 }}>
                      {hidden("analysisId", analysisId)}
                      {hidden("triggerKey", ing.triggerKeys[0])}
                      {hidden("label", ing.text.slice(0, 120))}
                      <div className="field">
                        <label htmlFor={`custom-${ing.index}`}>{a.customLabel}</label>
                        <span className="hint" id={`custom-hint-${ing.index}`}>{a.customHint}</span>
                        <input id={`custom-${ing.index}`} name="customText" className="input" maxLength={120} required aria-describedby={`custom-hint-${ing.index}`} {...off} />
                      </div>
                      <div><button type="submit" className="btn btn-secondary btn-sm" {...off}>{a.customSave}</button></div>
                    </form>
                  </details>
                )}
              </div>
            ))}
          </section>
        )}

        <div className="sticky-cta">
          <Link href={modifiedHref} className="btn btn-primary">
            {a.viewModified} <Icon name="arrowRight" className="flip" />
          </Link>
        </div>
        <p className="footer-note">{t.app.disclaimer}</p>
      </div>
      {chat}
    </div>
  );
}

export function allergenLabel(id: string, locale: Locale) {
  return ALLERGEN_BY_ID[id as AllergenId]?.name[locale] ?? id;
}
