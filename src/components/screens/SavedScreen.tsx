"use client";
import Link from "next/link";
import { SWAPS } from "@/lib/allergens/swaps";
import { removePreference, restoreSwap, setPreferenceEnabled, useActive } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";

/** S8 — Saved replacement preferences: only what this profile saved. Review, turn off, remove. */
export function SavedScreen() {
  const { t, locale } = useI18n();
  const s = t.saved;
  const { profile, data } = useActive();
  if (!profile || !data) return null;
  const prefs = data.preferences;
  return (
    <div className="container">
      <header className="page-head">
        <h1>{s.title}</h1>
        <p className="sub">{s.intro}</p>
      </header>
      {!profile.personalize && (
        <div className="notice notice-warn"><Icon name="info" /> <span>{s.personalOff} <Link href="/account">{t.nav.account}</Link></span></div>
      )}
      {prefs.length === 0 ? (
        <div className="card empty">
          <Icon name="bookmark" size={40} />
          <p>{s.empty}</p>
          <Link href="/analyze" className="btn btn-primary">{t.history.analyzeAnother}</Link>
        </div>
      ) : (
        <ul className="list">
          {prefs.map((p) => {
            const swap = p.swapId ? SWAPS[p.swapId] : null;
            return (
              <li key={p.id} className="card">
                <div className="stack" style={{ gap: 4 }}>
                  <span className="small muted">{s.for}</span>
                  <strong><bdi>{p.ingredientLabel || p.triggerKey}</bdi></strong>
                </div>
                <div className="stack" style={{ gap: 4 }}>
                  <span className="small muted">{s.swap}</span>
                  <div className="row">
                    <span className="tag tag-unverified">{t.analysis.unverified}</span>
                    <strong><bdi>{swap ? swap.text[locale] : p.customText}</bdi></strong>
                  </div>
                  {!swap && <span className="small muted">{t.analysis.yourChoice}</span>}
                  {swap && <span className="small">{swap.note[locale]}</span>}
                </div>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <label className="switch" style={{ flex: 1, minWidth: 220 }}>
                    <span>{s.enabled}</span>
                    <input type="checkbox" role="switch" checked={p.enabled} onChange={(e) => setPreferenceEnabled(p.id, e.target.checked)} />
                  </label>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => removePreference({ id: p.id })}>
                    <Icon name="trash" size={16} /> {s.remove}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {profile.rejectedSwaps.length > 0 && (
        <section className="card soft" aria-labelledby="rej-h">
          <h2 id="rej-h">{s.rejectedTitle}</h2>
          <p className="small muted">{s.rejectedIntro}</p>
          <ul className="list" style={{ gap: 8 }}>
            {profile.rejectedSwaps.filter((id) => SWAPS[id]).map((id) => (
              <li key={id} className="row" style={{ justifyContent: "space-between" }}>
                <span>{SWAPS[id].text[locale]}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => restoreSwap(id)}>
                  <Icon name="refresh" size={16} /> {s.restore}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
