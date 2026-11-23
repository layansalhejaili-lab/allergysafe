"use client";
import Link from "next/link";
import { useState } from "react";
import type { AnalysisResult, IngredientResult, PreferenceInput } from "@/lib/allergens/analyze";
import { ALLERGEN_BY_ID, type AllergenId } from "@/lib/allergens/data";
import { SWAPS_BY_TRIGGER } from "@/lib/allergens/swaps";
import * as store from "@/lib/store";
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
  chat?: React.ReactNode;
  modifiedHref: string;
  /** Translated text to show instead of the original (display only; rules use the original). */
  display?: { title: string; ingredients: string[] } | null;
  translationBar?: React.ReactNode;
};

function triggerFor(ing: IngredientResult, swapId: string): string {
  return ing.triggerKeys.find((k) => (SWAPS_BY_TRIGGER[k] ?? []).includes(swapId)) ?? ing.triggerKeys[0] ?? "";
}

/** S3 (English) and S6 (Arabic RTL) allergen analysis. Same component; language comes from the locale. */
export function AnalysisView({ t, locale, analysisId, recipe, result, prefs, profileChanged, chat, modifiedHref, display, translationBar }: Props) {
  const lineText = (i: number, original: string) => display?.ingredients[i] ?? original;
  const [reportIndex, setReportIndex] = useState(0);
  const [reportAllergen, setReportAllergen] = useState<AllergenId | "">("");
  const [custom, setCustom] = useState<Record<number, string>>({});
  const overrides = (change: Parameters<typeof store.updateOverrides>[1]) => store.updateOverrides(analysisId, change);
  const toggleChecked = (index: number) =>
    overrides((o) => {
      const set = new Set(o.checked ?? []);
      if (set.has(index)) set.delete(index);
      else set.add(index);
      return { ...o, checked: [...set] };
    });
  const acceptSwap = (index: number, swapId: string) =>
    overrides((o) => {
      const accepted = { ...(o.accepted ?? {}) };
      if (accepted[String(index)] === swapId) delete accepted[String(index)];
      else accepted[String(index)] = swapId;
      return { ...o, accepted };
    });
  const addManualFlag = () => {
    const allergen = (reportAllergen || result.activeAllergens[0]) as AllergenId | undefined;
    if (!allergen) return;
    overrides((o) => ({
      ...o,
      manualFlags: [...(o.manualFlags ?? []).filter((f) => !(f.index === reportIndex && f.allergen === allergen)), { index: reportIndex, allergen }],
    }));
  };
  const removeManualFlag = (index: number, allergen: AllergenId) =>
    overrides((o) => ({ ...o, manualFlags: (o.manualFlags ?? []).filter((f) => !(f.index === index && f.allergen === allergen)) }));
  const a = t.analysis;
  const names = (ids: AllergenId[]) => listFormat(ids.map((id) => allergenName(id, locale)), locale);
  const flagged = result.ingredients.filter((i) => i.status === "likely");

  return (
    <div className="analysis-grid">
      <div className="stack" style={{ gap: 20, minWidth: 0 }}>
        <Link href="/analyze" className="back-link"><Icon name="arrowLeft" className="flip" /> {t.nav.back}</Link>

        <header className="recipe-head">
          <h1><bdi>{display?.title ?? recipe.title}</bdi></h1>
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

        {translationBar}

        {recipe.extractedWith === "page-headings" && (
          <div className="notice notice-info small"><Icon name="info" /> <span>{a.headingsNote}</span></div>
        )}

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
                  <span className="txt" title={display ? ing.text : undefined}><bdi dir="auto">{lineText(ing.index, ing.text)}</bdi></span>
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
                      <button type="button" className="btn btn-quiet btn-sm" onClick={() => toggleChecked(ing.index)} aria-pressed={ing.status === "checked"}>
                        {ing.status === "checked" ? <>{a.checked} · {a.undoChecked}</> : <><Icon name="check" size={16} /> {a.markChecked}</>}
                      </button>
                    )}
                    {ing.flags.filter((f) => f.level === "manual").map((f) => (
                      <button key={f.allergen} type="button" className="btn btn-quiet btn-sm" onClick={() => removeManualFlag(ing.index, f.allergen)}>
                        {a.removeFlag} ({allergenName(f.allergen, locale)})
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {result.activeAllergens.length > 0 && (
            <details className="disclosure">
              <summary>{a.report}</summary>
              <form className="stack" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); addManualFlag(); }}>
                <p className="small muted">{a.reportIntro}</p>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="report-ing">{a.reportIngredient}</label>
                    <select id="report-ing" className="select input" value={reportIndex} onChange={(e) => setReportIndex(Number(e.target.value))}>
                      {result.ingredients.map((ing) => (
                        <option key={ing.index} value={ing.index}>{lineText(ing.index, ing.text).slice(0, 70)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="report-all">{a.reportAllergen}</label>
                    <select id="report-all" className="select input" value={reportAllergen || result.activeAllergens[0]} onChange={(e) => setReportAllergen(e.target.value as AllergenId)}>
                      {result.activeAllergens.map((id) => <option key={id} value={id}>{allergenName(id, locale)}</option>)}
                    </select>
                  </div>
                </div>
                <div><button type="submit" className="btn btn-secondary btn-sm">{a.reportSubmit}</button></div>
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
                <h3><bdi>{lineText(ing.index, ing.text)}</bdi></h3>
                <p className="small muted">{a.likely}: {names(ing.flags.filter((f) => f.level !== "check").map((f) => f.allergen))}</p>

                {ing.customPreference && (
                  <div className={`swap ${ing.chosen?.kind === "custom" ? "is-used" : ""}`}>
                    <div className="row"><span className="tag tag-unverified">{a.unverified}</span><span className="chip">★ {a.yourChoice}</span></div>
                    <div className="swap-title"><bdi>{ing.customPreference}</bdi></div>
                    <div>
                      <button type="button" className="btn btn-quiet btn-sm" onClick={() => store.removePreference({ triggerKey: ing.triggerKeys[0] ?? "" })}>{t.saved.remove}</button>
                    </div>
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
                        <button type="button" className={`btn btn-sm ${used ? "btn-primary" : "btn-secondary"}`} aria-pressed={used} onClick={() => acceptSwap(ing.index, opt.swap.id)}>
                          {a.use}
                        </button>
                        {savedPref ? (
                          <button type="button" className="btn btn-quiet btn-sm" aria-pressed="true" onClick={() => store.removePreference({ triggerKey: trig })}>
                            <Icon name="check" size={16} /> {a.savedPref}
                          </button>
                        ) : (
                          <button type="button" className="btn btn-quiet btn-sm" aria-pressed="false"
                            onClick={() => store.savePreference({ triggerKey: trig, swapId: opt.swap.id, customText: null, ingredientLabel: ing.text.slice(0, 120) })}>
                            <Icon name="bookmark" size={16} /> {a.savePref}
                          </button>
                        )}
                        <button type="button" className="btn btn-quiet btn-sm" onClick={() => store.rejectSwap(opt.swap.id)}>
                          <Icon name="x" size={16} /> {a.reject}
                        </button>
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
                    <form className="stack" style={{ marginTop: 8 }} onSubmit={(e) => {
                      e.preventDefault();
                      const text = (custom[ing.index] ?? "").trim();
                      if (!text) return;
                      store.savePreference({ triggerKey: ing.triggerKeys[0], swapId: null, customText: text.slice(0, 120), ingredientLabel: ing.text.slice(0, 120) });
                      setCustom((c) => ({ ...c, [ing.index]: "" }));
                    }}>
                      <div className="field">
                        <label htmlFor={`custom-${ing.index}`}>{a.customLabel}</label>
                        <span className="hint" id={`custom-hint-${ing.index}`}>{a.customHint}</span>
                        <input id={`custom-${ing.index}`} className="input" maxLength={120} required aria-describedby={`custom-hint-${ing.index}`}
                          value={custom[ing.index] ?? ""} onChange={(e) => setCustom((c) => ({ ...c, [ing.index]: e.target.value }))} />
                      </div>
                      <div><button type="submit" className="btn btn-secondary btn-sm">{a.customSave}</button></div>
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
