"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setActiveProfile, useDB } from "@/lib/store";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";

/** W1 — Welcome: Create profile / Continue (opens a profile saved on this device). */
export function WelcomeScreen() {
  const { t } = useI18n();
  const w = t.welcome;
  const db = useDB();
  const router = useRouter();
  const [showChooser, setShowChooser] = useState(false);
  const [noProfileMsg, setNoProfileMsg] = useState(false);
  const profiles = db?.profiles ?? [];

  const open = (id: string) => {
    setActiveProfile(id);
    router.push("/analyze");
  };

  const onContinue = () => {
    if (!profiles.length) return setNoProfileMsg(true);
    if (profiles.length === 1) return open(profiles[0].id);
    setShowChooser(true);
  };

  return (
    <div className="hero">
      <div>
        <h1>{w.title}</h1>
        <p className="lead">{w.body}</p>
        <div className="hero-actions">
          <Link href="/profile/new" className="btn btn-primary"><Icon name="plus" /> {w.create}</Link>
          <button type="button" className="btn btn-secondary" onClick={onContinue} aria-expanded={profiles.length > 1 ? showChooser : undefined} aria-controls="profile-chooser">
            {profiles.length === 1 ? w.continueAs(profiles[0].name) : w.login}
          </button>
        </div>
        {noProfileMsg && (
          <div className="notice notice-info" role="status" style={{ marginTop: 16, maxWidth: 520 }}>
            <Icon name="info" /> <span>{w.noProfile}</span>
          </div>
        )}
        {showChooser && profiles.length > 1 && (
          <section id="profile-chooser" className="card" style={{ marginTop: 16, maxWidth: 520 }} aria-labelledby="choose-h">
            <h2 id="choose-h" style={{ fontSize: "1.05rem" }}>{w.choose}</h2>
            <ul className="list" style={{ gap: 8 }}>
              {profiles.map((p) => (
                <li key={p.id}>
                  <button type="button" className="btn btn-quiet btn-block" style={{ justifyContent: "flex-start" }} onClick={() => open(p.id)}>
                    <Icon name="user" /> <bdi>{p.name}</bdi>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <section className="hero-card" aria-labelledby="how">
        <h2 id="how">{w.how}</h2>
        <ol className="steps">
          <li>{w.step1}</li>
          <li>{w.step2}</li>
          <li>{w.step3}</li>
        </ol>
        <div className="notice notice-warn small">
          <Icon name="alert" /> <span>{t.app.disclaimer}</span>
        </div>
        <p className="small muted">{t.auth.localNote}</p>
      </section>
    </div>
  );
}
