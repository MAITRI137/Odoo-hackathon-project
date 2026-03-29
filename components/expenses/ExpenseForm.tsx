"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useSWRConfig } from "swr";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type {
  CountryCurrencyOption,
  OcrExtractionResult
} from "@/types";
import {
  APP_ROUTES,
  EXPENSE_CATEGORIES
} from "@/lib/constants";
import { expenseDraftSchema } from "@/lib/validators";
import {
  buildExpenseReceiptUrl,
  formatCurrencyValue,
  formatInputDate,
  getReceiptMimeType,
  cn
} from "@/lib/utils";
import { useAppSession } from "@/components/providers/SessionContextProvider";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { OCRUpload } from "@/components/expenses/OCRUpload";
import { ReceiptPreviewPanel } from "@/components/expenses/ReceiptPreviewPanel";

const expenseClientSchema = z.object({
  description: expenseDraftSchema.shape.description,
  category: expenseDraftSchema.shape.category,
  amount: expenseDraftSchema.shape.amount,
  currency: expenseDraftSchema.shape.currency,
  date: z.string().min(1, "Expense date is required"),
  remarks: z.string().nullable().optional(),
  receiptUrl: z.string().nullable().optional()
});

type ExpenseFormValues = z.infer<typeof expenseClientSchema>;

type RatesResponse = {
  payload: {
    base: string;
    rates: Record<string, number>;
  };
};

type ExpenseFormProps = {
  mode: "create" | "edit";
  expenseId?: string;
  initialValues?: {
    description: string;
    category: (typeof EXPENSE_CATEGORIES)[number];
    amount: number;
    currency: string;
    date: string;
    remarks: string | null;
    receiptUrl: string | null;
  };
};

type LocalReceiptPreview = {
  url: string;
  mimeType: string;
  name: string;
};

export function ExpenseForm({
  mode,
  expenseId,
  initialValues
}: ExpenseFormProps) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { user } = useAppSession();
  const { showToast } = useToast();
  const [highlightedFields, setHighlightedFields] = useState<string[]>([]);
  const [ocrMessage, setOcrMessage] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<"draft" | "submit" | null>(null);
  const [localReceiptPreview, setLocalReceiptPreview] = useState<LocalReceiptPreview | null>(null);

  const { data: countries } = useSWR<{ countries: CountryCurrencyOption[] }>("/api/countries");
  const { data: rates } = useSWR<RatesResponse>(
    user ? `/api/currencies?base=${user.companyCurrency}` : null
  );

  const currencyOptions = useMemo(() => {
    const map = new Map<string, CountryCurrencyOption>();
    (countries?.countries ?? []).forEach((country) => {
      if (!map.has(country.currencyCode)) {
        map.set(country.currencyCode, country);
      }
    });
    return Array.from(map.values()).sort((left, right) =>
      left.currencyCode.localeCompare(right.currencyCode)
    );
  }, [countries?.countries]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseClientSchema),
    defaultValues: {
      description: initialValues?.description ?? "",
      category: initialValues?.category ?? "MISCELLANEOUS",
      amount: initialValues?.amount ?? 0,
      currency: initialValues?.currency ?? user?.companyCurrency ?? "USD",
      date: initialValues?.date ? formatInputDate(initialValues.date) : formatInputDate(new Date()),
      remarks: initialValues?.remarks ?? "",
      receiptUrl: initialValues?.receiptUrl ?? null
    }
  });

  const amount = Number(watch("amount") || 0);
  const currency = watch("currency");
  const receiptUrl = watch("receiptUrl");

  const preview = useMemo(() => {
    if (!user) {
      return null;
    }

    if (currency === user.companyCurrency) {
      return {
        convertedAmount: amount,
        warning: null as string | null
      };
    }

    const rateFromBase = rates?.payload.rates?.[currency];
    if (!rateFromBase || !Number.isFinite(amount)) {
      return {
        convertedAmount: amount,
        warning: "Live conversion is unavailable right now."
      };
    }

    return {
      convertedAmount: Number((amount / rateFromBase).toFixed(2)),
      warning: null as string | null
    };
  }, [amount, currency, rates?.payload.rates, user]);

  useEffect(() => {
    if (!highlightedFields.length) {
      return undefined;
    }

    const timeout = window.setTimeout(() => setHighlightedFields([]), 2500);
    return () => window.clearTimeout(timeout);
  }, [highlightedFields]);

  useEffect(() => {
    return () => {
      if (localReceiptPreview?.url.startsWith("blob:")) {
        URL.revokeObjectURL(localReceiptPreview.url);
      }
    };
  }, [localReceiptPreview]);

  if (!user) {
    return null;
  }

  const categoryOptions = EXPENSE_CATEGORIES.map((category) => ({
    label: category.replace(/_/g, " "),
    value: category
  }));

  const handleOcr = (result: OcrExtractionResult) => {
    setOcrMessage(result.message);
    setValue("receiptUrl", result.receiptUrl ?? null);
    const nextHighlighted: string[] = [];

    if (result.fields.amount) {
      setValue("amount", result.fields.amount, { shouldValidate: true });
      nextHighlighted.push("amount");
    }
    if (result.fields.currency) {
      setValue("currency", result.fields.currency, { shouldValidate: true });
      nextHighlighted.push("currency");
    }
    if (result.fields.date) {
      setValue("date", result.fields.date, { shouldValidate: true });
      nextHighlighted.push("date");
    }
    if (result.fields.category) {
      setValue("category", result.fields.category, { shouldValidate: true });
      nextHighlighted.push("category");
    }

    setHighlightedFields(nextHighlighted);
    showToast({
      title: result.success ? "Receipt processed" : "OCR finished with manual follow-up",
      description: result.message,
      tone: result.success ? "success" : "warning"
    });
  };

  const handleFileSelected = (file: File) => {
    setLocalReceiptPreview((current) => {
      if (current?.url.startsWith("blob:")) {
        URL.revokeObjectURL(current.url);
      }

      return {
        url: URL.createObjectURL(file),
        mimeType: file.type,
        name: file.name
      };
    });
  };

  const persistExpense = async (action: "draft" | "submit", values: ExpenseFormValues) => {
    setSubmittingAction(action);
    const endpoint = mode === "edit" ? `/api/expenses/${expenseId}` : "/api/expenses";
    const method = mode === "edit" ? "PATCH" : "POST";

    const response = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...values,
        date: new Date(values.date),
        amount: Number(values.amount),
        remarks: values.remarks || null
      })
    });

    const result = (await response.json()) as {
      message: string;
      expenseId?: string;
      conversionWarning?: string | null;
    };

    if (!response.ok) {
      showToast({
        title: action === "draft" ? "Could not save draft" : "Could not save expense",
        description: result.message,
        tone: "error"
      });
      setSubmittingAction(null);
      return;
    }

    const savedExpenseId = expenseId ?? result.expenseId;

    if (action === "submit" && savedExpenseId) {
      const submitResponse = await fetch(`/api/expenses/${savedExpenseId}/submit`, {
        method: "POST"
      });
      const submitResult = (await submitResponse.json()) as { message: string };

      if (!submitResponse.ok) {
        showToast({
          title: "Submission failed",
          description: submitResult.message,
          tone: "error"
        });
        setSubmittingAction(null);
        return;
      }

      showToast({
        title: "Expense submitted",
        description: "The approval workflow has started.",
        tone: "success"
      });
      await Promise.all([mutate("/api/expenses"), mutate("/api/dashboard/summary")]);
      router.push(`${APP_ROUTES.expenses}/${savedExpenseId}`);
      router.refresh();
      return;
    }

    showToast({
      title: "Draft saved",
      description: result.conversionWarning ?? "Your expense draft was saved successfully.",
      tone: result.conversionWarning ? "warning" : "success"
    });

    if (savedExpenseId) {
      await Promise.all([mutate("/api/expenses"), mutate("/api/dashboard/summary")]);
      router.push(`${APP_ROUTES.expenses}/${savedExpenseId}`);
      router.refresh();
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    await persistExpense(submittingAction ?? "draft", values);
  });

  const highlightClass = (fieldName: string) =>
    highlightedFields.includes(fieldName) ? "animate-pulseSoft rounded-control" : "";

  const previewSource =
    localReceiptPreview?.url ??
    (receiptUrl && expenseId ? buildExpenseReceiptUrl(expenseId) : receiptUrl);
  const previewMimeType =
    localReceiptPreview?.mimeType ??
    getReceiptMimeType(receiptUrl);

  return (
    <Card
      title={mode === "create" ? "New Expense" : "Edit Draft Expense"}
      subtitle="Capture the receipt, review OCR suggestions, and submit when everything looks right."
    >
      <form className="space-y-6" onSubmit={onSubmit}>
        <OCRUpload onExtracted={handleOcr} onFileSelected={handleFileSelected} />
        {ocrMessage ? (
          <div className="rounded-control border border-amber-200 bg-amber-50 px-4 py-3 text-body text-amber-800">
            {ocrMessage}
          </div>
        ) : null}

        <div
          className={cn(
            "grid gap-6",
            previewSource ? "xl:grid-cols-[minmax(0,calc(1.618*1fr))_minmax(320px,1fr)]" : ""
          )}
        >
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className={highlightClass("description")}>
                <Input
                  label="Description"
                  placeholder="Team lunch at Orchid Cafe"
                  error={errors.description?.message}
                  {...register("description")}
                />
              </div>
              <div className={highlightClass("category")}>
                <Select
                  label="Category"
                  value={watch("category")}
                  onChange={(value) =>
                    setValue("category", value as ExpenseFormValues["category"], {
                      shouldValidate: true
                    })
                  }
                  options={categoryOptions}
                  error={errors.category?.message}
                />
              </div>
              <div className={highlightClass("amount")}>
                <Input
                  label="Total Amount"
                  type="number"
                  min="0"
                  step="0.01"
                  error={errors.amount?.message}
                  {...register("amount", {
                    valueAsNumber: true
                  })}
                />
              </div>
              <div className={highlightClass("currency")}>
                <Select
                  label="Currency"
                  value={currency}
                  onChange={(value) => setValue("currency", value, { shouldValidate: true })}
                  options={currencyOptions.map((option) => ({
                    label: `${option.currencyCode} - ${option.currencyName}`,
                    value: option.currencyCode,
                    description: option.currencySymbol
                  }))}
                  error={errors.currency?.message}
                />
              </div>
              <div className={highlightClass("date")}>
                <Input
                  label="Expense Date"
                  type="date"
                  error={errors.date?.message}
                  {...register("date")}
                />
              </div>
              <Input label="Paid By" value={user.name} readOnly />
            </div>

            <div className="rounded-card border border-brand-line bg-brand-rowAlt p-4">
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                Live Currency Preview
              </p>
              <p className="mt-2 text-body text-brand-text">
                {formatCurrencyValue(amount || 0, currency || user.companyCurrency)} ={" "}
                {formatCurrencyValue(preview?.convertedAmount ?? amount, user.companyCurrency)}
              </p>
              {preview?.warning ? (
                <p className="mt-2 text-caption text-brand-warning">{preview.warning}</p>
              ) : null}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-brand-text">Remarks</span>
              <textarea
                rows={4}
                className={cn(
                  "rounded-control border border-brand-line bg-white px-3 py-3 text-body outline-none transition focus:ring-2 focus:ring-brand-primary/25",
                  errors.remarks ? "border-brand-error" : undefined
                )}
                placeholder="Optional notes for approvers"
                {...register("remarks")}
              />
            </label>
          </div>

          {previewSource ? (
            <ReceiptPreviewPanel
              src={previewSource}
              mimeType={previewMimeType}
              title={localReceiptPreview?.name ?? "Uploaded receipt"}
              hint="Keep the receipt visible while reviewing OCR suggestions so you can correct anything immediately."
              className="xl:sticky xl:top-28"
            />
          ) : null}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            variant="secondary"
            loading={isSubmitting && submittingAction === "draft"}
            onClick={() => setSubmittingAction("draft")}
          >
            Save as Draft
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting && submittingAction === "submit"}
            onClick={() => setSubmittingAction("submit")}
          >
            Submit
          </Button>
        </div>
      </form>
    </Card>
  );
}
