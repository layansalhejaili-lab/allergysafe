import type { Metadata } from "next";
import { SavedScreen } from "@/components/screens/SavedScreen";

export const metadata: Metadata = { title: "Saved swaps" };

/** S8 — Saved replacement preferences. */
export default function SavedPage() {
  return <SavedScreen />;
}
