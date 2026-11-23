import Link from "next/link";
import type { ModifiedRecipe } from "@/lib/allergens/modify";
import type { Dict, Locale } from "@/lib/i18n/dict";
import type { Recipe } from "@/lib/recipe/types";
import { Icon } from "./Icon";
import { TextSizeControls, ThemeSwitch } from "./DisplayControls";

/** S4 — Modified recipe with Dark Mode and A+ / A− controls. */
export function ModifiedView({ t, locale, recipe, modified, backHref, display, translationBar }: {
  t: Dict; locale: Locale; recipe: Recipe; modified: ModifiedRecipe; backHref: string;
  display?: { title: string; ingredients: string[]; instructions: string[] } | null;
  translationBar?: React.ReactNode;
}) {
  const m = t.modified;
  const sections = recipe.instructionSections ?? {};
  return (
    <div className="container wide">
      <div className="toolbar" role="region" aria-label={m.display}>
        <Link href={backHref} className="back-link"><Icon name="arrowLeft" className="flip" /> {m.backToAnalysis}</Link>
        <div className="group" style={{ gap: 14, flexWrap: "wrap" }}>
          <ThemeSwitch label={t.nav.themeDark} />
          <TextSizeControls smaller={m.smaller} larger={m.larger} label={t.account.textSize} />
        </div>
      </div>

      <header className="page-head">
        <span className="tag tag-unverified" style={{ alignSelf: "flex-start" }}>{t.analysis.unverified}</span>
        <h1>{m.title}: <bdi>{display?.title ?? recipe.title}</bdi></h1>
        <p className="sub">
          {t.analysis.source}:{" "}
          <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer nofollow"><bdi>{recipe.siteName}</bdi> <Icon name="external" size={14} /></a>
        </p>
      </header>

      {translationBar}

      <div className="notice notice-warn">
        <Icon name="alert" size={22} label="⚠" />
        <div className="stack" style={{ gap: 4 }}>
          <span>{m.disclaimer}</span>
          <span className="small">{t.app.unverifiedWarning}</span>
        </div>
      </div>

      <div className="row small" role="group" aria-label={`${m.legendOriginal} / ${m.legendProposed}`}>
        <span className="diff"><del>{m.legendOriginal}</del></span>
        <span className="diff"><ins>{m.legendProposed}</ins></span>
      </div>

      <div className="mod-cols diff">
        <section className="card" aria-labelledby="mi-h">
          <h2 id="mi-h">{m.ingredients}</h2>
          {modified.changeCount === 0 && <p className="muted">{m.noChanges}</p>}
          <ul className="ing-list">
            {modified.ingredients.map((ing) => (
              <li key={ing.index}>
                {ing.proposed ? (
                  <>
                    <span><del><bdi>{display?.ingredients[ing.index] ?? ing.original}</bdi></del></span>
                    <span>
                      <Icon name="arrowRight" size={14} className="flip" />{" "}
                      <ins><bdi>{ing.proposed}</bdi></ins>
                      {ing.isCustom && <span className="small muted"> · {t.analysis.yourChoice}</span>}
                    </span>
                    {ing.proposedNote && <span className="small muted">{ing.proposedNote[locale]}</span>}
                  </>
                ) : (
                  <span className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap", alignItems: "flex-start" }}>
                    <bdi>{display?.ingredients[ing.index] ?? ing.original}</bdi>
                    {ing.unresolved && <span className="tag tag-likely">✕ {t.analysis.likely}</span>}
                    {ing.status === "check" && <span className="tag tag-check">? {t.analysis.check}</span>}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="ms-h">
          <h2 id="ms-h">{m.instructions}</h2>
          {modified.steps.length === 0 ? (
            <p className="muted">{t.analysis.noInstructions}</p>
          ) : (
            <ol className="steps-list">
              {modified.steps.map((s) => (
                <StepItem key={s.index} label={sections[String(s.index)]} step={s} changedText={m.stepChanged} translated={display?.instructions[s.index]} />
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="card soft" aria-labelledby="lim-h">
        <h2 id="lim-h">{m.limitsTitle}</h2>
        <ul className="stack" style={{ margin: 0, paddingInlineStart: "1.2em", gap: 6 }}>
          <li>{m.limitQuantities}</li>
          <li>{m.limitNutrition}</li>
          <li>{m.limitTimes}</li>
          {modified.unresolvedCount > 0 && <li>{m.limitUnresolved(modified.unresolvedCount)}</li>}
          {modified.checkCount > 0 && <li>{m.limitCheck(modified.checkCount)}</li>}
        </ul>
      </section>
      <p className="footer-note">{t.app.disclaimer}</p>
    </div>
  );
}

function StepItem({ step, label, changedText, translated }: { step: ModifiedRecipe["steps"][number]; label?: string; changedText: string; translated?: string }) {
  if (translated !== undefined) {
    // Translated text can't be diffed word-by-word, so list this step's swaps under it instead.
    const swaps = step.segments.flatMap((sg) => ("from" in sg ? [sg.to] : []));
    return (
      <li className={step.changed ? "changed" : undefined} value={step.index + 1}>
        <bdi dir="auto" style={{ display: "block" }}>{translated}</bdi>
        {swaps.length > 0 && (
          <span className="small" style={{ display: "block", marginTop: 4 }}>
            <ins>{[...new Set(swaps)].join(" · ")}</ins> <span className="sr-only">({changedText})</span>
          </span>
        )}
      </li>
    );
  }
  return (
    <>
      {label && <li className="section-label" aria-hidden="false" value={step.index + 1} style={{ listStyle: "none" }}><bdi>{label}</bdi></li>}
      <li className={step.changed ? "changed" : undefined} value={step.index + 1}>
        <bdi dir="auto" style={{ display: "block" }}>
          {step.segments.map((seg, i) =>
            "from" in seg ? (
              <span key={i}>
                <del>{seg.from}</del> <ins>{seg.to}</ins>
              </span>
            ) : (
              <span key={i}>{seg.text}</span>
            ),
          )}
        </bdi>
        {step.changed && <span className="sr-only"> ({changedText})</span>}
      </li>
    </>
  );
}
