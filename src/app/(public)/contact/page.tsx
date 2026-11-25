import type { Metadata } from "next";
import { ContactScreen } from "@/components/screens/ContactScreen";

export const metadata: Metadata = { title: "Contact & Support" };

/** Contact & Support (M3 contact requirement), linked from the footer of every page. */
export default function ContactPage() {
  return <ContactScreen />;
}
