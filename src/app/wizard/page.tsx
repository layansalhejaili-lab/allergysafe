import type { Metadata } from "next";
import { cookies } from "next/headers";
import { WizardConsole } from "@/components/WizardConsole";
import { chatMode } from "@/lib/chat";
import { cookieOk, wizardToken } from "@/lib/wizard";

export const metadata: Metadata = { title: "Wizard console", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Study-team console for the disclosed Wizard of Oz chat. Not linked from the app. */
export default async function WizardPage() {
  const authed = cookieOk((await cookies()).get("wizard")?.value);
  return <WizardConsole authed={authed} configured={!!wizardToken()} mode={chatMode()} />;
}
