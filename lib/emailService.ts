import "server-only";

import nodemailer from "nodemailer";

import { APP_NAME } from "@/lib/constants";
import { env } from "@/lib/env";
import { buildAppLink, formatCurrencyValue } from "@/lib/utils";

const transporter =
  env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS && env.SMTP_FROM
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS
        }
      })
    : null;

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
};

function buildTemplate(title: string, body: string) {
  return `
    <div style="font-family: Inter, Arial, sans-serif; background:#F3F3F3; padding:24px; color:#1C1C1C;">
      <div style="max-width:640px; margin:0 auto; background:#FFFFFF; border-radius:12px; box-shadow:0 1px 3px rgba(0,0,0,0.1); overflow:hidden;">
        <div style="background:#714B67; color:#FFFFFF; padding:18px 24px; font-size:22px; font-weight:700;">${APP_NAME}</div>
        <div style="padding:24px;">
          <h1 style="margin:0 0 12px; font-size:20px; line-height:28px;">${title}</h1>
          <div style="font-size:14px; line-height:22px; color:#1C1C1C;">${body}</div>
        </div>
      </div>
    </div>
  `;
}

export async function sendEmail({ to, subject, html }: SendEmailInput) {
  if (!transporter || !env.SMTP_FROM) {
    return false;
  }

  try {
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      html
    });

    return true;
  } catch (error) {
    console.error("Failed to send ExpenseFlow email", error);
    return false;
  }
}

export async function sendAccountEmail(email: string, password: string) {
  const body = `
    <p>Your ExpenseFlow account is ready.</p>
    <p><strong>Login email:</strong> ${email}<br /><strong>Temporary password:</strong> ${password}</p>
    <p>Please sign in and update your password from your profile page.</p>
    <p><a href="${buildAppLink("/login")}" style="color:#017E84;">Open ExpenseFlow</a></p>
  `;

  return sendEmail({
    to: email,
    subject: "Your ExpenseFlow Account",
    html: buildTemplate("Welcome to ExpenseFlow", body)
  });
}

export async function sendForgotPasswordEmail(email: string, password: string) {
  const body = `
    <p>We generated a new password for your ExpenseFlow account.</p>
    <p><strong>New password:</strong> ${password}</p>
    <p>Sign in using the password above, then change it from your profile.</p>
    <p><a href="${buildAppLink("/login")}" style="color:#017E84;">Sign in now</a></p>
  `;

  return sendEmail({
    to: email,
    subject: "ExpenseFlow Password Reset",
    html: buildTemplate("Password Reset", body)
  });
}

export async function sendApprovalRequestEmail(input: {
  approverEmail: string;
  approverName: string;
  employeeName: string;
  expenseTitle: string;
  amount: number;
  currency: string;
  companyCurrencyAmount: number;
  companyCurrency: string;
}) {
  const body = `
    <p>Hi ${input.approverName},</p>
    <p>A new expense approval request requires your attention.</p>
    <p>
      <strong>Employee:</strong> ${input.employeeName}<br />
      <strong>Expense:</strong> ${input.expenseTitle}<br />
      <strong>Submitted Amount:</strong> ${formatCurrencyValue(input.amount, input.currency)}<br />
      <strong>Company Amount:</strong> ${formatCurrencyValue(input.companyCurrencyAmount, input.companyCurrency)}
    </p>
    <p><a href="${buildAppLink("/manager/approvals")}" style="color:#017E84;">Review the request</a></p>
  `;

  return sendEmail({
    to: input.approverEmail,
    subject: "Action Required: Expense Approval Request",
    html: buildTemplate("Expense Approval Needed", body)
  });
}

export async function sendExpenseOutcomeEmail(input: {
  employeeEmail: string;
  employeeName: string;
  decision: "APPROVED" | "REJECTED";
  expenseTitle: string;
  comments?: string | null;
}) {
  const body = `
    <p>Hi ${input.employeeName},</p>
    <p>Your expense <strong>${input.expenseTitle}</strong> has been <strong>${input.decision.toLowerCase()}</strong>.</p>
    ${
      input.comments
        ? `<p><strong>Comments:</strong><br />${input.comments}</p>`
        : "<p>No additional comments were provided.</p>"
    }
    <p><a href="${buildAppLink("/employee/expenses")}" style="color:#017E84;">View your expenses</a></p>
  `;

  return sendEmail({
    to: input.employeeEmail,
    subject: `ExpenseFlow Expense ${input.decision === "APPROVED" ? "Approved" : "Rejected"}`,
    html: buildTemplate("Expense Update", body)
  });
}
