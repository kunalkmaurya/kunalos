import { describe, expect, it } from "vitest";
import { dayTasks, selectedDay, shiftDay } from "@/components/todos/day-utils";
import type { TodoDto } from "@/services/todos.service";

function task(dueDate: string): TodoDto {
  return { id: dueDate, title: dueDate, category: "General", dueDate, isDone: false,
    status: "todo", priority: "normal", createdAt: "", updatedAt: "" };
}

describe("daily task dates", () => {
  it("moves across month and year boundaries", () => {
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDay("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("rejects invalid selected dates and matches only the selected day", () => {
    expect(selectedDay("2026-02-30", new Date(2026, 11, 14))).toBe("2026-12-14");
    expect(dayTasks([task("2026-12-13"), task("2026-12-14")], "2026-12-14").map((todo) => todo.id))
      .toEqual(["2026-12-14"]);
  });
});
