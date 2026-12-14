import defaultLogo from "@/assets/qurtas-logo.png.asset.json";
import { useLang } from "@/lib/i18n";
import { useSiteIdentity } from "@/lib/site-identity";
import { cn } from "@/lib/utils";

/** The site logo; the admin replaces it from the media library. */
export function SiteLogo({ className }: { className?: string }) {
  const { t } = useLang();
  const { logo } = useSiteIdentity();
  return (
    <img
      data-testid="site-logo"
      src={logo ?? defaultLogo.url}
      alt={t("قرطاس", "Qurtas")}
      className={cn("h-14 w-auto max-w-full object-contain", className)}
    />
  );
}
