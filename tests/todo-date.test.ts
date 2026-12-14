import { beforeEach, describe, expect, it, vi } from "vitest";
import { query } from "@/db/pool";
import { createTodo, listTodosDashboard, updateTodo } from "@/services/todos.service";

vi.mock("@/db/pool", () => ({ query: vi.fn() }));

const row = {
  id: "todo-1", title: "Study arrays", is_done: false, status: "todo", priority: "normal",
  category: "DSA", due_date: "2026-12-14", created_at: new Date("2026-12-14T00:00:00Z"),
  updated_at: new Date("2026-12-14T00:00:00Z"),
};

describe("Todo calendar dates", () => {
  beforeEach(() => vi.resetAllMocks());

  it("reads a date without shifting it through UTC", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [row] } as never)
      .mockResolvedValueOnce({ rows: [] } as never);
    const result = await listTodosDashboard("owner-1");
    expect(result.todos[0].dueDate).toBe("2026-12-14");
    expect(vi.mocked(query).mock.calls[0][0]).toContain("to_char(due_date, 'YYYY-MM-DD')");
  });

  it("returns the same calendar date after creating or updating", async () => {
    vi.mocked(query).mockResolvedValue({ rows: [row] } as never);
    expect((await createTodo("owner-1", { title: row.title, category: row.category, dueDate: row.due_date })).dueDate)
      .toBe("2026-12-14");
    expect((await updateTodo("owner-1", row.id, { dueDate: row.due_date })).dueDate)
      .toBe("2026-12-14");
    for (const call of vi.mocked(query).mock.calls) {
      expect(call[0]).toContain("to_char(due_date, 'YYYY-MM-DD')");
    }
  });
});
