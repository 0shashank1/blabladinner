"use client";

import { useSession } from "@/components/providers/session-provider";
import { Alert } from "@/components/ui/alert";
import { AdminActions } from "@/features/admin/components/admin-actions";

export default function AdminPage() {
  const { session, loading } = useSession();

  return (
    <main className="container-content py-10">
      <h1 className="type-title-1 text-text">Admin tools</h1>
      <p className="type-body text-text-secondary mt-3">Manage account status, host verification, and review visibility.</p>

      <div className="mt-8 max-w-3xl rounded-[var(--r-xl)] border border-separator bg-surface p-6">
        {loading ? (
          <p className="type-body text-text-secondary">Checking your role…</p>
        ) : session?.user.roles.includes("ADMIN") ? (
          <AdminActions roles={session.user.roles} />
        ) : (
          <Alert variant="info" title="Admin access required" description="You need the ADMIN role to use these tools." />
        )}
      </div>
    </main>
  );
}
