import { useState, type CSSProperties, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Globe2, Shuffle, ShieldCheck } from "lucide-react";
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
  const note = candidates[index] ?? candidates[0];
  const country = note ? countries.find((item) => item.id === note.country_id) : undefined;

  function shuffle() {
    if (candidates.length < 2) return;
    setIndex((current) => {
      const next = Math.floor(Math.random() * (candidates.length - 1));
      return next >= current ? next + 1 : next;
    });
  }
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
      aria-label={
        note ? noteDisplayName(note, pick) : t("عملة ورقية من موسوعة قرطاس", "A banknote from QurtaPedia")
      }
    >
      <span className="hero-specimen-label">
        <ShieldCheck className="size-4" />
        {t("توثيق بصري ومراجع كتالوجية", "Visual records & catalog references")}
      </span>
      {candidates.length > 1 && (
        <button type="button" className="hero-shuffle" onClick={shuffle}>
          <Shuffle className="size-3.5" />
          {t("ورقة أخرى", "Another note")}
        </button>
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
