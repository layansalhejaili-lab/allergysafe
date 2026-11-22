import type { Metadata } from "next";
import { SignUpForm } from "@/components/AuthForms";
import { SetupNotice } from "@/components/SetupNotice";
import { PRIMARY_ALLERGENS } from "@/lib/allergens/data";
import { allergenName } from "@/lib/i18n/format";
import { getDict } from "@/lib/i18n/server";
import { supabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Create account" };

/** A1 — Create Account (extends M2 S1 allergy profile). */
export default async function SignUpPage() {
  const { t, locale } = await getDict();
  const options = PRIMARY_ALLERGENS.map((id) => ({ id, label: allergenName(id, locale) }));
  return (
    <div className="auth-card">
      <div className="page-head">
        <h1>{t.auth.createTitle}</h1>
        <p className="sub">{t.auth.createIntro}</p>
      </div>
      {!supabaseConfigured && <SetupNotice t={t} />}
      <SignUpForm a={t.auth} options={options} setupText={t.app.setupMissingBody} />
    </div>
  );
}
