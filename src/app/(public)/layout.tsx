import { PublicShell } from "@/components/AppShell";
import { getDict } from "@/lib/i18n/server";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { t, locale } = await getDict();
  return <PublicShell t={t} locale={locale}>{children}</PublicShell>;
}
