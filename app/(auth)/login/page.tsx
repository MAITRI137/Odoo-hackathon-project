"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";

import { APP_NAME, APP_ROUTES } from "@/lib/constants";
import { loginSchema } from "@/lib/validators";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema)
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false
    });

    if (result?.error) {
      showToast({
        title: "Login failed",
        description: "Check your email and password, then try again.",
        tone: "error"
      });
      return;
    }

    router.push(APP_ROUTES.dashboard);
    router.refresh();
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
              Professional reimbursement workflows without the usual manual chaos.
            </h1>
            <p className="mt-4 max-w-lg text-body text-brand-muted">
              Bring expense capture, approvals, audit history, and currency normalization into a cleaner operational rhythm.
            </p>
          </div>
          <div className="golden-grid">
            <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Designed For</p>
              <p className="mt-2 text-heading-md text-brand-text">Employees, managers, and admins</p>
            </div>
            <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Core Value</p>
              <p className="mt-2 text-heading-md text-brand-text">Traceable approvals with OCR-assisted expense capture</p>
            </div>
          </div>
        </section>

        <div className="auth-panel w-full max-w-md justify-self-end p-8">
        <div className="mb-8">
          <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
            {APP_NAME}
          </p>
          <h1 className="mt-2 text-heading-xl text-brand-text">Sign in to your workspace</h1>
          <p className="mt-2 text-body text-brand-muted">
            Track expenses, approvals, and reimbursement progress in one place.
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
          <Input
            label="Password"
            type="password"
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Button type="submit" className="w-full" loading={isSubmitting}>
            Login
          </Button>
        </form>
        <div className="mt-6 flex items-center justify-between text-body">
          <Link href={APP_ROUTES.signup} className="text-brand-accent hover:underline">
            Don&apos;t have an account? Sign up
          </Link>
          <Link href={APP_ROUTES.forgotPassword} className="text-brand-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        </div>
      </div>
    </main>
  );
}
