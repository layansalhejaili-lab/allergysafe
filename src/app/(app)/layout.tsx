import { AppShell } from "@/components/AppShell";

/** Screens for an open local profile (see src/lib/store.ts). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
