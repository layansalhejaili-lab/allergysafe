import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountScreen } from "@/components/screens/AccountScreen";

export const metadata: Metadata = { title: "Profile settings" };

/** A3 — Profile settings. */
export default function AccountPage() {
  return <Suspense><AccountScreen /></Suspense>;
}
