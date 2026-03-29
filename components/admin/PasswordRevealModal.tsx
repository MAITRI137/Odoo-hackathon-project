"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

type PasswordRevealModalProps = {
  open: boolean;
  email: string;
  password: string;
  description: string;
  onClose: () => void;
};

export function PasswordRevealModal({
  open,
  email,
  password,
  description,
  onClose
}: PasswordRevealModalProps) {
  const { showToast } = useToast();
  const [isCopying, setIsCopying] = useState(false);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Temporary Password Ready"
      description={description}
      className="max-w-lg"
    >
      <div className="space-y-5">
        <div className="rounded-[16px] border border-brand-line bg-brand-rowAlt/75 px-4 py-3">
          <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Login Email</p>
          <p className="mt-2 text-body font-medium text-brand-text">{email}</p>
        </div>

        <div className="rounded-[16px] border border-brand-accent/20 bg-brand-accent/10 px-4 py-3">
          <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
            Generated Password
          </p>
          <code className="mt-2 block break-all rounded-[12px] bg-white/80 px-3 py-3 font-mono text-[15px] text-brand-text">
            {password}
          </code>
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            loading={isCopying}
            onClick={async () => {
              try {
                setIsCopying(true);
                await navigator.clipboard.writeText(password);
                showToast({
                  title: "Password copied",
                  description: "The temporary password is in your clipboard.",
                  tone: "success"
                });
              } catch {
                showToast({
                  title: "Copy failed",
                  description: "Copy the password manually from the dialog.",
                  tone: "warning"
                });
              } finally {
                setIsCopying(false);
              }
            }}
          >
            Copy Password
          </Button>
        </div>
      </div>
    </Modal>
  );
}
