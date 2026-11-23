import type { Metadata } from "next";
import { CreateProfileScreen } from "@/components/screens/CreateProfileScreen";

export const metadata: Metadata = { title: "Create profile" };

/** A1 — Create profile (extends M2 S1 allergy profile). */
export default function CreateProfilePage() {
  return <CreateProfileScreen />;
}
