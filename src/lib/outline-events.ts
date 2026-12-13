const OUTLINE_EVENT = "kunal-os:outline-changed";

export function emitOutlineChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OUTLINE_EVENT));
  }
}

export function subscribeOutlineChanged(handler: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(OUTLINE_EVENT, handler);
  return () => window.removeEventListener(OUTLINE_EVENT, handler);
}
