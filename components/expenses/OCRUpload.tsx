"use client";

import { useRef, useState } from "react";
import { Camera, UploadCloud } from "lucide-react";

import type { OcrExtractionResult } from "@/types";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

type OCRUploadProps = {
  onExtracted: (result: OcrExtractionResult) => void;
  onFileSelected?: (file: File) => void;
};

export function OCRUpload({ onExtracted, onFileSelected }: OCRUploadProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const uploadFile = async (file: File) => {
    setIsUploading(true);
    setFileName(file.name);
    onFileSelected?.(file);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/expenses/ocr", {
        method: "POST",
        body: formData
      });

      const result = (await response.json()) as OcrExtractionResult & { message: string };

      onExtracted({
        ...result,
        receiptUrl: result.receiptUrl
      });
    } catch {
      onExtracted({
        success: false,
        confidence: 0,
        message: "The receipt upload could not be completed. You can still fill the form manually.",
        extractedFieldCount: 0,
        fields: {},
        receiptUrl: null
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      className={cn(
        "rounded-card border-2 border-dashed border-brand-line bg-brand-rowAlt p-6",
        isUploading && "animate-pulseSoft"
      )}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0];
        if (file) {
          void uploadFile(file);
        }
      }}
    >
      <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-heading-md text-brand-text">Attach Receipt</p>
          <p className="mt-1 text-body text-brand-muted">
            Drag and drop a receipt image or PDF, or choose a file to run OCR.
          </p>
          {fileName ? (
            <p className="mt-2 text-caption text-brand-accent">
              {isUploading ? "Uploading and scanning:" : "Selected file:"} {fileName}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            loading={isUploading}
          >
            <UploadCloud className="mr-2 h-4 w-4" />
            Browse File
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => captureInputRef.current?.click()}
            loading={isUploading}
          >
            <Camera className="mr-2 h-4 w-4" />
            Take Photo
          </Button>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void uploadFile(file);
          }
        }}
      />
      <input
        ref={captureInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void uploadFile(file);
          }
        }}
      />
    </div>
  );
}
