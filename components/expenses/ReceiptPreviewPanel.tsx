"use client";

import Image from "next/image";
import { ExternalLink, Expand } from "lucide-react";
import { useMemo, useState } from "react";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

type ReceiptPreviewPanelProps = {
  src: string;
  mimeType?: string | null;
  title?: string;
  hint?: string;
  className?: string;
};

export function ReceiptPreviewPanel({
  src,
  mimeType,
  title = "Uploaded Receipt",
  hint,
  className
}: ReceiptPreviewPanelProps) {
  const [open, setOpen] = useState(false);
  const isPdf = useMemo(() => {
    const normalizedType = mimeType?.toLowerCase();
    return normalizedType?.includes("pdf") || src.toLowerCase().endsWith(".pdf");
  }, [mimeType, src]);

  return (
    <>
      <div
        className={cn(
          "surface-panel h-full rounded-[20px] p-4 sm:p-5",
          className
        )}
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.16em] text-brand-accent">
              Receipt Review
            </p>
            <h3 className="mt-2 text-heading-md text-brand-text">{title}</h3>
            <p className="mt-1 text-body text-brand-muted">
              {hint ?? "Review the uploaded receipt while correcting OCR suggestions."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
              <Expand className="mr-2 h-4 w-4" />
              Enlarge
            </Button>
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center rounded-control border border-brand-primary/25 bg-white/70 px-4 py-2 text-body font-medium text-brand-primary shadow-glass transition hover:-translate-y-0.5 hover:bg-brand-rowHover"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Open
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group block w-full text-left"
          aria-label="Open receipt preview"
        >
          <div className="overflow-hidden rounded-[18px] border border-brand-line bg-brand-rowAlt/80 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] transition group-hover:border-brand-primary/35">
            {isPdf ? (
              <iframe
                src={src}
                title={title}
                className="h-[360px] w-full rounded-[14px] bg-white"
              />
            ) : (
              <div className="flex min-h-[360px] items-center justify-center rounded-[14px] bg-white">
                <Image
                  src={src}
                  alt={title}
                  width={1400}
                  height={1800}
                  unoptimized
                  className="max-h-[360px] w-auto rounded-[14px] object-contain"
                />
              </div>
            )}
          </div>
        </button>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description="Use this full-size view to cross-check OCR suggestions without leaving the form."
        className="max-w-6xl"
      >
        <div className="overflow-hidden rounded-[18px] border border-brand-line bg-brand-rowAlt/75 p-2">
          {isPdf ? (
            <iframe
              src={src}
              title={`${title} full view`}
              className="h-[78vh] w-full rounded-[14px] bg-white"
            />
          ) : (
            <div className="flex min-h-[78vh] items-center justify-center rounded-[14px] bg-white p-4">
              <Image
                src={src}
                alt={`${title} full view`}
                width={1800}
                height={2400}
                unoptimized
                className="max-h-[74vh] w-auto rounded-[14px] object-contain"
              />
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
