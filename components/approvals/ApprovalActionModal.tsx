"use client";

import { useEffect, useState } from "react";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

type ApprovalActionModalProps = {
  open: boolean;
  decision: "APPROVED" | "REJECTED";
  onClose: () => void;
  onConfirm: (comments: string) => Promise<void>;
};

export function ApprovalActionModal({
  open,
  decision,
  onClose,
  onConfirm
}: ApprovalActionModalProps) {
  const [comments, setComments] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      setComments("");
      setIsSaving(false);
    }
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={decision === "APPROVED" ? "Approve Expense" : "Reject Expense"}
      description="Add optional comments for the employee and audit trail."
    >
      <div className="space-y-4">
        <textarea
          rows={5}
          value={comments}
          onChange={(event) => setComments(event.target.value)}
          className="w-full rounded-control border border-brand-line px-3 py-3 text-body outline-none focus:ring-2 focus:ring-brand-primary/25"
          placeholder="Comments"
        />
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={decision === "APPROVED" ? "success" : "danger"}
            loading={isSaving}
            onClick={async () => {
              setIsSaving(true);
              await onConfirm(comments);
              setIsSaving(false);
              setComments("");
            }}
          >
            {decision === "APPROVED" ? "Approve" : "Reject"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
