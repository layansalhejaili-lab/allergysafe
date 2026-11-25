/**
 * AllergySafe OFFLINE DEMO FILE (for presenting without a server).
 *
 * Renders the real AllergySafe screens and runs the real Adaptive rules in the browser.
 * Differences from the live site (all disclosed on screen):
 *  - recipe links: only the recipes captured from real sites (offline/data) can be opened;
 *  - conversational chat: off (it needs the server);
 *  - profiles: same prototype localStorage profiles, but stored for this file only.
 * Build: npm run build:offline
 */
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { DICTS, type Locale } from "@/lib/i18n/dict";
import { AppShell, PublicShell } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { useI18n } from "@/components/I18nProvider";
import { WelcomeScreen } from "@/components/screens/WelcomeScreen";
import { CreateProfileScreen } from "@/components/screens/CreateProfileScreen";
import { AnalyzeScreen } from "@/components/screens/AnalyzeScreen";
import { ErrorScreen } from "@/components/screens/ErrorScreen";
import { AnalysisScreen } from "@/components/screens/AnalysisScreen";
import { ModifiedScreen } from "@/components/screens/ModifiedScreen";
import { HistoryScreen } from "@/components/screens/HistoryScreen";
import { SavedScreen } from "@/components/screens/SavedScreen";
import { AccountScreen } from "@/components/screens/AccountScreen";
import { ContactScreen } from "@/components/screens/ContactScreen";
import { useAnalyzeUrl } from "@/components/screens/useAnalyzeUrl";
import { applyLocale } from "./shims/I18nProvider";
import { navigate, splitLocation, useLocation } from "./router";
import { CAPTURED_ON, SAMPLES } from "./data/samples";

// ---------- offline-only wording (added to the real dictionaries at start-up) ----------

type Mutable = { error: { reasons: Record<string, [string, string]> }; chat: { notConfigured: string } };
const en = DICTS.en as unknown as Mutable;
const ar = DICTS.ar as unknown as Mutable;
en.error.reasons.offline_demo = [
  "This demo file can't open new links",
  "The offline presentation file has no server, so it can only open the sample recipes listed on the recipe input screen. They were captured from the real sites. The live AllergySafe website reads any supported recipe link.",
];
ar.error.reasons.offline_demo = [
  "ملف العرض هذا لا يستطيع فتح روابط جديدة",
  "ملف العرض دون اتصال لا يعمل معه خادم، لذا يفتح فقط الوصفات النموذجية المدرجة في شاشة إدخال الوصفة، وقد جُمعت من المواقع الحقيقية. موقع AllergySafe المباشر يقرأ أي رابط وصفة مدعوم.",
];
en.chat.notConfigured =
  "Chat isn't available in this offline demo file: it needs the live AllergySafe server (Claude API or the team's disclosed Wizard of Oz console). Nothing here is simulated, so the chat stays off rather than showing made-up answers.";
ar.chat.notConfigured =
  "المحادثة غير متاحة في ملف العرض دون اتصال، لأنها تحتاج إلى خادم AllergySafe المباشر (واجهة Claude أو لوحة \"ساحر أوز\" المعلنة لدى الفريق). لا شيء هنا محاكى، لذا تبقى المحادثة متوقفة بدلًا من عرض إجابات مختلَقة.";

const OFFLINE_TEXT: Record<Locale, { banner: string; samplesTitle: string; samplesBody: string; open: string; arabic: string; english: string; captured: string }> = {
  en: {
    banner: "Offline demo file. Recipe links and the chat need the live server; sample recipes were captured from real sites.",
    samplesTitle: "Sample recipes in this demo file",
    samplesBody: "This file has no server, so it can't download new pages. These recipes were read from the real websites by AllergySafe's extractor. The allergen check runs live on your profile.",
    open: "Analyze",
    arabic: "Arabic recipe",
    english: "English recipe",
    captured: "Captured",
  },
  ar: {
    banner: "ملف عرض دون اتصال. روابط الوصفات والمحادثة تحتاج إلى الخادم المباشر؛ الوصفات النموذجية جُمعت من مواقع حقيقية.",
    samplesTitle: "وصفات نموذجية في ملف العرض",
    samplesBody: "لا يعمل مع هذا الملف خادم، لذا لا يستطيع تنزيل صفحات جديدة. قرأ مستخرج AllergySafe هذه الوصفات من المواقع الحقيقية، ويُجرى فحص مسببات الحساسية مباشرةً على ملفك.",
    open: "حلّل",
    arabic: "وصفة عربية",
    english: "وصفة إنجليزية",
    captured: "جُمعت في",
  },
};

// ---------- display preferences (the live site keeps these in cookies) ----------

const DISPLAY_KEY = "allergysafe.offline.display";
function restoreDisplay() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(DISPLAY_KEY) ?? "{}") as { theme?: string; fs?: string };
    if (saved.theme === "dark" || saved.theme === "light") document.documentElement.dataset.theme = saved.theme;
    if (saved.fs) document.documentElement.dataset.fs = saved.fs;
  } catch {
    /* ignore */
  }
  new MutationObserver(() => {
    try {
      const { theme, fs } = document.documentElement.dataset;
      window.localStorage.setItem(DISPLAY_KEY, JSON.stringify({ theme, fs }));
    } catch {
      /* ignore */
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-fs"] });
}

// ---------- offline-only pieces ----------

function OfflineBanner() {
  const { locale } = useI18n();
  return (
    <div className="offline-banner" role="note">
      <Icon name="alert" size={16} />
      <span>{OFFLINE_TEXT[locale].banner}</span>
    </div>
  );
}

function SamplePicker() {
  const { locale } = useI18n();
  const o = OFFLINE_TEXT[locale];
  const { analyze, pending } = useAnalyzeUrl();
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-arab" : "en-GB", { dateStyle: "medium" }).format(new Date(CAPTURED_ON));
  return (
    <div className="container" style={{ paddingTop: 0 }}>
      <section className="card" aria-labelledby="samples-h">
        <h2 id="samples-h" style={{ fontSize: "1.05rem" }}>{o.samplesTitle}</h2>
        <p className="small muted">{o.samplesBody} {o.captured} {date}.</p>
        <ul className="sample-list">
          {SAMPLES.map(({ recipe, lang }) => (
            <li key={recipe.sourceUrl} className="sample-item">
              <div className="stack" style={{ gap: 2, minWidth: 0 }}>
                <strong><bdi dir="auto" lang={lang}>{recipe.title}</bdi></strong>
                <span className="small muted"><bdi dir="ltr">{recipe.siteName}</bdi> · {lang === "ar" ? o.arabic : o.english}</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={() => analyze(recipe.sourceUrl)}>
                <Icon name="search" size={16} /> {o.open}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// ---------- routes ----------

const TITLES: Record<string, string> = {
  "/": "Welcome",
  "/profile/new": "Create profile",
  "/analyze": "Analyze a recipe",
  "/analyze/error": "Recipe link error",
  "/history": "Recipe history",
  "/saved": "Saved swaps",
  "/account": "Profile settings",
  "/contact": "Contact & Support",
};

function Screen({ pathname }: { pathname: string }) {
  if (pathname === "/") return <PublicShell><WelcomeScreen /></PublicShell>;
  if (pathname === "/profile/new") return <PublicShell><CreateProfileScreen /></PublicShell>;
  if (pathname === "/contact") return <PublicShell><ContactScreen /></PublicShell>;
  const m = /^\/analysis\/([^/]+)(\/recipe)?$/.exec(pathname);
  let body: React.ReactNode = null;
  if (pathname === "/analyze") body = <><AnalyzeScreen /><SamplePicker /></>;
  else if (pathname === "/analyze/error") body = <ErrorScreen />;
  else if (pathname === "/history") body = <HistoryScreen />;
  else if (pathname === "/saved") body = <SavedScreen />;
  else if (pathname === "/account") body = <AccountScreen />;
  else if (m && m[2]) body = <ModifiedScreen id={decodeURIComponent(m[1])} />;
  else if (m) body = <AnalysisScreen id={decodeURIComponent(m[1])} chatMode="off" model="claude-haiku-5-5" />;
  else return <Redirect />;
  return <AppShell>{body}</AppShell>;
}

function Redirect() {
  useEffect(() => navigate("/", true), []);
  return null;
}

function App() {
  const loc = useLocation();
  const { pathname } = splitLocation(loc);
  useEffect(() => {
    const name = TITLES[pathname] ?? (pathname.endsWith("/recipe") ? "Modified recipe" : "Allergen analysis");
    document.title = `${name} · AllergySafe (offline demo)`;
  }, [pathname]);
  return (
    <>
      <OfflineBanner />
      <Screen key={loc} pathname={pathname} />
    </>
  );
}

restoreDisplay();
applyLocale();
createRoot(document.getElementById("root")!).render(<App />);
