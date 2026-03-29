"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { CountryCurrencyOption } from "@/types";
import { APP_NAME, APP_ROUTES } from "@/lib/constants";
import { registerSchema } from "@/lib/validators";
import { isPublicEmailDomain } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type SignupFormValues = {
  fullName: string;
  email: string;
  companyName?: string;
  password: string;
  confirmPassword: string;
  country: string;
};

export default function SignupPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { data, isLoading } = useSWR<{ countries: CountryCurrencyOption[] }>("/api/countries");
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<SignupFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      country: "",
      companyName: ""
    }
  });

  const email = watch("email");
  const requiresCompanyName = isPublicEmailDomain(email ?? "");

  useEffect(() => {
    if (!requiresCompanyName) {
      setValue("companyName", "", { shouldValidate: false, shouldDirty: false });
    }
  }, [requiresCompanyName, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(values)
    });

    const result = (await response.json()) as {
      message: string;
      fieldErrors?: Record<string, string[]>;
    };

    if (!response.ok) {
      showToast({
        title: "Sign up failed",
        description: result.message,
        tone: "error"
      });
      return;
    }

    showToast({
      title: "Account created",
      description: "Sign in with the credentials you just created.",
      tone: "success"
    });
    router.push(APP_ROUTES.login);
  });

  return (
    <main className="page-shell flex min-h-screen items-center justify-center px-4 py-10">
      <div className="content-shell grid w-full max-w-6xl gap-6 xl:grid-cols-[1fr_1.618fr]">
        <section className="page-hero hidden min-h-[520px] p-8 xl:flex xl:flex-col xl:justify-between">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.22em] text-brand-accent">
              Company Setup
            </p>
            <h1 className="mt-4 max-w-xl text-[34px] font-bold leading-[1.15] text-brand-text">
              Start with the right country, currency, and approval-ready structure from day one.
            </h1>
            <p className="mt-4 max-w-lg text-body text-brand-muted">
              The selected country determines your default reimbursement currency and gives every new workspace a strong operational baseline.
            </p>
          </div>
          <div className="space-y-4">
            <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Auto-Provisioned</p>
              <p className="mt-2 text-heading-md text-brand-text">Company + admin account on first signup</p>
            </div>
            <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Ready For</p>
              <p className="mt-2 text-heading-md text-brand-text">Multi-level approvals and global currency submissions</p>
            </div>
          </div>
        </section>

        <div className="auth-panel w-full max-w-2xl justify-self-end p-8">
        <div className="mb-8">
          <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
            {APP_NAME}
          </p>
          <h1 className="mt-2 text-heading-xl text-brand-text">Create your company workspace</h1>
          <p className="mt-2 text-body text-brand-muted">
            Your selected country defines the default company currency for reimbursements.
          </p>
        </div>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
          <Input
            label="Full Name"
            placeholder="Sarah Johnson"
            error={errors.fullName?.message}
            {...register("fullName")}
          />
          <Input
            label="Email"
            type="email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register("email")}
          />
          {requiresCompanyName ? (
            <div className="md:col-span-2">
              <Input
                label="Company Name"
                placeholder="Acme Corp"
                hint="Using a personal email? Enter your company name manually."
                error={errors.companyName?.message}
                {...register("companyName")}
              />
            </div>
          ) : null}
          <Input
            label="Password"
            type="password"
            placeholder="Minimum 8 characters"
            error={errors.password?.message}
            {...register("password")}
          />
          <Input
            label="Confirm Password"
            type="password"
            placeholder="Repeat your password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
          <div className="md:col-span-2">
            <Select
              label="Country"
              placeholder={isLoading ? "Loading countries..." : "Select a country"}
              value={watch("country")}
              onChange={(value) => setValue("country", value, { shouldValidate: true })}
              options={(data?.countries ?? []).map((country) => ({
                label: country.country,
                value: country.country,
                description: `${country.currencyCode} ${country.currencySymbol}`
              }))}
              error={errors.country?.message}
              disabled={isLoading}
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" className="w-full" loading={isSubmitting}>
              Create Account
            </Button>
          </div>
        </form>
        <div className="mt-6 text-body">
          <Link href={APP_ROUTES.login} className="text-brand-accent hover:underline">
            Already have an account? Login
          </Link>
        </div>
        </div>
      </div>
    </main>
  );
}
