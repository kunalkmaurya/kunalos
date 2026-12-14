export const horizons = ["ten_year", "five_year", "two_year", "one_year", "month", "week"] as const;
export type Horizon = typeof horizons[number];
export type GoalStatus = "not_started" | "in_progress" | "paused" | "completed";
export type Goal = { id: string; parentId: string | null; title: string; description: string | null; horizon: Horizon; status: GoalStatus; targetDate: string | null };
export type GoalInput = Omit<Goal, "id">;
