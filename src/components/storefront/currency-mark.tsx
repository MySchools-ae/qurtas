import { useState } from "react";
import { useCurrency } from "@/lib/currency";

export function CurrencyMark({ className = "" }: { className?: string }) {
  const { mark } = useCurrency();
  const [broken, setBroken] = useState(false);

  if (mark.icon && !broken) {
    return (
      <img
        src={mark.icon}
        alt=""
        onError={() => setBroken(true)}
        className={`inline-block h-[0.72em] w-auto shrink-0 object-contain align-[-0.02em] ${className}`}
      />
    );
  }

  return (
    <span dir="ltr" className="whitespace-nowrap">
      {mark.code}
    </span>
  );
}
