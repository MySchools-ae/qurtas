import { Link } from "@tanstack/react-router";
import { Images, FileText, Award } from "lucide-react";
import { useLang } from "@/lib/i18n";
export function MediaTabs({ tab = "media" }: { tab?: "media" | "policies" | "guides" }) {
  const policies = tab === "policies";
  const media = tab === "media";
  const guides = tab === "guides";
  const { t } = useLang();
  return (
    <nav
      aria-label={t("أقسام مكتبة الوسائط", "Media library sections")}
      className="mb-8 flex flex-wrap gap-2 border-b pb-4"
    >
      <Link
        to="/media-library"
        search={{}}
        aria-current={media ? "page" : undefined}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${media ? "border-gold bg-gold/10 text-gold" : "border-border"}`}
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
      <Link
        to="/media-library"
        search={{ tab: "guides" }}
        aria-current={guides ? "page" : undefined}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${guides ? "border-gold bg-gold/10 text-gold" : "border-border"}`}
      >
        <Award className="size-4" />
        {t("أدلة العضوية والمكافآت", "Membership & rewards guides")}
      </Link>
    </nav>
  );
}
