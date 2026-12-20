"use client";

import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { SecuritySection } from "@/features/account/components/profile-forms";

export default function SecurityPage() {
  return (
    <main className="container-content py-10">
      <Link href="/account" className="type-subhead text-link hover:underline">Account</Link>
      <h1 className="type-title-1 text-text mt-4">Security</h1>
      <p className="type-body text-text-secondary mt-3">Manage this session and sign out other devices.</p>

      <div className="mt-8 max-w-2xl space-y-6">
        <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
          <h2 className="type-title-3 text-text">Sessions</h2>
          <div className="mt-5"><SecuritySection /></div>
        </section>
        <Alert variant="info" title="Active session list isn’t available yet" description="The API has no session listing operation. Sign out everywhere revokes all sessions using the existing logout operation." />
      </div>
    </main>
  );
}
