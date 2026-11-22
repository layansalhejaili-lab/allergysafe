import Link from "next/link";
import type { Dict, Locale } from "@/lib/i18n/dict";
import { Icon } from "./Icon";
import { LangToggle } from "./LangToggle";
import { NavLinks, ProfileLink, type NavItem } from "./NavLinks";
import { ThemeSwitch } from "./DisplayControls";

export function Brand({ t }: { t: Dict }) {
  return (
    <Link href="/analyze" className="brand">
      <span className="brand-mark" aria-hidden="true"><Icon name="leaf" size={18} /></span>
      <span>{t.app.name}</span>
    </Link>
  );
}

/**
 * Signed-in layout. Phone/tablet: top bar (profile button at the inline-start = upper-left in
 * English, upper-right in Arabic) and bottom tabs. Laptop: left sidebar (mirrored in Arabic).
 */
export function AppShell({ t, locale, displayName, children }: { t: Dict; locale: Locale; displayName: string; children: React.ReactNode }) {
  const items: NavItem[] = [
    { href: "/analyze", label: t.nav.analyze, icon: "search", match: ["/analyze", "/analysis"] },
    { href: "/history", label: t.nav.history, icon: "history", match: ["/history"] },
    { href: "/saved", label: t.nav.saved, icon: "bookmark", match: ["/saved"] },
  ];
  const accountTitle = displayName ? t.nav.accountFor(displayName) : t.nav.account;
  return (
    <div className="shell">
      <a className="skip" href="#main">{t.app.skip}</a>
      <header className="topbar">
        <ProfileLink label={t.nav.account} title={accountTitle} />
        <Brand t={t} />
        <div className="top-actions">
          <ThemeSwitch label={t.nav.themeDark} compact />
          <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
        </div>
      </header>
      <div className="layout">
        <aside className="sidebar">
          <ProfileLink label={displayName || t.nav.account} title={accountTitle} />
          <Brand t={t} />
          <nav aria-label={t.nav.main}>
            <NavLinks items={items} variant="side" />
          </nav>
          <div className="side-foot">
            <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
            <ThemeSwitch label={t.nav.themeDark} compact />
          </div>
        </aside>
        <main id="main" className="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <nav className="tabbar" aria-label={t.nav.main}>
        <NavLinks items={items} variant="tab" />
      </nav>
    </div>
  );
}

export function PublicShell({ t, locale, children }: { t: Dict; locale: Locale; children: React.ReactNode }) {
  return (
    <div className="public">
      <a className="skip" href="#main">{t.app.skip}</a>
      <header className="public-top">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true"><Icon name="leaf" size={18} /></span>
          <span>{t.app.name} <small>{t.app.team}</small></span>
        </Link>
        <div className="top-actions">
          <ThemeSwitch label={t.nav.themeDark} compact />
          <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
        </div>
      </header>
      <main id="main" className="public-main" tabIndex={-1}>{children}</main>
    </div>
  );
}
