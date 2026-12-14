import { z } from "zod";
export const goalSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).nullable(),
  horizon: z.enum(["ten_year", "five_year", "two_year", "one_year", "month", "week"]),
  status: z.enum(["not_started", "in_progress", "paused", "completed"]),
  targetDate: z.iso.date().nullable(),
  parentId: z.uuid().nullable(),
}).strict();
