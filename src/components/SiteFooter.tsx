"use client";
import Link from "next/link";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";
import { useI18n } from "./I18nProvider";
import { Icon } from "./Icon";

/**
 * Footer on every page (M3 contact requirement): a "Contact & Support" link to /contact, the
 * message, and the team email as a mailto link. The email is wrapped in an LTR <bdi> so it reads
 * correctly inside Arabic (RTL) text.
 */
export function SiteFooter() {
  const { t } = useI18n();
  const c = t.contact;
  return (
    <footer className="site-footer" aria-label={c.footerLabel}>
      <Link href="/contact" className="site-footer-link">
        <Icon name="help" size={16} /> {c.link}
      </Link>
      <p className="site-footer-msg">
        {c.message}{" "}
        <a href={CONTACT_MAILTO} className="site-footer-mail" aria-label={`${c.emailLabel}: ${CONTACT_EMAIL}`}>
          <Icon name="mail" size={16} />
          <bdi dir="ltr">{CONTACT_EMAIL}</bdi>
        </a>
      </p>
    </footer>
  );
}
