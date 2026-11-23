import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorScreen } from "@/components/screens/ErrorScreen";

export const metadata: Metadata = { title: "Recipe link error" };

/** S5 — Recipe link error. */
export default function ErrorPage() {
  return <Suspense><ErrorScreen /></Suspense>;
}
