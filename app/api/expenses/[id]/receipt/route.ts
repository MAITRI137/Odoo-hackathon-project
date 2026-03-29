import { readFile } from "fs/promises";
import path from "path";

import { env } from "@/lib/env";
import { requireSession } from "@/lib/auth-helpers";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { handleApiError } from "@/lib/http";
import { db } from "@/lib/db";

type RouteContext = {
  params: {
    id: string;
  };
};

function getContentTypeFromPath(receiptPath: string) {
  const extension = path.extname(receiptPath).toLowerCase();

  switch (extension) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".pdf":
      return "application/pdf";
    default:
      return "application/octet-stream";
  }
}

function resolveReceiptFilePath(storedReceiptPath: string) {
  const uploadRoot = path.resolve(env.UPLOAD_DIR);
  const normalizedStoredPath = storedReceiptPath.startsWith("/uploads/")
    ? storedReceiptPath.replace(/^\/uploads\//, "")
    : storedReceiptPath.replace(/^\/+/, "");
  const resolvedPath = path.resolve(uploadRoot, normalizedStoredPath);

  if (!resolvedPath.startsWith(uploadRoot)) {
    throw new ForbiddenError("Receipt path is invalid");
  }

  return resolvedPath;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession();

    const expense = await db.expense.findUnique({
      where: { id: context.params.id },
      select: {
        id: true,
        employeeId: true,
        receiptUrl: true,
        employee: {
          select: {
            companyId: true,
            managerId: true
          }
        },
        approvalRequests: {
          select: {
            approverId: true
          }
        }
      }
    });

    if (!expense?.receiptUrl) {
      throw new NotFoundError("Receipt not found");
    }

    const canView =
      session.user.role === "ADMIN"
        ? expense.employee.companyId === session.user.companyId
        : session.user.role === "MANAGER"
          ? expense.employee.companyId === session.user.companyId &&
            (expense.employee.managerId === session.user.id ||
              expense.approvalRequests.some(
                (requestRecord) => requestRecord.approverId === session.user.id
              ))
          : expense.employeeId === session.user.id;

    if (!canView) {
      throw new ForbiddenError();
    }

    const filePath = resolveReceiptFilePath(expense.receiptUrl);
    const fileBuffer = await readFile(filePath);

    return new Response(fileBuffer, {
      headers: {
        "Content-Type": getContentTypeFromPath(expense.receiptUrl),
        "Cache-Control": "private, max-age=300",
        "Content-Disposition": `inline; filename="${path.basename(expense.receiptUrl)}"`,
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
