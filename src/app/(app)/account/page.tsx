"use client";

import { useSession } from "@/components/providers/session-provider";

export default function AccountPage() {
  const { session } = useSession();
  return (
    <main className="container-content py-10">
      <h1 className="type-title-1 text-text">Account</h1>
      <p className="type-body text-text-secondary mt-3">Manage your profile and preferences.</p>
      <div className="mt-8 rounded-[var(--r-xl)] border border-separator bg-surface p-6 max-w-2xl">
        <div className="type-footnote text-text-secondary">Email</div>
        <div className="type-body text-text mt-1">{session?.user.email}</div>
        <div className="type-footnote text-text-secondary mt-5">Roles</div>
        <div className="type-body text-text mt-1">{session?.user.roles.join(", ")}</div>
      </div>
    </main>
  );
}
