export interface Progress {
  completed: number;
  total: number;
  percent: number;
}

export function computeProgress(completed: number, total: number): Progress {
  if (total <= 0) {
    return { completed: 0, total: 0, percent: 0 };
  }
  const safeCompleted = Math.max(0, Math.min(completed, total));
  return {
    completed: safeCompleted,
    total,
    percent: Math.round((safeCompleted / total) * 100),
  };
}
