"use client";

import { AlertCircle, Check, CircleDot, Loader2 } from "lucide-react";
import type { SaveState } from "@/components/topic/useNotePersistence";

const STATE_CONFIG: Record<
  SaveState,
  { label: string; colorClass: string }
> = {
  saving: { label: "Saving...", colorClass: "text-[#0f62fe]" },
  saved: { label: "Saved", colorClass: "text-[#198038]" },
  dirty: { label: "Editing", colorClass: "text-[#8e6a00]" },
  failed: { label: "Save failed", colorClass: "text-[#da1e28]" },
  conflict: { label: "Conflict", colorClass: "text-[#da1e28]" },
};

export function NoteSaveStatus({ saveState }: { saveState: SaveState }) {
  const cfg = STATE_CONFIG[saveState];
  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.colorClass}`}
    >
      {saveState === "saving" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {saveState === "saved" && <Check className="h-4 w-4" aria-hidden="true" />}
      {saveState === "dirty" && <CircleDot className="h-4 w-4" aria-hidden="true" />}
      {(saveState === "failed" || saveState === "conflict") && (
        <AlertCircle className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{cfg.label}</span>
    </span>
  );
}
