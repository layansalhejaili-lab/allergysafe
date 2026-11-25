import type { Metadata } from "next";
import { AnalysisScreen } from "@/components/screens/AnalysisScreen";
import { aiConfigured, aiModel, chatMode } from "@/lib/chat";

export const metadata: Metadata = { title: "Allergen analysis" };

/** S3 (English) / S6 (Arabic RTL). The server only says whether the chat is connected. */
export default async function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AnalysisScreen id={id} chatMode={chatMode()} aiEnabled={aiConfigured()} model={aiModel()} />;
}
