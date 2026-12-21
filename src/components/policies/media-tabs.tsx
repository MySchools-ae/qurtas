import { Link } from "@tanstack/react-router";
import { Images, FileText } from "lucide-react";
import { useLang } from "@/lib/i18n";
export function MediaTabs({ policies = false }: { policies?: boolean }) {
  const { t } = useLang();
  return (
    <nav
      aria-label={t("أقسام مكتبة الوسائط", "Media library sections")}
      className="mb-8 flex flex-wrap gap-2 border-b pb-4"
    >
      <Link
        to="/media-library"
        search={{}}
        aria-current={!policies ? "page" : undefined}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${!policies ? "border-gold bg-gold/10 text-gold" : "border-border"}`}
      >
        <Images className="size-4" />
        {t("الوسائط والهوية", "Media & identity")}
      </Link>
      <Link
        to="/media-library"
        search={{ tab: "policies" }}
        aria-current={policies ? "page" : undefined}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${policies ? "border-gold bg-gold/10 text-gold" : "border-border"}`}
      >
        <FileText className="size-4" />
        {t("سياسات الموقع", "Site policies")}
      </Link>
    </nav>
  );
}
