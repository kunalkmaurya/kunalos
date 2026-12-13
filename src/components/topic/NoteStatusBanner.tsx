"use client";

export function NoteStatusBanner({
  errorMsg,
  isConflict,
  conflictVersion,
  onReloadServer,
  onOverwrite,
  onRetry,
}: {
  errorMsg: string;
  isConflict: boolean;
  conflictVersion: number | null;
  onReloadServer: () => void;
  onOverwrite: (version: number) => void;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="border-b border-[#e0e0e0] border-l-4 border-l-[#da1e28] bg-[#fff1f1] p-3 text-xs text-[#161616]"
    >
      <p className="font-medium text-[#da1e28]">{errorMsg}</p>
      {isConflict ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onReloadServer}
            className="border border-[#8d8d8d] bg-white px-2.5 py-1 text-xs hover:bg-[#f4f4f4]"
          >
            Load server copy (discard draft)
          </button>
          {conflictVersion !== null ? (
            <button
              type="button"
              onClick={() => onOverwrite(conflictVersion)}
              className="bg-[#0f62fe] px-2.5 py-1 text-xs text-white hover:bg-[#0353e9]"
            >
              Keep my draft &amp; overwrite v{conflictVersion}
            </button>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 bg-[#0f62fe] px-2.5 py-1 text-xs text-white"
        >
          Retry save
        </button>
      )}
    </div>
  );
}
