"use client";

import { useCallback, useEffect, useState } from "react";

type Scheme = "light" | "dark";

function getSystemScheme(): Scheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getEffectiveScheme(): Scheme {
  if (typeof document === "undefined") return "light";
  const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
  if (meta === "light" || meta === "dark") return meta;
  return getSystemScheme();
}

function ThemeIcon({ dark }: { dark: boolean }) {
  if (dark) {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="8" r="3" />
        <line x1="8" y1="1.5" x2="8" y2="3" />
        <line x1="8" y1="13" x2="8" y2="14.5" />
        <line x1="1.5" y1="8" x2="3" y2="8" />
        <line x1="13" y1="8" x2="14.5" y2="8" />
        <line x1="3.4" y1="3.4" x2="4.45" y2="4.45" />
        <line x1="11.55" y1="11.55" x2="12.6" y2="12.6" />
        <line x1="12.6" y1="3.4" x2="11.55" y2="4.45" />
        <line x1="4.45" y1="11.55" x2="3.4" y2="12.6" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.5 9.8A5.5 5.5 0 0 1 6.2 2.5a5.5 5.5 0 1 0 7.3 7.3Z" />
    </svg>
  );
}

export function ThemeToggle() {
  const [scheme, setScheme] = useState<Scheme>("light");

  useEffect(() => {
    const sync = () => setScheme(getEffectiveScheme());
    sync();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", sync);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute("content", e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark");
        sync();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const target: Scheme = scheme === "dark" ? "light" : "dark";
    const system = getSystemScheme();
    const meta = document.querySelector('meta[name="color-scheme"]');

    try {
      if (target === system) {
        localStorage.removeItem("color-scheme");
        meta?.setAttribute("content", "light dark");
      } else {
        localStorage.setItem("color-scheme", target);
        meta?.setAttribute("content", target);
      }
    } catch {
      meta?.setAttribute("content", target);
    }
    setScheme(target);
  }, [scheme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key.toLowerCase() !== "t") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      toggleTheme();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleTheme]);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={scheme === "dark" ? "Switch to light theme (T)" : "Switch to dark theme (T)"}
      title={scheme === "dark" ? "Switch to light theme (T)" : "Switch to dark theme (T)"}
      className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-[#525252] text-white hover:bg-[#353535]"
    >
      <ThemeIcon dark={scheme === "dark"} />
    </button>
  );
}
