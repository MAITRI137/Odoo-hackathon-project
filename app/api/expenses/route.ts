import { ExpenseStatus } from "@prisma/client";

import { db } from "@/lib/db";
import { requireRole, requireSession } from "@/lib/auth-helpers";
import { convertAmountToCompanyCurrency } from "@/lib/currencyService";
import { handleApiError, jsonOk } from "@/lib/http";
import { expenseDraftSchema } from "@/lib/validators";

export async function GET() {
  try {
    const session = await requireSession();

    const where =
      session.user.role === "ADMIN"
        ? {
            employee: {
              companyId: session.user.companyId
            }
          }
        : session.user.role === "MANAGER"
          ? {
              employee: {
                companyId: session.user.companyId,
                managerId: session.user.id
              }
            }
          : {
              employeeId: session.user.id
            };

    const expenses = await db.expense.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return jsonOk({ expenses });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(["EMPLOYEE"]);
    const body = await request.json();
    const parsed = expenseDraftSchema.parse({
      ...body,
      amount: Number(body.amount)
    });

    const employee = await db.user.findFirst({
      where: {
        id: session.user.id,
        companyId: session.user.companyId
      },
      include: {
        company: true
      }
    });

    if (!employee) {
      return jsonOk({ message: "Employee not found" }, 404);
    }

    const conversion = await convertAmountToCompanyCurrency(
      parsed.amount,
      parsed.currency,
      employee.company.currency
    );

    const expense = await db.expense.create({
      data: {
        employeeId: employee.id,
        title: parsed.description,
        description: parsed.description,
        category: parsed.category,
        date: parsed.date,
        amount: parsed.amount,
        currency: parsed.currency.toUpperCase(),
        amountInCompanyCurrency: conversion.convertedAmount,
        exchangeRate: conversion.exchangeRate,
        receiptUrl: parsed.receiptUrl ?? null,
        status: ExpenseStatus.DRAFT,
        remarks: parsed.remarks ?? null
      }
    });

    return jsonOk(
      {
        message: "Expense saved as draft",
        expenseId: expense.id,
        conversionWarning: conversion.warning
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
