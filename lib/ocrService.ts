import "server-only";

import { existsSync } from "fs";
import path from "path";
import { format, isValid, parse } from "date-fns";
import { pdfToPng } from "pdf-to-png-converter";
import Tesseract from "tesseract.js";

import {
  CATEGORY_KEYWORDS,
  DATE_PATTERNS,
  LOCAL_CACHE_DIR,
  OCR_AMOUNT_DEPRIORITY_LABELS,
  OCR_AMOUNT_PRIORITY_LABELS,
  OCR_LOW_CONFIDENCE_THRESHOLD,
  OCR_SUPPORTED_CURRENCY_CODES,
  OCR_TIMEOUT_MS
} from "@/lib/constants";
import type { ExpenseCategory } from "@/types";

type OcrFields = {
  amount?: number;
  currency?: string;
  date?: string;
  category?: ExpenseCategory;
};

const SYMBOL_TO_CURRENCY: Record<string, string> = {
  "\u20b9": "INR",
  "$": "USD",
  "\u20ac": "EUR",
  "\u00a3": "GBP"
};

type LineAmountCandidate = {
  value: number;
  score: number;
};

function resolveTesseractCorePath() {
  const coreFile = "tesseract-core-simd.wasm.js";
  const candidates = [
    path.join(process.cwd(), "node_modules", "tesseract.js-core", coreFile),
    path.join(process.cwd(), ".next", "standalone", "node_modules", "tesseract.js-core", coreFile)
  ];

  return candidates.find((candidate) => existsSync(candidate));
}

async function recognizeReceiptText(imageBuffer: Buffer) {
  const corePath = resolveTesseractCorePath();
  const worker = await Tesseract.createWorker("eng", 1, {
    cachePath: path.join(process.cwd(), LOCAL_CACHE_DIR, "tesseract"),
    ...(corePath ? { corePath } : {})
  });

  let timeoutHandle: NodeJS.Timeout | undefined;

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: Tesseract.PSM.SPARSE_TEXT,
      preserve_interword_spaces: "1",
      user_defined_dpi: "300"
    });

    const recognition = worker.recognize(imageBuffer, {
      rotateAuto: true
    });

    const result = await Promise.race([
      recognition,
      new Promise<Awaited<typeof recognition>>((_, reject) => {
        timeoutHandle = setTimeout(async () => {
          await worker.terminate().catch(() => undefined);
          reject(new Error("OCR timed out"));
        }, OCR_TIMEOUT_MS);
      })
    ]);

    return result;
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }

    await worker.terminate().catch(() => undefined);
  }
}

async function getImageBuffer(fileBuffer: Buffer, mimeType: string) {
  if (mimeType === "application/pdf") {
    const arrayBuffer = fileBuffer.buffer.slice(
      fileBuffer.byteOffset,
      fileBuffer.byteOffset + fileBuffer.byteLength
    );
    const pages = await pdfToPng(arrayBuffer, {
      pagesToProcess: [1],
      returnPageContent: true
    });

    const firstPage = pages[0];
    if (!firstPage?.content) {
      throw new Error("Unable to render the first page of the PDF");
    }

    return Buffer.from(firstPage.content);
  }

  return fileBuffer;
}

function parseReceiptDate(text: string) {
  const lines = getReceiptLines(text);
  const keywordWindow = lines
    .flatMap((line, index) =>
      /\bdate\b/i.test(line) ? [line, lines[index + 1] ?? "", lines[index - 1] ?? ""] : []
    )
    .filter(Boolean)
    .join(" ");
  const candidates = [
    ...(keywordWindow.match(/\b\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g) ?? []),
    ...(keywordWindow.match(/\b(?:\d{1,2}\s+[A-Za-z]{3,9},?\s+\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4})\b/g) ??
      []),
    ...(text.match(/\b\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g) ?? []),
    ...(text.match(/\b(?:\d{1,2}\s+[A-Za-z]{3,9},?\s+\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4})\b/g) ??
      [])
  ];

  if (!candidates.length) {
    return undefined;
  }

  for (const candidate of candidates) {
    for (const pattern of DATE_PATTERNS) {
      const parsed = parse(candidate, pattern, new Date());
      if (isValid(parsed)) {
        return format(parsed, "yyyy-MM-dd");
      }
    }
  }

  return undefined;
}

function getReceiptLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function extractAmountsFromLine(line: string) {
  const matches = line.match(/(?:\u20b9|\$|\u20ac|\u00a3|INR|USD|EUR|GBP|AED)?\s?\d{1,3}(?:[,\s]\d{3})*(?:\.\d{2})?/gi);

  if (!matches?.length) {
    return [];
  }

  return matches
    .map((match) => Number(match.replace(/[^\d.]/g, "").replace(/,/g, "")))
    .filter((value) => Number.isFinite(value) && value > 0);
}

function scoreAmountLine(line: string, lineIndex: number, totalLines: number): LineAmountCandidate[] {
  const lowerLine = line.toLowerCase();
  const values = extractAmountsFromLine(line);

  if (!values.length) {
    return [];
  }

  const priorityScore = OCR_AMOUNT_PRIORITY_LABELS.some((label) => lowerLine.includes(label)) ? 18 : 0;
  const depriorityScore = OCR_AMOUNT_DEPRIORITY_LABELS.some((label) => lowerLine.includes(label)) ? -10 : 0;
  const currencyScore =
    Object.keys(SYMBOL_TO_CURRENCY).some((symbol) => line.includes(symbol)) ||
    OCR_SUPPORTED_CURRENCY_CODES.some((code) => lowerLine.includes(code.toLowerCase()))
      ? 4
      : 0;
  const bottomBias = lineIndex >= Math.floor(totalLines * 0.55) ? 3 : 0;

  return values.map((value) => ({
    value,
    score: priorityScore + depriorityScore + currencyScore + bottomBias + Math.min(value / 1000, 8)
  }));
}

function parseReceiptAmount(text: string) {
  const lines = getReceiptLines(text);
  const candidates = lines.flatMap((line, index) => scoreAmountLine(line, index, lines.length));

  if (!candidates.length) {
    return undefined;
  }

  const bestCandidate = candidates.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return right.value - left.value;
  })[0];

  return bestCandidate?.value;
}

function inferCurrency(text: string) {
  const explicitCode = text.match(
    new RegExp(`\\b(${OCR_SUPPORTED_CURRENCY_CODES.join("|")})\\b`, "i")
  )?.[1];
  if (explicitCode) {
    return explicitCode.toUpperCase();
  }

  const symbol = Object.keys(SYMBOL_TO_CURRENCY).find((candidate) => text.includes(candidate));
  return symbol ? SYMBOL_TO_CURRENCY[symbol] : undefined;
}

function inferCategory(text: string) {
  const lower = text.toLowerCase();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS) as Array<
    [ExpenseCategory, string[]]
  >) {
    if (keywords.some((keyword) => lower.includes(keyword))) {
      return category;
    }
  }

  return undefined;
}

export async function runReceiptOcr(fileBuffer: Buffer, mimeType: string) {
  try {
    const imageBuffer = await getImageBuffer(fileBuffer, mimeType);
    const result = await recognizeReceiptText(imageBuffer);
    const text = result.data.text ?? "";
    const confidence = result.data.confidence ?? 0;
    const lines = getReceiptLines(text);

    if (!text.trim()) {
      return {
        success: false,
        confidence,
        message: "No readable text was detected on the receipt.",
        extractedFieldCount: 0,
        fields: {} as OcrFields
      };
    }

    const fields: OcrFields = {
      amount: parseReceiptAmount(text),
      currency: inferCurrency(text),
      date: parseReceiptDate(text),
      category: inferCategory(text)
    };

    const extractedFieldCount = Object.values(fields).filter((value) => value !== undefined).length;
    const isLowConfidence = confidence < OCR_LOW_CONFIDENCE_THRESHOLD;

    return {
      success: extractedFieldCount > 0,
      confidence,
      message:
        extractedFieldCount > 0
          ? isLowConfidence
            ? `OCR extracted ${extractedFieldCount} field${extractedFieldCount === 1 ? "" : "s"}, but the receipt confidence was low. Review the values against the uploaded receipt.`
            : `OCR extracted ${extractedFieldCount} field${extractedFieldCount === 1 ? "" : "s"}.`
          : lines.length
            ? "OCR read the receipt, but no structured fields could be extracted confidently."
            : "OCR could not read enough content from the receipt.",
      extractedFieldCount,
      fields
    };
  } catch (error) {
    return {
      success: false,
      confidence: 0,
      message:
        error instanceof Error && error.message === "OCR timed out"
          ? "OCR took too long and was stopped. You can still fill the expense manually."
          : "OCR could not process this file. You can still fill the expense manually.",
      extractedFieldCount: 0,
      fields: {} as OcrFields
    };
  }
}
