import Link from "next/link";
import { getDict } from "@/lib/i18n/server";
import { SiteFooter } from "@/components/SiteFooter";

export default async function NotFound() {
  const { t, locale } = await getDict();
  return (
    <div className="public">
    <main id="main" className="public-main" style={{ paddingTop: 48 }}>
      <div className="auth-card">
        <h1>{locale === "ar" ? "الصفحة غير موجودة" : "Page not found"}</h1>
        <p className="muted">{locale === "ar" ? "ربما حُذف هذا التحليل أو لا يخص حسابك." : "This page or analysis doesn't exist, or it belongs to another account."}</p>
        <Link href="/analyze" className="btn btn-primary">{t.analyze.title}</Link>
      </div>
    </main>
    <SiteFooter />
    </div>
  );
}
