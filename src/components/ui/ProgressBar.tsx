import type { Progress } from "@/lib/progress";

export function ProgressBar({
  progress,
  label,
}: {
  progress: Progress;
  label?: string;
}) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs text-[#525252]">
        <span className="font-medium">{label ?? "Progress"}</span>
        <span className="font-mono">
          {progress.completed}/{progress.total} topics ({progress.percent}%)
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e0e0e0]"
      >
        <div
          className="h-full rounded-full bg-[#0f62fe] transition-all"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
    </div>
  );
}
