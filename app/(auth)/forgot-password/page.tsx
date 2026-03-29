"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { APP_NAME, APP_ROUTES } from "@/lib/constants";
import { forgotPasswordSchema } from "@/lib/validators";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type ForgotPasswordValues = {
  email: string;
};

type ForgotPasswordResponse = {
  message: string;
  temporaryPassword?: string;
};

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema)
  });

  const onSubmit = handleSubmit(async (values) => {
    const response = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(values)
    });
    const result = (await response.json()) as ForgotPasswordResponse;

    if (!response.ok) {
      showToast({
        title: "Reset failed",
        description: result.message,
        tone: "error"
      });
      return;
    }

    setTemporaryPassword(result.temporaryPassword ?? null);
    showToast({
      title: result.temporaryPassword ? "Password generated" : "Password sent",
      description: result.temporaryPassword
        ? `Email delivery is unavailable. Temporary password: ${result.temporaryPassword}`
        : result.message,
      tone: "success"
    });
    reset();
  });

  return (
    <main className="page-shell flex min-h-screen items-center justify-center px-4 py-10">
      <div className="content-shell grid w-full max-w-5xl gap-6 lg:grid-cols-[1.618fr_1fr]">
        <section className="page-hero hidden min-h-[420px] p-8 lg:flex lg:flex-col lg:justify-between">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.22em] text-brand-accent">
              {APP_NAME}
            </p>
            <h1 className="mt-4 max-w-xl text-[34px] font-bold leading-[1.15] text-brand-text">
              Recover access quickly without losing the approval trail.
            </h1>
            <p className="mt-4 max-w-lg text-body text-brand-muted">
              Generate a temporary password, sign in again, and update your credentials from the secure profile page.
            </p>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Security Flow</p>
            <p className="mt-2 text-heading-md text-brand-text">Temporary password generation with optional real email delivery</p>
          </div>
        </section>

        <div className="auth-panel w-full max-w-md justify-self-end p-8">
        <div className="mb-8">
          <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
            {APP_NAME}
          </p>
          <h1 className="text-heading-xl text-brand-text">Reset your password</h1>
          <p className="mt-2 text-body text-brand-muted">
            We&apos;ll generate a new temporary password and email it to you.
          </p>
        </div>
        <form className="space-y-4" onSubmit={onSubmit}>
          <Input
            label="Email"
            type="email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <Button type="submit" className="w-full" loading={isSubmitting}>
            Send New Password
          </Button>
        </form>
        {temporaryPassword ? (
          <div className="mt-4 rounded-card border border-brand-warning/30 bg-brand-warning/10 p-4 text-body text-brand-text">
            <p className="font-semibold text-brand-warning">Temporary password</p>
            <p className="mt-1 font-mono">{temporaryPassword}</p>
            <p className="mt-2 text-brand-muted">
              Use this password to sign in, then change it from your profile.
            </p>
          </div>
        ) : null}
        <div className="mt-6 text-body">
          <Link href={APP_ROUTES.login} className="text-brand-accent hover:underline">
            Back to login
          </Link>
        </div>
        </div>
      </div>
    </main>
  );
}
