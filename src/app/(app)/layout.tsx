import { Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { RequireAuth } from "@/components/auth/require-auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <Suspense fallback={<main className="container-content py-10" />}>
        <RequireAuth>{children}</RequireAuth>
      </Suspense>
    </AppShell>
  );
}
