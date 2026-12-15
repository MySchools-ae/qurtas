import { Moon, Sun } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

/** Day/night switch shaped like the language toggle. */
export function ThemeToggle() {
  const { t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const label = dark
    ? t("التبديل إلى الوضع النهاري", "Switch to day mode")
    : t("التبديل إلى الوضع الليلي", "Switch to night mode");
  return (
    <button
      type="button"
      dir="ltr"
      role="switch"
      aria-checked={dark}
      aria-label={label}
      title={label}
      data-testid="theme-toggle"
      onClick={toggleTheme}
      className="relative h-8 w-14 shrink-0 cursor-pointer overflow-hidden rounded-full border border-border/70 bg-accent/80 p-0 shadow-inner transition-colors duration-300 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={`absolute top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-card text-gold shadow-md ring-1 ring-foreground/10 transition-all duration-300 ease-out ${
          dark ? "left-[25px]" : "left-[2px]"
        }`}
      >
        {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
      </span>
    </button>
  );
}
