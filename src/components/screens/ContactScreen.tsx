"use client";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";
import { useI18n } from "../I18nProvider";
import { Icon } from "../Icon";

/** Contact & Support (M3 contact requirement). Open to everyone, with or without a profile. */
export function ContactScreen() {
  const { t } = useI18n();
  const c = t.contact;
  return (
    <div className="auth-card stack" style={{ gap: 16 }}>
      <h1>{c.title}</h1>
      <p>{c.message}</p>
      <a href={CONTACT_MAILTO} className="btn btn-primary contact-mail-btn" style={{ alignSelf: "flex-start" }} aria-label={`${c.emailLabel}: ${CONTACT_EMAIL}`}>
        <Icon name="mail" /> <bdi dir="ltr">{CONTACT_EMAIL}</bdi>
      </a>
      <p className="small muted">{c.privacy}</p>
      <div className="notice notice-warn small">
        <Icon name="alert" label="⚠" />
        <span>{c.notMedical}</span>
      </div>
    </div>
  );
}
