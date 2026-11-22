import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { removePreference, restoreSwap, setPreferenceEnabled } from "@/lib/actions/prefs";
import { SWAPS } from "@/lib/allergens/swaps";
import { getPreferences, requireProfile } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Saved swaps" };

/** S8 — Saved replacement preferences: only what this account saved. Review, disable, remove. */
export default async function SavedPage() {
  const profile = await requireProfile("/saved");
  const [{ t, locale }, prefs] = await Promise.all([getDict(), getPreferences()]);
  const s = t.saved;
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
                <div className="row">
                  <form action={setPreferenceEnabled}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="enabled" value={p.enabled ? "false" : "true"} />
                    <button type="submit" className="btn btn-quiet btn-sm" role="switch" aria-checked={p.enabled}>
                      <span aria-hidden="true">{p.enabled ? "☑" : "☐"}</span> {s.enabled}
                    </button>
                  </form>
                  <form action={removePreference}>
                    <input type="hidden" name="id" value={p.id} />
                    <button type="submit" className="btn btn-danger btn-sm"><Icon name="trash" size={16} /> {s.remove}</button>
                  </form>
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
                <form action={restoreSwap}>
                  <input type="hidden" name="swapId" value={id} />
                  <button type="submit" className="btn btn-secondary btn-sm"><Icon name="refresh" size={16} /> {s.restore}</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
