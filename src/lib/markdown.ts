import type { NoteDocument, NoteMark, NoteNode } from "@/lib/note-doc";
import { isValidHttpUrl } from "@/lib/validation";

function renderMarks(text: string, marks?: NoteMark[]): string {
  if (!marks || marks.length === 0) return text;
  let out = text;
  for (const m of marks) {
    if (m.type === "code") out = `\`${out}\``;
    else if (m.type === "bold") out = `**${out}**`;
    else if (m.type === "italic") out = `*${out}*`;
    else if (m.type === "strike") out = `~~${out}~~`;
    else if (m.type === "link" && typeof m.attrs?.href === "string") {
      out = `[${out}](${m.attrs.href})`;
    }
  }
  return out;
}

function inlineToMarkdown(nodes?: NoteNode[]): string {
  if (!nodes) return "";
  return nodes
    .map((n) => {
      if (n.type === "hardBreak") return "  \n";
      if (n.type === "text") return renderMarks(n.text ?? "", n.marks);
      return inlineToMarkdown(n.content);
    })
    .join("");
}

function blockToMarkdown(node: NoteNode, indent = ""): string {
  switch (node.type) {
    case "heading": {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 2)));
      return `${"#".repeat(level)} ${inlineToMarkdown(node.content)}`;
    }
    case "paragraph":
      return inlineToMarkdown(node.content);
    case "blockquote": {
      const inner = (node.content ?? []).map((c) => blockToMarkdown(c)).join("\n");
      return inner
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
    }
    case "codeBlock": {
      const lang = typeof node.attrs?.language === "string" ? node.attrs.language : "";
      const code = (node.content ?? []).map((c) => c.text ?? "").join("");
      return `\`\`\`${lang}\n${code}\n\`\`\``;
    }
    case "bulletList":
      return (node.content ?? [])
        .map((li) => `${indent}- ${listItemToMd(li, `${indent}  `)}`)
        .join("\n");
    case "orderedList":
      return (node.content ?? [])
        .map((li, i) => `${indent}${i + 1}. ${listItemToMd(li, `${indent}   `)}`)
        .join("\n");
    case "horizontalRule":
      return "---";
    default:
      return inlineToMarkdown(node.content);
  }
}

function listItemToMd(li: NoteNode, indent: string): string {
  const parts = (li.content ?? []).map((child) => blockToMarkdown(child, indent));
  return parts.join("\n");
}

export function noteDocToMarkdown(doc: NoteDocument): string {
  return (doc.content ?? [])
    .map((block) => blockToMarkdown(block))
    .join("\n\n")
    .trim();
}

function parseInline(text: string): NoteNode[] {
  const nodes: NoteNode[] = [];
  const tokenRe =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|~~([^~]+)~~|\*([^*]+)\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push({ type: "text", text: text.slice(lastIdx, match.index) });
    }
    if (match[2] && match[3] && isValidHttpUrl(match[3])) {
      nodes.push({
        type: "text",
        text: match[2],
        marks: [{ type: "link", attrs: { href: match[3] } }],
      });
    } else if (match[4]) {
      nodes.push({ type: "text", text: match[4], marks: [{ type: "code" }] });
    } else if (match[5]) {
      nodes.push({ type: "text", text: match[5], marks: [{ type: "bold" }] });
    } else if (match[6]) {
      nodes.push({ type: "text", text: match[6], marks: [{ type: "strike" }] });
    } else if (match[7]) {
      nodes.push({ type: "text", text: match[7], marks: [{ type: "italic" }] });
    }
    lastIdx = tokenRe.lastIndex;
  }

  if (lastIdx < text.length) {
    nodes.push({ type: "text", text: text.slice(lastIdx) });
  }
  return nodes;
}

export function markdownToNoteDoc(md: string): NoteDocument {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: NoteNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const fenceMatch = /^```([a-zA-Z0-9_-]*)\s*$/.exec(line);
    if (fenceMatch) {
      const lang = fenceMatch[1] || undefined;
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({
        type: "codeBlock",
        ...(lang ? { attrs: { language: lang } } : {}),
        content: codeLines.length ? [{ type: "text", text: codeLines.join("\n") }] : [],
      });
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      blocks.push({ type: "horizontalRule" });
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(line);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        attrs: { level: headingMatch[1].length },
        content: parseInline(headingMatch[2]),
      });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({
        type: "blockquote",
        content: [{ type: "paragraph", content: parseInline(quoteLines.join(" ")) }],
      });
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: NoteNode[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        const text = lines[i].replace(/^[-*]\s+/, "");
        items.push({
          type: "listItem",
          content: [{ type: "paragraph", content: parseInline(text) }],
        });
        i += 1;
      }
      blocks.push({ type: "bulletList", content: items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: NoteNode[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        const text = lines[i].replace(/^\d+\.\s+/, "");
        items.push({
          type: "listItem",
          content: [{ type: "paragraph", content: parseInline(text) }],
        });
        i += 1;
      }
      blocks.push({ type: "orderedList", content: items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      (paraLines.length === 0 ||
        !/^(#{1,6}\s+|```|>|[-*]\s+|\d+\.\s+|---+$)/.test(lines[i]))
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({
      type: "paragraph",
      content: parseInline(paraLines.join(" ")),
    });
  }

  return {
    type: "doc",
    content: blocks.length > 0 ? blocks : [{ type: "paragraph" }],
  };
}
