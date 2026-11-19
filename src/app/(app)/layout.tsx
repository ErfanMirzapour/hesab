import { AppShell } from "@/components/AppShell";
import { StoreProvider } from "@/lib/store";
import type { Metadata } from "next";
import appPackage from "../../../package.json";

export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: null } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <AppShell version={appPackage.version}>{children}</AppShell>
    </StoreProvider>
  );
}
