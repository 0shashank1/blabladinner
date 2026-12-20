"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import type { components } from "@/lib/api/schema";
import { Button } from "@/components/ui/button";
import { Rating } from "@/components/ui/rating";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { messageForError } from "@/lib/api/errors";
import { parseProblem } from "@/lib/api/problem";
import { useEditReview, useSubmitReview } from "../api";

type ReviewSlot = components["schemas"]["ReviewSlot"];
type Review = components["schemas"]["ReviewResponse"];
type CriterionScore = components["schemas"]["CriterionScore"];
type SubjectType = NonNullable<ReviewSlot["subject"]>["type"];

const criteriaBySubject: Record<SubjectType, string[]> = {
  DINNER: ["FOOD", "AMBIENCE", "VALUE"],
  HOST: ["HOSPITALITY", "COMMUNICATION", "CLEANLINESS"],
  MENU: ["TASTE", "VARIETY", "ACCURACY"],
  GUEST: ["RESPECT", "PUNCTUALITY", "COMMUNICATION"],
};

const criterionLabels: Record<string, string> = {
  FOOD: "Food",
  AMBIENCE: "Ambience",
  VALUE: "Value",
  HOSPITALITY: "Hospitality",
  COMMUNICATION: "Communication",
  CLEANLINESS: "Cleanliness",
  TASTE: "Taste",
  VARIETY: "Variety",
  ACCURACY: "Accuracy",
  RESPECT: "Respect",
  PUNCTUALITY: "Punctuality",
};

function friendlyCriterion(criterion: string) {
  return criterionLabels[criterion] ?? criterion.charAt(0) + criterion.slice(1).toLowerCase();
}

export function ReviewForm({
  bookingId,
  slot,
  existingReview,
  onDone,
}: {
  bookingId: string;
  slot: ReviewSlot;
  existingReview?: Review | null;
  onDone?: () => void;
}) {
  const { toast } = useToast();
  const submitReview = useSubmitReview();
  const editReview = useEditReview();
  const subject = slot.subject;
  const [overall, setOverall] = useState(existingReview?.overall ?? 0);
  const [criteria, setCriteria] = useState<CriterionScore[]>(existingReview?.criteria ?? []);
  const [title, setTitle] = useState(existingReview?.title ?? "");
  const [body, setBody] = useState(existingReview?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate the current time after mount to decide whether editing is still allowed
    setNow(Date.now());
  }, []);

  if (!subject) return null;
  const createdAt = existingReview?.createdAt ? new Date(existingReview.createdAt).getTime() : 0;
  const editable = !!existingReview && now > 0 && createdAt > 0 && now - createdAt <= 48 * 60 * 60 * 1000;
  const busy = submitReview.isPending || editReview.isPending;

  function setCriterionScore(criterion: string, score: number) {
    setCriteria((prev) => {
      const rest = prev.filter((entry) => entry.criterion !== criterion);
      return [...rest, { criterion, score }];
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!subject) return;
    if (!overall) {
      setError("Choose a star rating.");
      return;
    }
    if (!body.trim()) {
      setError("Add a short note about your experience.");
      return;
    }
    try {
      if (existingReview && editable) {
        await editReview.mutateAsync({
          id: existingReview.id!,
          body: { overall, criteria, title: title.trim() || undefined, body: body.trim() },
        });
        toast("Review updated.", "success");
      } else {
        await submitReview.mutateAsync({
          body: {
            bookingId,
            slotId: slot.slotId,
            subject,
            overall,
            criteria,
            title: title.trim() || undefined,
            body: body.trim(),
          },
        });
        toast("Review submitted.", "success");
      }
      onDone?.();
    } catch (cause) {
      setError(messageForError(parseProblem(cause)).message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error ? (
        <p role="alert" className="type-subhead text-danger flex items-start gap-2">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}

      <div>
        <p id={`overall-${slot.slotId ?? subject.id}`} className="type-subhead text-text-secondary">Overall rating</p>
        <div className="mt-2">
          <Rating
            value={overall}
            onChange={setOverall}
            label="Overall rating"
            showValueLabel
          />
        </div>
      </div>

      <div className="space-y-1">
        {criteriaBySubject[subject.type].map((criterion) => {
          const value = criteria.find((entry) => entry.criterion === criterion)?.score ?? 0;
          return (
            <div key={criterion} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--r-md)] bg-bg-subtle px-3 py-2">
              <span className="type-subhead text-text">{friendlyCriterion(criterion)}</span>
              <Rating value={value} onChange={(score) => setCriterionScore(criterion, score)} label={`${friendlyCriterion(criterion)} rating`} size="sm" />
            </div>
          );
        })}
        <p className="type-footnote text-text-secondary">These details are optional.</p>
      </div>

      <label className="block">
        <span className="type-footnote text-text-secondary">Title (optional)</span>
        <input
          value={title}
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 type-body text-text outline-none border border-transparent focus:border-[color-mix(in_srgb,var(--accent)_40%,transparent)]"
        />
      </label>

      <label className="block">
        <span className="type-footnote text-text-secondary">Your review</span>
        <div className="mt-2">
          <Textarea value={body} maxLength={2000} onChange={(event) => setBody(event.target.value)} placeholder="What stood out?" aria-label="Your review" />
        </div>
        <span className="type-footnote text-text-secondary block text-right mt-1">{body.length}/2000</span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={busy}>{existingReview && editable ? "Update review" : "Submit review"}</Button>
        {onDone ? <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button> : null}
      </div>
    </form>
  );
}
