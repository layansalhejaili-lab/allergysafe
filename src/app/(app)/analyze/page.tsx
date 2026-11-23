import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalyzeScreen } from "@/components/screens/AnalyzeScreen";

export const metadata: Metadata = { title: "Analyze a recipe" };

/** S2 — Recipe URL input. */
export default function AnalyzePage() {
  return <Suspense><AnalyzeScreen /></Suspense>;
}
