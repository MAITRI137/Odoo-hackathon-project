import { type ClassValue, clsx } from "clsx";
import { format, isValid } from "date-fns";
import { randomBytes } from "crypto";
import { twMerge } from "tailwind-merge";

import {
  COMMON_PUBLIC_EMAIL_DOMAINS,
  PASSWORD_LENGTH
} from "@/lib/constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrencyValue(
  amount: number,
  currency: string,
  locale = "en-IN"
) {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatDateLabel(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  return isValid(value) ? format(value, "dd MMM yyyy") : "";
}

export function formatDateTimeLabel(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  return isValid(value) ? format(value, "HH:mm, do MMM yyyy") : "";
}

export function formatInputDate(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  return isValid(value) ? format(value, "yyyy-MM-dd") : "";
}

export function generateRandomPassword(length = PASSWORD_LENGTH) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = randomBytes(length * 2);
  let password = "";

  for (const byte of bytes) {
    password += alphabet[byte % alphabet.length];
    if (password.length === length) {
      break;
    }
  }

  return password;
}

export function getEmailDomain(email: string) {
  return email.toLowerCase().split("@")[1] ?? "";
}

export function isPublicEmailDomain(email: string) {
  const domain = getEmailDomain(email);
  return COMMON_PUBLIC_EMAIL_DOMAINS.includes(
    domain as (typeof COMMON_PUBLIC_EMAIL_DOMAINS)[number]
  );
}

export function deriveCompanyName(fullName: string, email: string) {
  const [localPart, domain] = email.toLowerCase().split("@");
  const domainRoot = domain?.split(".")[0] ?? "";

  if (domain && !isPublicEmailDomain(email)) {
    return toTitleCase(domainRoot.replace(/[-_]+/g, " "));
  }

  const firstName = fullName.trim().split(/\s+/)[0] ?? localPart;
  return `${toTitleCase(firstName)} Workspace`;
}

export function toTitleCase(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(" ");
}

export function slugifyFileName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildExpenseReceiptUrl(expenseId: string) {
  return `/api/expenses/${expenseId}/receipt`;
}

export function getReceiptMimeType(receiptUrl: string | null | undefined) {
  if (!receiptUrl) {
    return null;
  }

  const extension = receiptUrl.split("?")[0]?.split(".").pop()?.toLowerCase();

  switch (extension) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "pdf":
      return "application/pdf";
    default:
      return null;
  }
}

export function buildAppLink(path: string) {
  const configuredBase = process.env.NEXTAUTH_URL?.trim();
  const base = configuredBase || "http://localhost:3000";
  return new URL(path, base).toString();
}
