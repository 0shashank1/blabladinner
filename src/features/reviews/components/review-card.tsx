"use client";

import { useState, type FormEvent } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import type { components } from "@/lib/api/schema";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Rating } from "@/components/ui/rating";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatReviewDate } from "@/lib/format";
import { messageForError } from "@/lib/api/errors";
import { parseProblem } from "@/lib/api/problem";
import { useReplyToReview, useReportReview } from "../api";

type Review = components["schemas"]["ReviewResponse"];

export function ReviewCard({
  review,
  canReply = false,
  editable = false,
  onEdit,
}: {
  review: Review;
  canReply?: boolean;
  editable?: boolean;
  onEdit?: () => void;
}) {
  const { toast } = useToast();
  const reply = useReplyToReview();
  const report = useReportReview();
  const [replying, setReplying] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!review.id || !replyBody.trim()) return;
    try {
      await reply.mutateAsync({ id: review.id, body: { body: replyBody.trim() } });
      toast("Reply added.", "success");
      setReplying(false);
      setReplyBody("");
    } catch (cause) {
      setError(messageForError(parseProblem(cause)).message);
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!review.id || !reason.trim()) return;
    try {
      await report.mutateAsync({ id: review.id, body: { reason: reason.trim() } });
      toast("Report sent.", "success");
      setReportOpen(false);
      setReason("");
    } catch (cause) {
      setError(messageForError(parseProblem(cause)).message);
    }
  }

  return (
    <article className="rounded-[var(--r-lg)] bg-bg-subtle px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Rating value={review.overall ?? 0} readOnly label="Review rating" size="sm" />
          <p className="type-subhead text-text mt-1">{review.title || "Review"}</p>
        </div>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button type="button" aria-label="Review options" className="inline-flex size-11 items-center justify-center rounded-full text-text-secondary hover:bg-bg">
              <MoreHorizontal className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-36 rounded-[var(--r-md)] border border-separator bg-surface p-1 shadow-[var(--shadow-2)]">
              <DropdownMenu.Item asChild>
                <button type="button" onClick={() => { setError(null); setReportOpen(true); }} className="w-full rounded-[var(--r-sm)] px-3 py-2 text-left type-subhead text-text data-[highlighted]:bg-bg-subtle">
                  Report
                </button>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      <p className="type-body text-text mt-3 whitespace-pre-line">{review.body}</p>
      {review.criteria?.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {review.criteria.map((criterion) => (
            <span key={criterion.criterion} className="rounded-pill bg-surface px-3 py-1 type-footnote text-text-secondary">
              {criterion.criterion.charAt(0) + criterion.criterion.slice(1).toLowerCase()} {criterion.score}/5
            </span>
          ))}
        </div>
      ) : null}
      <p className="type-footnote text-text-secondary mt-3">
        {review.createdAt ? formatReviewDate(review.createdAt) : "Recently"}
        {editable ? " · You can edit this for 48 hours" : ""}
      </p>

      {editable && onEdit ? <div className="mt-3"><Button variant="secondary" size="sm" onClick={onEdit}>Edit review</Button></div> : null}

      {review.reply?.body ? (
        <div className="mt-4 border-l-2 border-separator pl-4">
          <p className="type-footnote text-text-secondary">Reply</p>
          <p className="type-body text-text mt-1 whitespace-pre-line">{review.reply.body}</p>
        </div>
      ) : null}

      {canReply && !review.reply ? (
        <div className="mt-4">
          {replying ? (
            <form onSubmit={submitReply} className="space-y-3">
              <Textarea
                value={replyBody}
                onChange={(event) => setReplyBody(event.target.value)}
                placeholder="Write a reply"
                aria-label="Write a reply"
                className="min-h-20"
              />
              {error ? <p role="alert" className="type-subhead text-danger">{error}</p> : null}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" loading={reply.isPending}>Reply</Button>
                <Button type="button" size="sm" variant="secondary" onClick={() => { setReplying(false); setError(null); }}>Cancel</Button>
              </div>
            </form>
          ) : (
            <Button variant="tertiary" size="sm" onClick={() => setReplying(true)}>Reply</Button>
          )}
        </div>
      ) : null}

      <Modal open={reportOpen} onOpenChange={(open) => { setReportOpen(open); if (!open) setError(null); }} title="Report review">
        <form onSubmit={submitReport} className="space-y-4">
          <p className="type-body text-text-secondary">Tell us why this review should be looked at.</p>
          <Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Reason for report" aria-label="Reason for report" />
          {error ? <p role="alert" className="type-subhead text-danger">{error}</p> : null}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={report.isPending}>Send report</Button>
            <Button type="button" variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </article>
  );
}
