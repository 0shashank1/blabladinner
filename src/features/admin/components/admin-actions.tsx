"use client";

import { useState } from "react";
import type { UserRole } from "@/lib/auth/session";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { messageForError } from "@/lib/api/errors";
import { parseProblem } from "@/lib/api/problem";
import { useAdminAction } from "../api";

type AdminActionKind = "suspend" | "reinstate" | "grant-admin" | "verify-host" | "revoke-host" | "hide-review" | "restore-review";

const ACTIONS: { kind: AdminActionKind; label: string; title: string; description: string; idLabel: string; reason?: string }[] = [
  { kind: "suspend", label: "Suspend user", title: "Suspend user", description: "Set an account to SUSPENDED.", idLabel: "User ID", reason: "Why suspend this account?" },
  { kind: "reinstate", label: "Reinstate user", title: "Reinstate user", description: "Set an account back to ACTIVE.", idLabel: "User ID" },
  { kind: "grant-admin", label: "Grant admin role", title: "Grant admin role", description: "Give an account the ADMIN role.", idLabel: "User ID", reason: "Why grant this role?" },
  { kind: "verify-host", label: "Verify host", title: "Verify host", description: "Mark a host profile VERIFIED.", idLabel: "Host ID", reason: "Why verify this host?" },
  { kind: "revoke-host", label: "Revoke verification", title: "Revoke host verification", description: "Mark a host profile REVOKED.", idLabel: "Host ID", reason: "Why revoke this verification?" },
  { kind: "hide-review", label: "Hide review", title: "Hide review", description: "Hide a published review.", idLabel: "Review ID", reason: "Why hide this review?" },
  { kind: "restore-review", label: "Restore review", title: "Restore review", description: "Restore a hidden review.", idLabel: "Review ID" },
];

type OpenAction = { kind: AdminActionKind; title: string; description: string; idLabel: string; reason?: string };

export function AdminActions({ roles }: { roles: UserRole[] }) {
  const { toast } = useToast();
  const action = useAdminAction();
  const [open, setOpen] = useState<OpenAction | null>(null);
  const [id, setId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!roles.includes("ADMIN")) {
    return <Alert variant="info" title="Admin tools" description="You need the ADMIN role to use these tools." />;
  }

  function start(config: OpenAction) {
    setOpen(config);
    setId("");
    setReason("");
    setError(null);
  }

  async function submit() {
    if (!open) return;
    setError(null);
    try {
      await action.mutateAsync({ kind: open.kind, id: id.trim(), reason: reason.trim() || undefined });
      const messages: Record<AdminActionKind, string> = {
        suspend: "User suspended",
        reinstate: "User reinstated",
        "grant-admin": "Admin role granted",
        "verify-host": "Host verified",
        "revoke-host": "Host verification revoked",
        "hide-review": "Review hidden",
        "restore-review": "Review restored",
      };
      toast(messages[open.kind], "success");
      setOpen(null);
    } catch (cause) {
      setError(messageForError(parseProblem(cause)).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {ACTIONS.map((config) => (
          <Button key={config.kind} variant="secondary" onClick={() => start(config)}>{config.label}</Button>
        ))}
      </div>
      <Modal open={!!open} onOpenChange={(isOpen) => { if (!isOpen) setOpen(null); }} title={open?.title ?? ""}>
        {open?.description ? <p className="type-subhead text-text-secondary mb-4">{open.description}</p> : null}
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Field label={open?.idLabel ?? "ID"} name="admin-id" value={id} onChange={(event) => setId(event.target.value)} autoFocus />
          {open?.reason ? <Field label="Reason" name="admin-reason" value={reason} onChange={(event) => setReason(event.target.value)} /> : null}
          {error ? <p role="alert" className="type-subhead text-danger">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="tertiary" onClick={() => setOpen(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={action.isPending}>{open?.title ?? "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
