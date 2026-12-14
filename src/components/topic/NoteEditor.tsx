"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { BookOpen, Columns2, FileCode2, Pencil, Save } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NoteReader } from "@/components/topic/NoteReader";
import { NoteSaveStatus } from "@/components/topic/NoteSaveStatus";
import { NoteStatusBanner } from "@/components/topic/NoteStatusBanner";
import { NoteToolbar } from "@/components/topic/NoteToolbar";
import { useNotePersistence } from "@/components/topic/useNotePersistence";
import { apiFetch } from "@/lib/api-client";
import { markdownToNoteDoc, noteDocToMarkdown } from "@/lib/markdown";
import { EMPTY_NOTE_DOC, type NoteDocument } from "@/lib/note-doc";
import type { NoteDto } from "@/types/domain";

type ViewMode = "edit" | "markdown" | "preview" | "reader";

export function NoteEditor({
  topicId,
  initialNote,
  readOnly,
}: {
  topicId: string;
  initialNote: NoteDto | null;
  readOnly: boolean;
}) {
  const initialDoc = (initialNote?.content as NoteDocument | undefined) ?? EMPTY_NOTE_DOC;
  const [doc, setDoc] = useState<NoteDocument>(initialDoc);
  const [mdText, setMdText] = useState(() => noteDocToMarkdown(initialDoc));
  const [mode, setMode] = useState<ViewMode>("reader");

  const {
    setVersion, saveState, setSaveState, errorMsg, setErrorMsg,
    conflictVersion, setConflictVersion, persistDoc, markDirty, markServerSynced,
  } = useNotePersistence(topicId, initialNote?.version ?? null, initialDoc, readOnly);
  const markDirtyRef = useRef(markDirty);
  useEffect(() => {
    markDirtyRef.current = markDirty;
  });

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [StarterKit.configure({ link: { openOnClick: false, autolink: true } })],
    content: doc,
    onUpdate: ({ editor: ed }) => {
      if (readOnly) return;
      const next = ed.getJSON() as NoteDocument;
      setDoc(next);
      markDirtyRef.current(next);
    },
  });

  function switchMode(next: ViewMode) {
    if (next === mode) return;
    if (mode === "edit" && editor) {
      const current = editor.getJSON() as NoteDocument;
      setDoc(current);
      setMdText(noteDocToMarkdown(current));
    } else if (mode === "markdown" || mode === "preview") {
      const parsed = markdownToNoteDoc(mdText);
      setDoc(parsed);
      editor?.commands.setContent(parsed, { emitUpdate: false });
    }
    setMode(next);
  }
  async function handleReloadServerCopy() {
    const latest = await apiFetch<NoteDto | null>(`/api/v1/topics/${topicId}/note`);
    const fresh = (latest?.content as NoteDocument | undefined) ?? EMPTY_NOTE_DOC;
    setDoc(fresh);
    setMdText(noteDocToMarkdown(fresh));
    editor?.commands.setContent(fresh, { emitUpdate: false });
    markServerSynced(fresh);
    setVersion(latest?.version ?? null);
    setConflictVersion(null);
    setErrorMsg(null);
    setSaveState("saved");
  }

  const modeBtn = (m: ViewMode, label: string, icon: ReactNode) => (
    <button
      key={m}
      type="button"
      onClick={() => switchMode(m)}
      aria-label={label}
      title={label}
      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-[4px] px-2.5 text-xs font-medium transition-colors ${
        mode === m ? "bg-[#0f62fe] text-white shadow-2xs" : "text-[#525252] hover:bg-white hover:text-[#161616]"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  const mdTextarea = (
    <textarea
      aria-label="Markdown note editor"
      value={mdText}
      onChange={(e) => {
        setMdText(e.target.value);
        const parsed = markdownToNoteDoc(e.target.value);
        setDoc(parsed);
        markDirty(parsed);
      }}
      placeholder="# Heading&#10;&#10;Write **Markdown** notes here..."
      className="min-h-[calc(100dvh-16rem)] w-full flex-1 resize-y bg-white p-4 font-mono text-sm leading-6 text-[#161616] focus:outline-none"
    />
  );

  return (
    <section className="flex min-h-[calc(100dvh-12rem)] flex-1 flex-col rounded-md border border-[#e0e0e0] bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0e0e0] px-4 py-3">
        <div role="tablist" aria-label="Note mode" className="flex flex-wrap gap-1.5 rounded-md border border-[#e0e0e0] bg-[#f4f4f4] p-1">
          {!readOnly ? modeBtn("edit", "Edit", <Pencil className="h-4 w-4" aria-hidden="true" />) : null}
          {!readOnly ? modeBtn("markdown", "Markdown", <FileCode2 className="h-4 w-4" aria-hidden="true" />) : null}
          {!readOnly ? modeBtn("preview", "Split Preview", <Columns2 className="h-4 w-4" aria-hidden="true" />) : null}
          {modeBtn("reader", "Reader", <BookOpen className="h-4 w-4" aria-hidden="true" />)}
        </div>
        <div className="flex items-center gap-3">
          <NoteSaveStatus saveState={saveState} />
          {!readOnly && (mode !== "reader" || saveState !== "saved") ? (
            <button
              type="button"
              disabled={saveState === "saving" || saveState === "saved"}
              onClick={() => void persistDoc(doc)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[#0f62fe] px-3.5 text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-45"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saveState === "saving" ? "Saving..." : "Save"}</span>
            </button>
          ) : null}
        </div>
      </div>
      {errorMsg ? <NoteStatusBanner errorMsg={errorMsg} isConflict={saveState === "conflict"} conflictVersion={conflictVersion} onReloadServer={() => void handleReloadServerCopy()} onOverwrite={(v) => void persistDoc(doc, v)} onRetry={() => void persistDoc(doc)} /> : null}
      {mode === "edit" ? <><NoteToolbar editor={editor} disabled={readOnly} /><EditorContent editor={editor} className="flex flex-1 flex-col" /></> : null}
      {mode === "markdown" ? mdTextarea : null}
      {mode === "preview" ? <div className="grid flex-1 divide-y divide-[#e0e0e0] md:grid-cols-2 md:divide-x md:divide-y-0">{mdTextarea}<div className="flex flex-col bg-[#f4f4f4]/40"><NoteReader doc={doc} /></div></div> : null}
      {mode === "reader" ? <NoteReader doc={doc} /> : null}
    </section>
  );
}
