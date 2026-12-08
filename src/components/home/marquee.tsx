import { useEffect, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

/** Starts playing after mount unless the visitor prefers reduced motion. */
export function useMarqueePlayback() {
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPlaying(true);
    setStarted(true);
  }, []);
  return {
    playing,
    started,
    toggle: () => {
      setStarted(true);
      setPlaying((value) => !value);
    },
  };
}

export function MarqueeToggle({
  playing,
  onToggle,
  subject,
}: {
  playing: boolean;
  onToggle: () => void;
  subject: { ar: string; en: string };
}) {
  const { t } = useLang();
  return (
    <Button variant="outline" size="sm" className="rounded-full" onClick={onToggle}>
      {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      {playing
        ? t(`إيقاف ${subject.ar}`, `Pause ${subject.en}`)
        : t(`تشغيل ${subject.ar}`, `Play ${subject.en}`)}
    </Button>
  );
}

/**
 * Continuous horizontal strip. Moves right-to-left in Arabic and left-to-right
 * in English, and pauses while hovered or focused.
 */
export function Marquee<T>({
  items,
  getKey,
  render,
  minItems,
  secondsPerItem = 6,
  label,
  playing,
  started,
}: {
  items: T[];
  getKey: (item: T) => string | number;
  render: (item: T, duplicate: boolean) => ReactNode;
  minItems: number;
  secondsPerItem?: number;
  label: string;
  playing: boolean;
  started: boolean;
}) {
  const { isAr, dir } = useLang();
  if (!items.length) return null;
  const repeats = Math.max(1, Math.ceil(minItems / items.length));
  const group = Array.from({ length: repeats }, (_, copy) =>
    items.map((item) => ({ item, copy })),
  ).flat();
  return (
    <div
      className="marquee"
      dir="ltr"
      role="group"
      aria-label={label}
      data-state={!started ? "idle" : playing ? "running" : "paused"}
      data-direction={isAr ? "left" : "right"}
      style={{ ["--marquee-duration" as string]: `${group.length * secondsPerItem}s` }}
    >
      <div className="marquee-track">
        {[0, 1].map((half) => (
          <div key={half} className="marquee-group" aria-hidden={half === 1 ? true : undefined}>
            {group.map(({ item, copy }) => (
              <div
                key={`${getKey(item)}-${copy}`}
                dir={dir}
                className="marquee-item"
                aria-hidden={half === 0 && copy > 0 ? true : undefined}
              >
                {render(item, half === 1 || copy > 0)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
