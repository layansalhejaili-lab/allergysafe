"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { deleteActiveProfile, setActiveProfile, updateProfile, useActive } from "@/lib/store";
import { TextSizeControls, ThemeSwitch } from "../DisplayControls";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";
import { LangToggle } from "../LangToggle";
import { ProfileForm } from "./ProfileForm";

/** A3 — Profile settings (from the profile button at the upper-left of S2). Changes apply to every later analysis. */
export function AccountScreen() {
  const { t, locale } = useI18n();
  const acc = t.account;
  const { profile } = useActive();
  const router = useRouter();
  const params = useSearchParams();
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!profile) return null;
  const next = params.get("next");
  const back = next && next.startsWith("/") && !next.startsWith("//") ? next : "/analyze";

  return (
    <div className="container">
      <Link href={back} className="back-link"><Icon name="arrowLeft" className="flip" /> {back === "/analyze" ? acc.backToAnalyze : t.nav.back}</Link>
      <header className="page-head"><h1>{acc.title}</h1></header>

      <section className="card" aria-labelledby="prof-h">
        <h2 id="prof-h">{acc.profile}</h2>
        <ProfileForm
          key={profile.id}
          initial={{ name: profile.name, allergies: profile.allergies, other: profile.other }}
          submitLabel={acc.save}
          success={saved ? acc.saved : null}
          onSubmit={(v) => {
            updateProfile(v);
            setSaved(true);
          }}
        />
        <div className="stack" style={{ gap: 4, borderTop: "1px solid var(--line)", paddingTop: 12 }}>
          <label className="switch">
            <span style={{ fontWeight: 600 }}>{acc.personalize}</span>
            <input type="checkbox" role="switch" checked={profile.personalize} onChange={(e) => updateProfile({ personalize: e.target.checked })} aria-describedby="pers-hint" />
          </label>
          <span id="pers-hint" className="hint">{acc.personalizeHint}</span>
        </div>
      </section>

      <section className="card" aria-labelledby="disp-h">
        <h2 id="disp-h">{acc.display}</h2>
        <ThemeSwitch label={t.nav.themeDark} />
        <div className="switch" style={{ cursor: "default" }}>
          <span>{acc.textSize}</span>
          <TextSizeControls smaller={t.modified.smaller} larger={t.modified.larger} label={acc.textSize} />
        </div>
        <div className="switch" style={{ cursor: "default" }}>
          <span>{acc.language}</span>
          <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
        </div>
      </section>

      <section className="card soft" aria-labelledby="priv-h">
        <h2 id="priv-h">{acc.privacy}</h2>
        <p className="small">{acc.privacyBody}</p>
        <p className="small muted">{t.auth.localNote}</p>
      </section>

      <div className="stack">
        <p className="small muted">{acc.switchHint}</p>
        <button type="button" className="btn btn-secondary btn-block" onClick={() => { setActiveProfile(null); router.push("/"); }}>
          <Icon name="logout" className="flip" /> {acc.switchProfile}
        </button>
        {!confirmDelete ? (
          <button type="button" className="btn btn-danger btn-block" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" /> {acc.deleteProfile}
          </button>
        ) : (
          <div className="notice notice-danger" role="alert">
            <Icon name="alert" />
            <div className="stack" style={{ gap: 10 }}>
              <span>{acc.deleteConfirm}</span>
              <div className="row">
                <button type="button" className="btn btn-danger btn-sm" onClick={() => { deleteActiveProfile(); router.push("/"); }}>{acc.deleteYes}</button>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => setConfirmDelete(false)} autoFocus>{t.auth.cancel}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
