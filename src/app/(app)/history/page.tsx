import type { Metadata } from "next";
import { HistoryScreen } from "@/components/screens/HistoryScreen";

export const metadata: Metadata = { title: "Recipe history" };

/** S7 — Recipe history. */
export default function HistoryPage() {
  return <HistoryScreen />;
}
