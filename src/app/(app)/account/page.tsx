import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/AccountForm";
import { TextSizeControls, ThemeSwitch } from "@/components/DisplayControls";
import { Icon } from "@/components/Icon";
import { LangToggle } from "@/components/LangToggle";
import { logOut } from "@/lib/actions/auth";
import { PRIMARY_ALLERGENS } from "@/lib/allergens/data";
import { requireProfile } from "@/lib/data";
import { allergenName } from "@/lib/i18n/format";
import { getDict } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Account settings" };

/** A3 — Account settings (reached from the profile button at the upper-left of S2). */
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const profile = await requireProfile("/account");
  const { t, locale } = await getDict();
  const { next } = await searchParams;
  const back = next && next.startsWith("/") && !next.startsWith("//") ? next : "/analyze";
  const acc = t.account;
  const options = PRIMARY_ALLERGENS.map((id) => ({ id, label: allergenName(id, locale) }));
  // Allergies picked via "Other" text stay in the Other field; only the four checkboxes are boxes.
  return (
    <div className="container">
      <Link href={back} className="back-link"><Icon name="arrowLeft" className="flip" /> {back === "/analyze" ? acc.backToAnalyze : t.nav.back}</Link>
      <header className="page-head"><h1>{acc.title}</h1></header>

      <section className="card" aria-labelledby="prof-h">
        <h2 id="prof-h">{acc.profile}</h2>
        <AccountForm
          a={t.auth}
          acc={acc}
          options={options}
          initial={{
            name: profile.displayName,
            email: profile.email,
            allergies: profile.allergies.filter((x) => (PRIMARY_ALLERGENS as string[]).includes(x)),
            other: profile.other,
            personalize: profile.personalize,
          }}
        />
      </section>

      <section className="card" aria-labelledby="disp-h">
        <h2 id="disp-h">{acc.display}</h2>
        <ThemeSwitch label={t.nav.themeDark} />
        <div className="switch" style={{ cursor: "default" }}>
          <span>{acc.textSize}</span>
          <TextSizeControls smaller={t.modified.smaller} larger={t.modified.larger} label={acc.textSize} />
        </div>
        <div className="switch" style={{ cursor: "default" }}>
          <span>{locale === "ar" ? "اللغة" : "Language"}</span>
          <LangToggle locale={locale} label={t.nav.languageLabel} text={t.nav.language} />
        </div>
      </section>

      <section className="card soft" aria-labelledby="priv-h">
        <h2 id="priv-h">{acc.privacy}</h2>
        <p className="small">{acc.privacyBody}</p>
      </section>

      <form action={logOut}>
        <button type="submit" className="btn btn-danger btn-block"><Icon name="logout" className="flip" /> {acc.logout}</button>
      </form>
    </div>
  );
}
