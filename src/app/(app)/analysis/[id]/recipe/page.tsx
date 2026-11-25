import type { Metadata } from "next";
import { ModifiedScreen } from "@/components/screens/ModifiedScreen";
import { translationConfigured } from "@/lib/translate";

export const metadata: Metadata = { title: "Modified recipe" };

/** S4 — Modified recipe. */
export default async function ModifiedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModifiedScreen id={id} translationEnabled={translationConfigured()} />;
}
