"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
};

export function Modal({
  open,
  onClose,
  title,
  description,
  className,
  children
}: ModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !mounted) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mounted, open]);

  if (!open || !mounted) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <button
        type="button"
        className="absolute inset-0 bg-[rgba(18,18,18,0.48)] backdrop-blur-md"
        onClick={onClose}
        aria-label="Close modal backdrop"
      />
      <div
        className="absolute inset-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6"
        onClick={onClose}
      >
        <div className="flex min-h-full items-start justify-center">
          <div
            className={cn(
              "glass-panel animate-fadeInScale my-auto w-full max-w-2xl rounded-modal",
              className
            )}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-brand-line/70 px-6 py-5">
              <div className="pr-4">
                <h2 className="text-heading-lg text-brand-text">{title}</h2>
                {description ? (
                  <p className="mt-1 text-body text-brand-muted">{description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-brand-muted transition hover:bg-brand-rowHover hover:text-brand-text"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[min(84vh,960px)] overflow-y-auto px-6 py-5">{children}</div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
