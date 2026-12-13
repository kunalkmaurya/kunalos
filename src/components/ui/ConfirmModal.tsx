"use client";

import { useEffect, useRef } from "react";

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Delete",
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="confirm-modal-title"
      className="m-auto w-full max-w-md rounded-md border border-[#e0e0e0] bg-white p-6 text-[#161616] shadow-xl backdrop:bg-black/50"
    >
      <h2 id="confirm-modal-title" className="text-lg font-semibold">
        {title}
      </h2>
      <p className="mt-2.5 text-sm leading-6 text-[#525252]">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-[3px] px-3.5 py-2 text-sm font-medium text-[#525252] hover:bg-[#f4f4f4]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`rounded-[3px] px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
            danger
              ? "bg-[#da1e28] hover:bg-[#ba1b23]"
              : "bg-[#0f62fe] hover:bg-[#0353e9]"
          }`}
        >
          {busy ? "Working..." : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
