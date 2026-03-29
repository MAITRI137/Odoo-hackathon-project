import { z } from "zod";

import {
  APPROVAL_DECISIONS,
  EXPENSE_CATEGORIES,
  MAX_APPROVAL_PERCENTAGE,
  MIN_APPROVAL_PERCENTAGE,
  PASSWORD_MIN_LENGTH,
  USER_ASSIGNABLE_ROLES
} from "@/lib/constants";
import { isPublicEmailDomain } from "@/lib/utils";

const nonFutureDate = z.coerce.date().refine((value) => value <= new Date(), {
  message: "Expense date cannot be in the future"
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required"),
    email: z.string().trim().email("Enter a valid email address"),
    companyName: z.string().trim().min(2, "Company name is required").optional().or(z.literal("")),
    password: z.string().min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`),
    confirmPassword: z.string().min(PASSWORD_MIN_LENGTH, "Confirm your password"),
    country: z.string().trim().min(2, "Country is required")
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match"
      });
    }

    if (isPublicEmailDomain(value.email) && !value.companyName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["companyName"],
        message: "Enter your company name when using a personal email address"
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required")
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address")
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Enter a valid email address"),
  role: z.enum(USER_ASSIGNABLE_ROLES),
  managerId: z.string().trim().nullable().optional()
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  role: z.enum(USER_ASSIGNABLE_ROLES),
  managerId: z.string().trim().nullable().optional()
});

export const approvalRuleApproverInputSchema = z.object({
  approverId: z.string().trim().min(1, "Approver is required"),
  sequence: z.number().int().positive(),
  isRequired: z.boolean().default(false)
});

export const approvalRuleSchema = z
  .object({
    name: z.string().trim().min(2, "Rule name is required"),
    description: z.string().trim().optional().nullable(),
    isManagerApprover: z.boolean().default(false),
    isSequential: z.boolean().default(true),
    minimumApprovalPercentage: z
      .union([z.number().int().min(MIN_APPROVAL_PERCENTAGE).max(MAX_APPROVAL_PERCENTAGE), z.null()])
      .optional()
      .transform((value) => value ?? null),
    approvers: z.array(approvalRuleApproverInputSchema).min(1, "At least one approver is required")
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    value.approvers.forEach((approver, index) => {
      if (seen.has(approver.approverId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["approvers", index, "approverId"],
          message: "Approvers cannot be duplicated"
        });
      }
      seen.add(approver.approverId);
    });
  });

export const expenseDraftSchema = z.object({
  description: z.string().trim().min(2, "Description is required"),
  category: z.enum(EXPENSE_CATEGORIES),
  amount: z.number().positive("Amount must be greater than zero"),
  currency: z.string().trim().min(3, "Currency is required").max(3, "Currency must be an ISO code"),
  date: nonFutureDate,
  remarks: z.string().trim().optional().nullable(),
  receiptUrl: z.string().trim().optional().nullable()
});

export const approvalDecisionSchema = z.object({
  decision: z.enum(APPROVAL_DECISIONS),
  comments: z.string().trim().optional().nullable()
});

export const adminOverrideSchema = approvalDecisionSchema.extend({
  comments: z.string().trim().min(2, "Comments are required for an override")
});

export const profilePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`),
    confirmPassword: z.string().min(PASSWORD_MIN_LENGTH, "Confirm your password")
  })
  .superRefine((value, ctx) => {
    if (value.newPassword !== value.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match"
      });
    }
  });
