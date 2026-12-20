import { Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";

export default function HostProfileLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
