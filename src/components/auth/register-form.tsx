"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { register as registerUser } from "@/lib/auth/client";
import { parseProblem } from "@/lib/api/problem";

const schema = z.object({
  firstName: z.string().min(1, "Enter your first name.").max(24),
  lastName: z.string().min(1, "Enter your last name.").max(24),
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters.").regex(/[A-Za-z]/, "Include a letter.").regex(/\d/, "Include a number."),
});

type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();
  const search = useSearchParams();
  const rawNext = search.get("next");
  const next = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/bookings";
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        try {
          await registerUser(values);
          router.push(next);
          router.refresh();
        } catch (e) {
          const p = parseProblem(e);
          if (p.code === "IAM.DuplicateEmail") setFormError("That email already has an account.");
          else setFormError(p.title || "Unable to create account.");
        }
      })}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="First name" autoComplete="given-name" {...register("firstName")} error={errors.firstName?.message} />
        <Field label="Last name" autoComplete="family-name" {...register("lastName")} error={errors.lastName?.message} />
      </div>
      <Field label="Email" type="email" autoComplete="email" {...register("email")} error={errors.email?.message} />
      <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." {...register("password")} error={errors.password?.message} />
      {formError ? <p role="status" className="type-subhead text-danger">{formError}</p> : null}
      <Button type="submit" className="w-full" loading={isSubmitting}>Create account</Button>
      <p className="type-subhead text-text-secondary text-center">
        Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-link underline underline-offset-2">Log in</Link>
      </p>
    </form>
  );
}
