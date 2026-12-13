"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import type { NoteDocument } from "@/lib/note-doc";
import type { NoteDto } from "@/types/domain";

export type SaveState = "saved" | "dirty" | "saving" | "failed" | "conflict";

export function useNotePersistence(
  topicId: string,
  initialVersion: number | null,
  initialDoc: NoteDocument,
  readOnly: boolean
) {
  const [version, setVersion] = useState<number | null>(initialVersion);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictVersion, setConflictVersion] = useState<number | null>(null);
  const savingRef = useRef(false);
  const versionRef = useRef(version);
  const lastSavedRef = useRef(JSON.stringify(initialDoc));

  useEffect(() => {
    versionRef.current = version;
  }, [version]);

  const persistDoc = useCallback(
    async (targetDoc: NoteDocument, overrideVersion?: number | null) => {
      if (readOnly || savingRef.current) return;

      const serialized = JSON.stringify(targetDoc);
      if (overrideVersion === undefined && serialized === lastSavedRef.current) {
        setSaveState("saved");
        return;
      }

      savingRef.current = true;
      setSaveState("saving");
      setErrorMsg(null);
      try {
        const expected =
          overrideVersion !== undefined ? overrideVersion : versionRef.current;
        const saved = await apiFetch<NoteDto>(`/api/v1/topics/${topicId}/note`, {
          method: "PUT",
          body: JSON.stringify({ expectedVersion: expected, content: targetDoc }),
        });
        lastSavedRef.current = serialized;
        setVersion(saved.version);
        setConflictVersion(null);
        setSaveState("saved");
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 409) {
          setConflictVersion(
            typeof err.details?.version === "number" ? err.details.version : null
          );
          setSaveState("conflict");
          setErrorMsg(err.message);
        } else {
          setSaveState("failed");
          setErrorMsg(err instanceof Error ? err.message : "Failed to save note.");
        }
      } finally {
        savingRef.current = false;
      }
    },
    [readOnly, topicId]
  );

  const markDirty = useCallback((nextDoc: NoteDocument) => {
    const isSame = JSON.stringify(nextDoc) === lastSavedRef.current;
    setSaveState(isSame ? "saved" : "dirty");
    setErrorMsg(null);
  }, []);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveState === "dirty" || saveState === "failed" || saveState === "conflict") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  const markServerSynced = useCallback((syncedDoc: NoteDocument) => {
    lastSavedRef.current = JSON.stringify(syncedDoc);
  }, []);

  return {
    version,
    setVersion,
    saveState,
    setSaveState,
    errorMsg,
    setErrorMsg,
    conflictVersion,
    setConflictVersion,
    persistDoc,
    markDirty,
    markServerSynced,
  };
}
