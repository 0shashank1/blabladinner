"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { login } from "@/lib/auth/client";
import { parseProblem } from "@/lib/api/problem";
import Link from "next/link";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type Values = z.infer<typeof schema>;

export function LoginForm() {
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
          await login(values);
          router.push(next);
          router.refresh();
        } catch (e) {
          const p = parseProblem(e);
          const code = p.code;
          if (code === "IAM.AccountLocked") setFormError("Too many attempts. Try again in 15 minutes.");
          else if (code === "IAM.Suspended") setFormError("This account is suspended.");
          else if (p.fieldErrors?.["Auth.InvalidCredentials"]?.length) setFormError("That email or password is incorrect.");
          else setFormError(p.title || "Unable to log in.");
        }
      })}
    >
      <Field label="Email" type="email" autoComplete="email" {...register("email")} error={errors.email?.message} />
      <Field label="Password" type="password" autoComplete="current-password" {...register("password")} error={errors.password?.message} />
      {formError ? <p role="status" className="type-subhead text-danger">{formError}</p> : null}
      <Button type="submit" className="w-full" loading={isSubmitting}>Log in</Button>
      <p className="type-subhead text-text-secondary text-center">
        No account yet? <Link href={`/register?next=${encodeURIComponent(next)}`} className="text-link underline underline-offset-2">Sign up</Link>
      </p>
    </form>
  );
}
