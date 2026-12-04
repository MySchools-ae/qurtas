import { useState } from "react";
import { useCurrency } from "@/lib/currency";

export function CurrencyMark({ className = "size-5" }: { className?: string }) {
  const { mark } = useCurrency();
  const [broken, setBroken] = useState(false);

  if (mark.icon && !broken) {
    return (
      <img
        src={mark.icon}
        alt=""
        onError={() => setBroken(true)}
        className={`inline-block shrink-0 object-contain ${className}`}
      />
    );
  }

  return (
    <span dir="ltr" className="whitespace-nowrap">
      {mark.code}
    </span>
  );
}
