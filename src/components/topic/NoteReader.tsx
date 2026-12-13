"use client";

import type { ReactNode } from "react";
import type { NoteDocument, NoteMark, NoteNode } from "@/lib/note-doc";

function renderInlineNode(node: NoteNode, key: number): ReactNode {
  if (node.type === "hardBreak") return <br key={key} />;
  if (node.type !== "text") {
    return (node.content ?? []).map((c, idx) => renderInlineNode(c, idx));
  }

  let el: ReactNode = node.text ?? "";
  const marks: NoteMark[] = node.marks ?? [];

  for (const m of marks) {
    if (m.type === "code") {
      el = (
        <code className="rounded-[2px] bg-[#e0e0e0] px-1 py-0.5 font-mono text-[0.85em]">
          {el}
        </code>
      );
    } else if (m.type === "bold") {
      el = <strong className="font-semibold">{el}</strong>;
    } else if (m.type === "italic") {
      el = <em>{el}</em>;
    } else if (m.type === "strike") {
      el = <s>{el}</s>;
    } else if (m.type === "link" && typeof m.attrs?.href === "string") {
      el = (
        <a
          href={m.attrs.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#0f62fe] underline hover:text-[#0353e9]"
        >
          {el}
        </a>
      );
    }
  }

  return <span key={key}>{el}</span>;
}

function renderBlock(node: NoteNode, key: number): ReactNode {
  const inline = (node.content ?? []).map((c, i) => renderInlineNode(c, i));

  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      if (level === 1) {
        return <h1 key={key} className="mt-5 mb-2 text-2xl font-semibold text-[#161616]">{inline}</h1>;
      }
      if (level === 2) {
        return <h2 key={key} className="mt-5 mb-2 text-xl font-semibold text-[#161616]">{inline}</h2>;
      }
      return <h3 key={key} className="mt-4 mb-1.5 text-base font-semibold text-[#161616]">{inline}</h3>;
    }
    case "paragraph":
      return <p key={key} className="mb-3 leading-7 text-[#161616]">{inline}</p>;
    case "bulletList":
      return (
        <ul key={key} className="mb-3 list-disc space-y-1 pl-6 text-[#161616]">
          {(node.content ?? []).map((li, i) => (
            <li key={i}>{(li.content ?? []).map((c, j) => renderBlock(c, j))}</li>
          ))}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} className="mb-3 list-decimal space-y-1 pl-6 text-[#161616]">
          {(node.content ?? []).map((li, i) => (
            <li key={i}>{(li.content ?? []).map((c, j) => renderBlock(c, j))}</li>
          ))}
        </ol>
      );
    case "blockquote":
      return (
        <blockquote key={key} className="my-3 border-l-4 border-[#8d8d8d] pl-4 text-[#525252]">
          {(node.content ?? []).map((c, i) => renderBlock(c, i))}
        </blockquote>
      );
    case "codeBlock": {
      const code = (node.content ?? []).map((c) => c.text ?? "").join("");
      return (
        <pre key={key} className="my-3 overflow-x-auto rounded-[3px] bg-[#161616] p-4 font-mono text-xs leading-6 text-[#f4f4f4]">
          <code>{code}</code>
        </pre>
      );
    }
    case "horizontalRule":
      return <hr key={key} className="my-4 border-[#e0e0e0]" />;
    default:
      return <p key={key} className="mb-3 leading-7">{inline}</p>;
  }
}

export function NoteReader({ doc }: { doc: NoteDocument }) {
  const blocks = doc.content ?? [];
  const isEmpty =
    blocks.length === 0 ||
    (blocks.length === 1 &&
      blocks[0].type === "paragraph" &&
      (!blocks[0].content || blocks[0].content.length === 0));

  if (isEmpty) {
    return (
      <div className="min-h-[280px] p-6 text-sm text-[#525252]">
        No notes written yet. Switch to Edit or Markdown to start writing.
      </div>
    );
  }

  return (
    <article className="min-h-[280px] p-6 text-[15px]">
      {blocks.map((block, idx) => renderBlock(block, idx))}
    </article>
  );
}
