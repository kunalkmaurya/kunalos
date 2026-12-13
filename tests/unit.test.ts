import { describe, expect, it } from "vitest";
import { markdownToNoteDoc, noteDocToMarkdown } from "@/lib/markdown";
import { validateAndExtractNote } from "@/lib/note-doc";
import { computeProgress } from "@/lib/progress";
import { sanitizeRedirectPath } from "@/lib/security";
import { isValidHttpUrl } from "@/lib/validation";
import { validateAndCountImport } from "@/services/transfer.service";

describe("progress math", () => {
  it("returns 0/0 and 0% for empty containers", () => {
    expect(computeProgress(0, 0)).toEqual({ completed: 0, total: 0, percent: 0 });
  });

  it("rounds percentage to nearest whole integer", () => {
    expect(computeProgress(1, 3)).toEqual({ completed: 1, total: 3, percent: 33 });
    expect(computeProgress(2, 3)).toEqual({ completed: 2, total: 3, percent: 67 });
  });
});

describe("note validation and plain_text extraction", () => {
  it("extracts plain text from valid ProseMirror doc", () => {
    const res = validateAndExtractNote({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "BST" }] },
        { type: "paragraph", content: [{ type: "text", text: "Left < Root < Right" }] },
      ],
    });
    expect(res.plainText).toBe("BST\nLeft < Root < Right");
  });

  it("rejects unsupported nodes and non-http links", () => {
    expect(() =>
      validateAndExtractNote({ type: "doc", content: [{ type: "script" }] })
    ).toThrow();
    expect(() =>
      validateAndExtractNote({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "bad",
                marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
              },
            ],
          },
        ],
      })
    ).toThrow();
  });
});

describe("URL, redirect, and import validation", () => {
  it("allows only http and https URLs", () => {
    expect(isValidHttpUrl("https://example.com/path")).toBe(true);
    expect(isValidHttpUrl("http://localhost:3000")).toBe(true);
    expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isValidHttpUrl("ftp://example.com")).toBe(false);
  });

  it("sanitizes open redirects", () => {
    expect(sanitizeRedirectPath("/subjects/123")).toBe("/subjects/123");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/");
  });

  it("counts valid import bundle", () => {
    const { counts } = validateAndCountImport({
      schemaVersion: 1,
      tags: ["algorithms"],
      subjects: [
        {
          title: "CS",
          sections: [
            {
              title: "Trees",
              topics: [
                {
                  title: "BST",
                  status: "learning",
                  priority: "high",
                  tagNames: ["algorithms"],
                  note: {
                    content: {
                      type: "doc",
                      content: [{ type: "paragraph", content: [{ type: "text", text: "hello" }] }],
                    },
                  },
                  resources: [{ title: "Docs", url: "https://example.com" }],
                  tasks: [{ title: "Solve 3 problems", isDone: false }],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(counts).toEqual({
      subjects: 1,
      sections: 1,
      topics: 1,
      notes: 1,
      resources: 1,
      tasks: 1,
      tags: 1,
    });
  });
});

describe("markdown round-trip", () => {
  it("converts markdown to NoteDocument and back cleanly", () => {
    const doc = markdownToNoteDoc("## Trees\n\n- **AVL** is balanced\n- See [docs](https://example.com)");
    expect(doc.content?.[0]?.type).toBe("heading");
    const md = noteDocToMarkdown(doc);
    expect(md).toContain("## Trees");
    expect(md).toContain("**AVL**");
    expect(md).toContain("[docs](https://example.com)");
  });

  it("handles partial markdown prefixes without hanging", () => {
    for (const partial of ["# ", "## ", "- ", "* ", "1. ", "> ", "```", "---"]) {
      const doc = markdownToNoteDoc(partial);
      expect(doc.type).toBe("doc");
    }
  });
});
