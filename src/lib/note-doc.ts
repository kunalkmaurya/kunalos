import { ApiError } from "@/lib/api-error";
import { isValidHttpUrl, NOTE_MAX_BYTES } from "@/lib/validation";

const ALLOWED_NODES = new Set([
  "doc",
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "codeBlock",
  "hardBreak",
  "horizontalRule",
  "text",
]);

const ALLOWED_MARKS = new Set(["bold", "italic", "code", "strike", "link"]);

export interface NoteDocument {
  type: "doc";
  content?: NoteNode[];
}

export interface NoteMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface NoteNode {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: NoteMark[];
  content?: NoteNode[];
}

export const EMPTY_NOTE_DOC: NoteDocument = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

function sanitizeAttrs(
  type: string,
  attrs: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!attrs) return undefined;

  if (type === "heading") {
    const level = Number(attrs.level);
    return { level: level >= 1 && level <= 6 ? Math.trunc(level) : 2 };
  }

  if (type === "orderedList") {
    const start = Number(attrs.start);
    return Number.isInteger(start) && start >= 1 ? { start } : undefined;
  }

  if (type === "codeBlock" && typeof attrs.language === "string") {
    return { language: attrs.language.slice(0, 32) };
  }

  if (type === "link") {
    const href = typeof attrs.href === "string" ? attrs.href.trim() : "";
    if (!isValidHttpUrl(href)) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Note link URLs must use http:// or https://.",
        { fields: { content: "Invalid link URL in note" } }
      );
    }
    return { href };
  }

  return undefined;
}

function validateNode(node: unknown, depth: number): NoteNode {
  if (depth > 32) {
    throw new ApiError(400, "VALIDATION_ERROR", "Note nesting is too deep.", {
      fields: { content: "Nesting exceeds maximum depth" },
    });
  }

  if (!node || typeof node !== "object" || Array.isArray(node)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Invalid note node.", {
      fields: { content: "Malformed node" },
    });
  }

  const raw = node as Record<string, unknown>;
  if (typeof raw.type !== "string" || !ALLOWED_NODES.has(raw.type)) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `Unsupported note node type: ${String(raw.type)}.`,
      { fields: { content: "Unsupported node type" } }
    );
  }

  const clean: NoteNode = { type: raw.type };

  if (raw.type === "text") {
    if (typeof raw.text !== "string") {
      throw new ApiError(400, "VALIDATION_ERROR", "Text node must have text.", {
        fields: { content: "Malformed text node" },
      });
    }
    clean.text = raw.text;
  }

  if (raw.attrs && typeof raw.attrs === "object" && !Array.isArray(raw.attrs)) {
    const sanitized = sanitizeAttrs(
      raw.type,
      raw.attrs as Record<string, unknown>
    );
    if (sanitized) clean.attrs = sanitized;
  }

  if (Array.isArray(raw.marks)) {
    clean.marks = raw.marks.map((mark) => {
      if (!mark || typeof mark !== "object" || Array.isArray(mark)) {
        throw new ApiError(400, "VALIDATION_ERROR", "Invalid mark in note.");
      }
      const m = mark as Record<string, unknown>;
      if (typeof m.type !== "string" || !ALLOWED_MARKS.has(m.type)) {
        throw new ApiError(
          400,
          "VALIDATION_ERROR",
          `Unsupported mark type: ${String(m.type)}.`
        );
      }
      const markAttrs =
        m.attrs && typeof m.attrs === "object" && !Array.isArray(m.attrs)
          ? sanitizeAttrs(m.type, m.attrs as Record<string, unknown>)
          : undefined;
      return markAttrs ? { type: m.type, attrs: markAttrs } : { type: m.type };
    });
  }

  if (Array.isArray(raw.content)) {
    clean.content = raw.content.map((child) => validateNode(child, depth + 1));
  }

  return clean;
}

export function extractPlainText(node: NoteNode): string {
  if (node.type === "text") {
    return node.text ?? "";
  }
  if (node.type === "hardBreak") {
    return "\n";
  }
  const children = node.content?.map(extractPlainText).join("") ?? "";
  if (
    node.type === "paragraph" ||
    node.type === "heading" ||
    node.type === "blockquote" ||
    node.type === "codeBlock" ||
    node.type === "listItem"
  ) {
    return children ? `${children}\n` : "";
  }
  return children;
}

export function validateAndExtractNote(rawContent: unknown): {
  content: NoteDocument;
  plainText: string;
} {
  const serialized = JSON.stringify(rawContent ?? null);
  if (Buffer.byteLength(serialized, "utf8") > NOTE_MAX_BYTES) {
    throw new ApiError(
      413,
      "PAYLOAD_TOO_LARGE",
      "Note content exceeds the 256 KB limit."
    );
  }

  if (
    !rawContent ||
    typeof rawContent !== "object" ||
    Array.isArray(rawContent) ||
    (rawContent as Record<string, unknown>).type !== "doc"
  ) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      'Note content must be a document object with type "doc".',
      { fields: { content: 'Must be a valid editor doc object' } }
    );
  }

  const validated = validateNode(rawContent, 0) as NoteDocument;
  const plainText = extractPlainText(validated).replace(/\n{3,}/g, "\n\n").trim();

  return { content: validated, plainText };
}
