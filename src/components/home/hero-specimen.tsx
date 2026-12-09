import { useCallback, useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Globe2, Pause, Play, Shuffle, ShieldCheck } from "lucide-react";
import type { Country } from "@/lib/geography";
import { noteDisplayName, type HomeNote } from "@/lib/home";
import { useLang } from "@/lib/i18n";

/** Hero showcase: a different published banknote on every visit, linking to its record. */
export function HeroSpecimen({
  notes,
  countries,
  seed,
}: {
  notes: HomeNote[];
  countries: Country[];
  seed: number;
}) {
  const { t, pick } = useLang();
  const candidates = notes.filter((note) => note.front_face);
  const [index, setIndex] = useState(() =>
    Math.min(candidates.length - 1, Math.floor(seed * candidates.length)),
  );
  const [tilt, setTilt] = useState<CSSProperties>({});
  const [playing, setPlaying] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const note = candidates[index] ?? candidates[0];
  const country = note ? countries.find((item) => item.id === note.country_id) : undefined;

  const shuffle = useCallback(() => {
    if (candidates.length < 2) return;
    setIndex((current) => {
      const next = Math.floor(Math.random() * (candidates.length - 1));
      return next >= current ? next + 1 : next;
    });
  }, [candidates.length]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!motion.matches);
    const onChange = () => setPlaying(!motion.matches);
    motion.addEventListener("change", onChange);
    return () => motion.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!playing || hovered || focused || candidates.length < 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) shuffle();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [playing, hovered, focused, candidates.length, shuffle]);
  function move(event: MouseEvent<HTMLAnchorElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    setTilt({
      ["--tilt-x" as string]: `${(-y * 10).toFixed(2)}deg`,
      ["--tilt-y" as string]: `${(x * 12).toFixed(2)}deg`,
      ["--sheen" as string]: `${(100 - (x + 0.5) * 100).toFixed(1)}%`,
    });
  }

  return (
    <div
      className="hero-specimen"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      aria-label={
        note ? noteDisplayName(note, pick) : t("عملة ورقية من موسوعة قرطاس", "A banknote from QurtaPedia")
      }
    >
      <span className="hero-specimen-label">
        <ShieldCheck className="size-4" />
        {t("توثيق بصري ومراجع كتالوجية", "Visual records & catalog references")}
      </span>
      {candidates.length > 1 && (
        <div className="hero-controls">
          <button type="button" className="hero-shuffle" onClick={() => setPlaying((value) => !value)}>
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {playing ? t("إيقاف التبديل", "Pause slideshow") : t("تشغيل التبديل", "Play slideshow")}
          </button>
          <button type="button" className="hero-shuffle" onClick={() => { setPlaying(false); shuffle(); }}>
            <Shuffle className="size-3.5" />
            {t("ورقة أخرى", "Another note")}
          </button>
        </div>
      )}
      {note?.front_face ? (
        <Link
          key={note.id}
          to="/qurtapedia/$slug"
          params={{ slug: note.slug }}
          search={{ from: "home" }}
          className="hero-note-frame"
          style={tilt}
          onMouseMove={move}
          onMouseLeave={() => setTilt({})}
        >
          <img
            src={note.front_face}
            alt={noteDisplayName(note, pick)}
            fetchPriority="high"
            className="max-h-72 w-full object-contain"
          />
          <span className="mt-4 flex items-center justify-between gap-3 text-xs text-paper/70">
            <span>
              {pick(country?.political_name_ar, country?.political_name_en) ||
                pick(country?.name_ar, country?.name_en)}
            </span>
            <span dir="ltr">{note.q_id}</span>
          </span>
        </Link>
      ) : (
        <Globe2 className="mx-auto size-40 text-gold" />
      )}
      <span className="hero-seal" aria-hidden="true">
        Q
      </span>
    </div>
  );
}
