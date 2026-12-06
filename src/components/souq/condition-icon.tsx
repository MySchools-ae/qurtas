import type { ReactNode } from "react";
import { conditionTone, normalizeConditionIcon } from "@/lib/condition-guide";
import { cn } from "@/lib/utils";

function Banknote({ children }: { children?: ReactNode }) {
  return (
    <>
      <rect x="4" y="12" width="40" height="25" rx="3" />
      <rect x="8" y="16" width="32" height="17" rx="1.5" opacity="0.55" />
      <circle cx="24" cy="24.5" r="4" opacity="0.55" />
      {children}
    </>
  );
}

function Markings({ icon }: { icon: string }) {
  switch (icon) {
    case "special-serial":
      return <Banknote><path d="M9 29h30" opacity="0.35" /><text x="24" y="28" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" stroke="none">123456</text></Banknote>;
    case "polymer":
      return <Banknote><path d="M24 15v18M18 20h12M18 28h12" opacity="0.55" /><path d="M36 5l6 2v5c0 4-3 7-6 8-3-1-6-4-6-8V7z" /><text x="36" y="14" textAnchor="middle" fontSize="7" fontWeight="700" fill="currentColor" stroke="none">P</text></Banknote>;
    case "security-tape":
      return <Banknote><path d="M23 13v23M27 13v23" strokeWidth="2.6" /><path d="M24 18h2M24 24h2M24 30h2" stroke="var(--card)" strokeWidth="1" /></Banknote>;
    case "stamp":
      return <><path d="M8 35h23" strokeDasharray="2 3" /><circle cx="29" cy="27" r="10" /><circle cx="29" cy="27" r="6" opacity="0.55" /><path d="M29 5v9M25 11l4 4 4-4M19 16l5 3" /></>;
    case "governor-signature":
      return <><path d="M7 32c7-11 5 8 12-4s2 9 9-2 3 5 10-1" /><path d="M31 7l10 10-6 6-10-10zM25 13l-4 4 4 4" /><path d="M34 10l4 4" opacity="0.55" /></>;
    case "writing":
      return <Banknote><path d="M15 30l15-15 5 5-15 15-7 2zM29 16l3-3 5 5-3 3" /><path d="M13 37l5-2-3-3z" /></Banknote>;
    case "highlighter":
      return <Banknote><path d="M11 28h22" strokeWidth="5" opacity="0.35" /><path d="M28 8l9 9-12 12-9-9zM16 20l-4 4 9 9 4-4" /></Banknote>;
    case "light-ink":
      return <Banknote><path d="M32 14c-1 5-6 6-5 10 1 5 8 4 8 0 0-3-2-6-3-10z" /><circle cx="15" cy="20" r="1.5" fill="currentColor" /><circle cx="17" cy="29" r="1" fill="currentColor" /></Banknote>;
    case "heavy-ink":
      return <Banknote><path d="M24 14l3 5 6-2-1 6 6 3-6 3 1 6-6-2-3 5-3-5-6 2 1-6-6-3 6-3-1-6 6 2z" fill="currentColor" fillOpacity="0.22" /><circle cx="24" cy="25" r="6" fill="currentColor" fillOpacity="0.35" /></Banknote>;
    case "adhesive":
      return <Banknote><path d="M11 17l25 12-4 8-25-12z" fill="currentColor" fillOpacity="0.16" /><path d="M11 17l25 12-4 8-25-12zM17 19l-4 8M30 26l-4 8" /></Banknote>;
    case "dirt":
      return <Banknote><circle cx="14" cy="20" r="2" fill="currentColor" fillOpacity="0.3" /><circle cx="33" cy="29" r="3" fill="currentColor" fillOpacity="0.3" /><circle cx="31" cy="18" r="1.4" fill="currentColor" /><circle cx="16" cy="30" r="1" fill="currentColor" /><path d="M10 25l5 2M32 24l6-2" opacity="0.55" /></Banknote>;
    case "burn":
      return <Banknote><path d="M26 12c1 6-6 7-4 13 1 3 3 3 3 3-1-5 5-6 5-10 5 4 7 8 5 13-2 6-12 8-17 3-7-7 0-14 8-22z" fill="currentColor" fillOpacity="0.16" /><path d="M26 12c1 6-6 7-4 13 1 3 3 3 3 3-1-5 5-6 5-10 5 4 7 8 5 13-2 6-12 8-17 3-7-7 0-14 8-22z" /></Banknote>;
    case "rounded-corner":
      return <><path d="M6 36V16a8 8 0 018-8h28v28z" /><path d="M6 11v-5M3 8l6 6M42 37v5M36 39l6-6" /><path d="M14 8a8 8 0 00-8 8" strokeWidth="2.5" /></>;
    case "folds":
      return <Banknote><path d="M13 13l22 23M33 13L15 35M7 26l33-8" /><path d="M13 13l5 1-4 4M33 13l-5 2 3 4" opacity="0.55" /></Banknote>;
    case "center-fold":
      return <Banknote><path d="M24 11v27" strokeDasharray="3 2" strokeWidth="2.2" /><path d="M18 19l6-4 6 4M18 31l6 4 6-4" opacity="0.55" /></Banknote>;
    case "serrated":
      return <><path d="M5 13h30l4 4-4 4 4 4-4 4 4 4-4 4H5z" /><path d="M10 18h19M10 25h13M10 32h19" opacity="0.55" /></>;
    case "not-flat":
      return <><path d="M5 15c6-6 10 6 16 0s10 6 16 0 6 0 6 0v22c-6 6-10-6-16 0s-10-6-16 0-6 0-6 0z" /><path d="M6 23c6-6 10 6 16 0s10 6 16 0M6 30c6-6 10 6 16 0s10 6 16 0" opacity="0.55" /></>;
    case "ruptured":
      return <><path d="M5 12h38v8l-7 4 6 4-8 4 4 5H5V27l7-4-6-4 8-3z" /><path d="M12 9l7 8-6 6 8 6-5 10" strokeWidth="2.3" /></>;
    case "uncut":
      return <><rect x="3" y="10" width="20" height="28" rx="2" /><rect x="25" y="10" width="20" height="28" rx="2" /><path d="M24 8v32" strokeDasharray="2 2" /><circle cx="13" cy="24" r="4" opacity="0.55" /><circle cx="35" cy="24" r="4" opacity="0.55" /><path d="M7 34l32-20M39 12l3-3M10 36l-3 3" /></>;
    case "pinhole":
      return <Banknote><circle cx="16" cy="21" r="2.2" fill="currentColor" /><circle cx="30" cy="29" r="1.8" fill="currentColor" /><path d="M34 5l6 6-8 8-6-6zM26 13l-5 5M38 9l4-4" /></Banknote>;
    case "stapler-holes":
      return <Banknote><rect x="12" y="18" width="8" height="3" rx="1.5" fill="currentColor" /><rect x="28" y="28" width="8" height="3" rx="1.5" fill="currentColor" /><path d="M9 8h25a5 5 0 015 5H14a5 5 0 01-5-5zM14 13v5h25v-5" /></Banknote>;
    case "puncture":
      return <Banknote><circle cx="25" cy="25" r="7" fill="currentColor" fillOpacity="0.18" /><circle cx="25" cy="25" r="5" /><path d="M25 13v4M25 33v4M13 25h4M33 25h4" /></Banknote>;
    case "limited":
      return <><path d="M12 5h24M12 43h24M15 5c0 10 3 13 9 19-6 6-9 9-9 19M33 5c0 10-3 13-9 19 6 6 9 9 9 19" /><path d="M18 11h12c0 5-3 7-6 10-3-3-6-5-6-10zM18 37c0-5 3-7 6-10 3 3 6 5 6 10z" fill="currentColor" fillOpacity="0.2" /></>;
    case "special-choice":
      return <><path d="M24 5l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" /><path d="M24 14c4-5 11 0 8 5l-8 8-8-8c-3-5 4-10 8-5z" fill="currentColor" fillOpacity="0.18" /></>;
    case "withdrawn":
      return <Banknote><circle cx="24" cy="24" r="18" strokeWidth="2.3" /><path d="M11 11l26 26" strokeWidth="2.8" /></Banknote>;
    case "rare":
      return <><path d="M14 5h20l9 11-19 27L5 16z" /><path d="M5 16h38M14 5l-3 11 13 27 13-27-3-11M11 16l13-11 13 11" /><path d="M20 43h8" opacity="0.55" /></>;
    case "replacement":
      return <><rect x="6" y="13" width="36" height="25" rx="3" /><path d="M13 12a16 16 0 0127-5l3 3M43 3v7h-7M35 40a16 16 0 01-27 5l-3-3M5 49v-7h7" /><text x="24" y="31" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor" stroke="none">R</text></>;
    case "memorial":
      return <><circle cx="24" cy="22" r="15" /><circle cx="24" cy="22" r="10" opacity="0.55" /><path d="M24 14l2.5 5 5.5.8-4 4 1 5.7-5-2.7-5 2.7 1-5.7-4-4 5.5-.8z" fill="currentColor" fillOpacity="0.2" /><path d="M17 34l-3 11 10-6 10 6-3-11" /></>;
    case "certificate":
      return <><rect x="7" y="4" width="34" height="32" rx="3" /><path d="M13 12h22M13 18h15M13 24h11" opacity="0.55" /><circle cx="32" cy="30" r="7" /><path d="M28 36l-2 9 6-4 6 4-2-9M29 30l2 2 4-5" /></>;
    case "shipping-refund":
      return <><path d="M4 12h25v23H4zM29 20h8l7 8v7H29z" /><circle cx="13" cy="37" r="4" /><circle cx="36" cy="37" r="4" /><path d="M9 21h13M15 16v10M34 23h4l3 4h-7z" /><path d="M2 17h5M1 23h5M3 29h4" opacity="0.55" /></>;
    default:
      return <Banknote><path d="M24 12v25" strokeDasharray="3 2" /></Banknote>;
  }
}

export function ConditionIcon({ icon, className }: { icon: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("condition-tone size-5 shrink-0", className)}
      data-condition-tone={conditionTone(icon)}
      aria-hidden="true"
    >
      <Markings icon={normalizeConditionIcon(icon)} />
    </svg>
  );
}
