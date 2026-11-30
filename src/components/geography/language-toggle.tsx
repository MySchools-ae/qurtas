import { useId } from "react";
import { useLang } from "@/lib/i18n";

function EnglishFlagSvg({ clipId }: { clipId: string }) {
  return (
    <svg viewBox="0 0 32 32" className="h-[22px] w-[22px] rounded-full" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle cx="16" cy="16" r="16" />
        </clipPath>
        <clipPath id={`${clipId}-l`}>
          <rect x="0" y="0" width="16" height="32" />
        </clipPath>
        <clipPath id={`${clipId}-r`}>
          <rect x="16" y="0" width="16" height="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {/* Left half: US Stars & Stripes */}
        <g clipPath={`url(#${clipId}-l)`}>
          <rect width="16" height="32" fill="#FFFFFF" />
          <rect y="0" width="16" height="2.6" fill="#C8102E" />
          <rect y="5.2" width="16" height="2.6" fill="#C8102E" />
          <rect y="10.4" width="16" height="2.6" fill="#C8102E" />
          <rect y="15.6" width="16" height="2.6" fill="#C8102E" />
          <rect y="20.8" width="16" height="2.6" fill="#C8102E" />
          <rect y="26" width="16" height="2.6" fill="#C8102E" />
          <rect y="30.6" width="16" height="1.4" fill="#C8102E" />
          <rect width="16" height="16.5" fill="#1B3668" />
          <g fill="#FFFFFF">
            <circle cx="3.5" cy="3.5" r="0.9" />
            <circle cx="7.5" cy="3.5" r="0.9" />
            <circle cx="11.5" cy="3.5" r="0.9" />
            <circle cx="5.5" cy="6.5" r="0.9" />
            <circle cx="9.5" cy="6.5" r="0.9" />
            <circle cx="13.5" cy="6.5" r="0.9" />
            <circle cx="3.5" cy="9.5" r="0.9" />
            <circle cx="7.5" cy="9.5" r="0.9" />
            <circle cx="11.5" cy="9.5" r="0.9" />
            <circle cx="5.5" cy="12.5" r="0.9" />
            <circle cx="9.5" cy="12.5" r="0.9" />
            <circle cx="13.5" cy="12.5" r="0.9" />
          </g>
        </g>
        {/* Right half: UK Union Jack */}
        <g clipPath={`url(#${clipId}-r)`}>
          <rect x="16" width="16" height="32" fill="#012169" />
          <path d="M16 0 L32 32 M32 0 L16 32" stroke="#FFFFFF" strokeWidth="5.5" />
          <path d="M16 0 L32 32 M32 0 L16 32" stroke="#C8102E" strokeWidth="2.5" />
          <rect x="16" y="12.5" width="16" height="7" fill="#FFFFFF" />
          <rect x="16" y="0" width="3.5" height="32" fill="#FFFFFF" />
          <rect x="16" y="14" width="16" height="4" fill="#C8102E" />
          <rect x="15.2" y="0" width="2.4" height="32" fill="#C8102E" />
        </g>
      </g>
    </svg>
  );
}

function ArabicFlagSvg({ clipId }: { clipId: string }) {
  return (
    <svg viewBox="0 0 32 32" className="h-[22px] w-[22px] rounded-full" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle cx="16" cy="16" r="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="9.5" y="0" width="22.5" height="10.7" fill="#00732F" />
        <rect x="9.5" y="10.7" width="22.5" height="10.6" fill="#FFFFFF" />
        <rect x="9.5" y="21.3" width="22.5" height="10.7" fill="#111111" />
        <rect x="0" y="0" width="9.5" height="32" fill="#CE1126" />
      </g>
    </svg>
  );
}

export function LanguageToggle() {
  const { isAr, toggleLang } = useLang();
  const clipId = useId();
  const label = isAr ? "Switch to English" : "التبديل إلى العربية";

  return (
    <button
      type="button"
      dir="ltr"
      role="switch"
      aria-checked={!isAr}
      aria-label={label}
      title={label}
      onClick={toggleLang}
      className="relative h-8 w-14 shrink-0 cursor-pointer overflow-hidden rounded-full border border-border/70 bg-accent/80 p-0 shadow-inner transition-colors duration-300 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={`absolute top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full bg-card shadow-md ring-1 ring-foreground/10 transition-all duration-300 ease-out ${
          isAr ? "left-[25px]" : "left-[2px]"
        }`}
      >
        {isAr ? <EnglishFlagSvg clipId={clipId} /> : <ArabicFlagSvg clipId={clipId} />}
      </span>
    </button>
  );
}