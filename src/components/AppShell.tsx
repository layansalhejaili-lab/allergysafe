"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useActive } from "@/lib/store";
import type { Dict } from "@/lib/i18n/dict";
import { useI18n } from "./I18nProvider";
import { Icon } from "./Icon";
import { LangToggle } from "./LangToggle";
import { NavLinks, ProfileLink, type NavItem } from "./NavLinks";
import { TextSizeControls, ThemeSwitch } from "./DisplayControls";
import { SiteFooter } from "./SiteFooter";

export function Brand({ t, href = "/analyze" }: { t: Dict; href?: string }) {
  return (
    <Link href={href} className="brand">
      <span className="brand-mark" aria-hidden="true"><Icon name="leaf" size={18} /></span>
      <span>{t.app.name}</span>
    </Link>
  );
}

/**
 * Screens for an open local profile. Phone/tablet: top bar (profile button at the inline-start,
 * i.e. upper-left in English and upper-right in Arabic) and bottom tabs. Laptop: sidebar.
 * Without an open profile it returns to the Welcome screen.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { t, locale } = useI18n();
  const { ready, profile } = useActive();
  const router = useRouter();

  useEffect(() => {
    if (ready && !profile) router.replace("/");
  }, [ready, profile, router]);

  const items: NavItem[] = [
    { href: "/analyze", label: t.nav.analyze, icon: "search", match: ["/analyze", "/analysis"] },
    { href: "/history", label: t.nav.history, icon: "history", match: ["/history"] },
    { href: "/saved", label: t.nav.saved, icon: "bookmark", match: ["/saved"] },
  ];
  const name = profile?.name ?? "";
  const accountTitle = name ? t.nav.accountFor(name) : t.nav.account;

  return (
    <div className="shell">
      <a className="skip" href="#main">{t.app.skip}</a>
      <header className="topbar">
        <ProfileLink label={t.nav.account} title={accountTitle} />
        <Brand t={t} />
        <div className="top-actions">
          <TextSizeControls smaller={t.modified.smaller} larger={t.modified.larger} label={t.account.textSize} compact />
          <ThemeSwitch label={t.nav.themeDark} compact />
          <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
        </div>
      </header>
      <div className="layout">
        <aside className="sidebar">
          <ProfileLink label={name || t.nav.account} title={accountTitle} />
          <Brand t={t} />
          <nav aria-label={t.nav.main}>
            <NavLinks items={items} variant="side" />
          </nav>
          <div className="side-foot">
            <TextSizeControls smaller={t.modified.smaller} larger={t.modified.larger} label={t.account.textSize} />
            <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
            <ThemeSwitch label={t.nav.themeDark} compact />
          </div>
        </aside>
        <div className="main-col">
          <main id="main" className="main" tabIndex={-1}>
            {ready && profile ? children : <div className="container" aria-busy="true"><span className="spinner" aria-hidden="true" /></div>}
          </main>
          <SiteFooter />
        </div>
      </div>
      <nav className="tabbar" aria-label={t.nav.main}>
        <NavLinks items={items} variant="tab" />
      </nav>
    </div>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { t, locale } = useI18n();
  return (
    <div className="public">
      <a className="skip" href="#main">{t.app.skip}</a>
      <header className="public-top">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true"><Icon name="leaf" size={18} /></span>
          <span>{t.app.name} <small>{t.app.team}</small></span>
        </Link>
        <div className="top-actions">
          <TextSizeControls smaller={t.modified.smaller} larger={t.modified.larger} label={t.account.textSize} compact />
          <ThemeSwitch label={t.nav.themeDark} compact />
          <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
        </div>
      </header>
      <main id="main" className="public-main" tabIndex={-1}>{children}</main>
      <SiteFooter />
    </div>
  );
}
