import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPool, query } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { ensureAppUser } from "@/lib/current-user";
import { saveNote } from "@/services/notes.service";
import { createResource } from "@/services/resources.service";
import { searchContent } from "@/services/search.service";
import { createSection } from "@/services/sections.service";
import {
  archiveSubject,
  createSubject,
  deleteSubject,
  getDashboard,
  getSubjectById,
  restoreSubject,
} from "@/services/subjects.service";
import {
  createTopic,
  moveTopic,
  reorderTopics,
  updateTopic,
} from "@/services/topics.service";
import { applyImport, exportUserData } from "@/services/transfer.service";

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("PostgreSQL domain integration", () => {
  let ownerA: string;
  let ownerB: string;

  beforeAll(async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    ownerA = await ensureAppUser("test", `user-a-${suffix}`);
    ownerB = await ensureAppUser("test", `user-b-${suffix}`);
  });

  afterAll(async () => {
    await query(`DELETE FROM app_users WHERE id IN ($1, $2)`, [ownerA, ownerB]);
    await getPool().end();
  });

  it("enforces owner isolation, progress math, note conflicts, reorder/move, archive, search, and export/import", async () => {
    // 1. Create hierarchy as Owner A
    const sub = await createSubject(ownerA, { title: "Algorithms" });
    const sec1 = await createSection(ownerA, sub.id, "Sorting");
    const sec2 = await createSection(ownerA, sub.id, "Graphs");
    const top1 = await createTopic(ownerA, sec1.id, "Quicksort");
    const top2 = await createTopic(ownerA, sec1.id, "Mergesort");

    // 2. Owner B cannot read or mutate Owner A's records (404)
    await expect(getSubjectById(ownerB, sub.id)).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
    await expect(
      updateTopic(ownerB, top1.id, { status: "completed" })
    ).rejects.toMatchObject({ status: 404 });

    // 3. Progress math
    await updateTopic(ownerA, top1.id, { status: "completed" });
    let dash = await getDashboard(ownerA);
    expect(dash.progress).toEqual({ completed: 1, total: 2, percent: 50 });

    // 4. Reorder conflict & move transaction
    await expect(reorderTopics(ownerA, sec1.id, [top1.id])).rejects.toMatchObject({
      status: 409,
      code: "LIST_CHANGED",
    });
    await reorderTopics(ownerA, sec1.id, [top2.id, top1.id]);
    const moved = await moveTopic(ownerA, top1.id, sec2.id, 0);
    expect(moved.sectionId).toBe(sec2.id);

    // 5. Note optimistic concurrency
    const n1 = await saveNote(ownerA, top1.id, null, {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Divide and conquer" }] }],
    });
    expect(n1.version).toBe(1);
    await expect(
      saveNote(ownerA, top1.id, 99, {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Stale" }] }],
      })
    ).rejects.toMatchObject({ status: 409, code: "VERSION_CONFLICT" });

    await createResource(ownerA, top1.id, {
      title: "CP Algorithms",
      url: "https://cp-algorithms.com",
    });

    // 6. Search owner isolation
    const searchA = await searchContent(ownerA, { q: "Divide" });
    expect(searchA.items.some((r) => r.type === "note" && r.id === top1.id)).toBe(true);
    const searchB = await searchContent(ownerB, { q: "Divide" });
    expect(searchB.items).toHaveLength(0);

    // 7. Archive excludes from dashboard totals & blocks writes
    await archiveSubject(ownerA, sub.id);
    dash = await getDashboard(ownerA);
    expect(dash.progress).toEqual({ completed: 0, total: 0, percent: 0 });
    await expect(
      updateTopic(ownerA, top1.id, { status: "learning" })
    ).rejects.toBeInstanceOf(ApiError);
    await restoreSubject(ownerA, sub.id);

    // 8. Export & Import round-trip into Owner B
    const exported = await exportUserData(ownerA);
    const imported = await applyImport(ownerB, exported, "merge");
    expect(imported.subjects).toBe(1);
    expect(imported.topics).toBe(2);
    expect(imported.notes).toBe(1);

    const searchBAfterImport = await searchContent(ownerB, { q: "Quicksort" });
    expect(searchBAfterImport.items.length).toBeGreaterThan(0);

    await deleteSubject(ownerA, sub.id);
  });
});
