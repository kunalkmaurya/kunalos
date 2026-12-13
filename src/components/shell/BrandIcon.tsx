export function BrandIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#161616" />
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="5.5"
        stroke="#0f62fe"
        strokeWidth="1.5"
        strokeOpacity="0.8"
      />
      <path
        d="M10 8.5V23.5M10 16L21.5 8.5M14.5 13L22 23.5"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22.5" cy="9" r="2.2" fill="#0f62fe" />
    </svg>
  );
}
