import type { Metadata } from "next";
import { LogInForm } from "@/components/AuthForms";
import { SetupNotice } from "@/components/SetupNotice";
import { getDict } from "@/lib/i18n/server";
import { supabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Log in" };

/** A2 — Log In (new in M3). */
export default async function LogInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { t } = await getDict();
  const { next } = await searchParams;
  const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/analyze";
  return (
    <div className="auth-card">
      <h1>{t.auth.loginTitle}</h1>
      {!supabaseConfigured && <SetupNotice t={t} />}
      <LogInForm a={t.auth} next={safe} setupText={t.app.setupMissingBody} />
    </div>
  );
}
