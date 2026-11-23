import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Outfit } from "next/font/google";
import { getDict, getDisplayPrefs } from "@/lib/i18n/server";
import { I18nProvider } from "@/components/I18nProvider";
import "./globals.css";

const latin = Outfit({ subsets: ["latin"], variable: "--font-latin", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-ar", display: "swap" });

export const metadata: Metadata = {
  title: { default: "AllergySafe", template: "%s · AllergySafe" },
  description: "Check real recipes for your food allergies and explore unverified swaps. AI418 M3 prototype by team MindLink.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#17201c" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir } = await getDict();
  const prefs = await getDisplayPrefs();
  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={prefs.theme ?? undefined}
      data-fs={prefs.fontStep ? String(prefs.fontStep) : undefined}
      className={`${latin.variable} ${arabic.variable}`}
      suppressHydrationWarning
    >
      <body>
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
