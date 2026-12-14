import { describe, expect, it } from "vitest";
import { selectedWeek, shiftWeek, weekDays, weekRange, weekTasks } from "@/components/todos/week-utils";
import type { TodoDto } from "@/services/todos.service";

function task(dueDate: string): TodoDto {
  return { id: dueDate, title: dueDate, category: "General", dueDate, isDone: false,
    status: "todo", priority: "normal", createdAt: "", updatedAt: "" };
}

describe("weekly task dates", () => {
  it("normalizes a selected date to Monday and shifts across year boundaries", () => {
    expect(selectedWeek("2026-12-31")).toBe("2026-12-28");
    expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
    expect(weekRange("2026-12-28")).toMatchObject({ start: "2026-12-28", end: "2027-01-03" });
  });

  it("keeps only tasks inside the selected week and groups by day", () => {
    const todos = [task("2026-12-27"), task("2026-12-28"), task("2027-01-03"), task("2027-01-04")];
    expect(weekTasks(todos, "2026-12-28").map((todo) => todo.dueDate))
      .toEqual(["2026-12-28", "2027-01-03"]);
    expect(weekDays("2026-12-28", todos).map((day) => day.tasks.length))
      .toEqual([1, 0, 0, 0, 0, 0, 1]);
  });
});
