"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface SelectOption<T extends string> { value: T; label: string }

export function Select<T extends string>({ value, options, onChange, ariaLabel, disabled = false, className = "" }: {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || options.length === 0) return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
      } else if (event.key === "Home") setActiveIndex(0);
      else if (event.key === "End") setActiveIndex(options.length - 1);
      else setActiveIndex((current) => (current + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(activeIndex);
      else { setActiveIndex(selectedIndex); setOpen(true); }
    }
  }

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button type="button" role="combobox" aria-label={ariaLabel} aria-haspopup="listbox"
        aria-expanded={open} aria-controls={`${id}-list`} aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        disabled={disabled} onKeyDown={onKeyDown} onBlur={() => setOpen(false)}
        onClick={() => { setActiveIndex(selectedIndex); setOpen((current) => !current); }}
        className="flex h-full min-h-9 w-full items-center justify-between gap-3 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-left text-sm text-[#161616] hover:border-[#0f62fe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f62fe] disabled:opacity-50">
        <span className="truncate">{options[selectedIndex]?.label ?? "Select"}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[#525252]" aria-hidden="true" />
      </button>
      {open ? (
        <div id={`${id}-list`} role="listbox" aria-label={ariaLabel}
          className="absolute left-0 top-full z-50 mt-1 max-h-64 min-w-full overflow-y-auto rounded-md border border-[#e0e0e0] bg-white p-1 shadow-lg">
          {options.map((option, index) => (
            <div key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={option.value === value}
              onMouseEnter={() => setActiveIndex(index)} onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
              className={`flex cursor-pointer items-center gap-2 rounded-[3px] px-2.5 py-2 text-sm whitespace-nowrap ${
                activeIndex === index ? "bg-[#edf5ff] text-[#0f62fe]" : "text-[#161616] hover:bg-[#f4f4f4]"
              }`}>
              <Check className={`h-3.5 w-3.5 ${option.value === value ? "opacity-100" : "opacity-0"}`} aria-hidden="true" />
              {option.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
