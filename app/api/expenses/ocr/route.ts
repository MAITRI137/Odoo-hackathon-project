import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

import { env } from "@/lib/env";
import {
  FILE_UPLOAD_MAX_SIZE_BYTES,
  RECEIPT_ALLOWED_MIME_TYPES
} from "@/lib/constants";
import { requireSession } from "@/lib/auth-helpers";
import { handleApiError, jsonOk } from "@/lib/http";
import { slugifyFileName } from "@/lib/utils";
import { runReceiptOcr } from "@/lib/ocrService";

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf"
};

function buildStructuredReceiptPath(
  companyId: string,
  employeeId: string,
  originalName: string,
  mimeType: string
) {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const extension =
    path.extname(originalName).toLowerCase() || MIME_TO_EXTENSION[mimeType] || "";
  const baseName = path.basename(originalName, path.extname(originalName));
  const safeBaseName = slugifyFileName(baseName).slice(0, 48) || "receipt";
  const fileName = `${Date.now()}-${safeBaseName}-${randomUUID()}${extension}`;

  return path.posix.join(companyId, employeeId, year, month, fileName);
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonOk(
        {
          message: "Receipt file is required",
          fieldErrors: {
            file: ["Receipt file is required"]
          }
        },
        400
      );
    }

    if (
      !RECEIPT_ALLOWED_MIME_TYPES.includes(
        file.type as (typeof RECEIPT_ALLOWED_MIME_TYPES)[number]
      )
    ) {
      return jsonOk(
        {
          message: "Unsupported receipt file type",
          fieldErrors: {
            file: ["Supported files: JPG, PNG, WEBP, PDF"]
          }
        },
        400
      );
    }

    if (file.size > FILE_UPLOAD_MAX_SIZE_BYTES) {
      return jsonOk(
        {
          message: "File size exceeds the 10MB limit",
          fieldErrors: {
            file: ["File size exceeds the 10MB limit"]
          }
        },
        400
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const relativeReceiptPath = buildStructuredReceiptPath(
      session.user.companyId,
      session.user.id,
      file.name,
      file.type
    );
    const uploadDir = path.resolve(env.UPLOAD_DIR);
    const filePath = path.join(uploadDir, relativeReceiptPath);

    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, buffer);

    const ocr = await runReceiptOcr(buffer, file.type);

    return jsonOk({
      ...ocr,
      receiptUrl: relativeReceiptPath
    });
  } catch (error) {
    return handleApiError(error);
  }
}
