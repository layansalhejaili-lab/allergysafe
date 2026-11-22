import { AppShell } from "@/components/AppShell";
import { requireProfile } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const { t, locale } = await getDict();
  return (
    <AppShell t={t} locale={locale} displayName={profile.displayName}>
      {children}
    </AppShell>
  );
}
