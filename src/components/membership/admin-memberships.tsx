import { useEffect, useState, type FormEvent } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getRouteApi } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import { formatMoney, useCurrency } from "@/lib/currency";
import {
  getAdminMembers,
  saveTier,
  setMemberNo,
  setMemberTier,
  setRewardSection,
  type AdminMember,
} from "@/lib/membership.functions";
import { membershipTiersOptions } from "@/lib/membership.queries";
import { formatDay, tierName, type Tier } from "@/lib/membership";
import { TierBadge, TierTable } from "./tier-table";

const route = getRouteApi("/_authenticated/memberships-admin");
const PAGE = 25;

export function AdminMemberships() {
  const { t, dir } = useLang();
  const { data } = useSuspenseQuery(membershipTiersOptions);
  return (
    <Shell active="memberships">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{t("عضويات قرطاس", "Qurtas Memberships")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t(
            "الأعضاء ومستوياتهم ومشترياتهم ونقاطهم، وإعدادات المستويات وأقسام المكافآت.",
            "Members, their tiers, purchases and points, plus tier and reward settings.",
          )}
        </p>
      </div>
      <Tabs defaultValue="members" dir={dir}>
        <TabsList>
          <TabsTrigger value="members">{t("الأعضاء", "Members")}</TabsTrigger>
          <TabsTrigger value="tiers">{t("المستويات", "Tiers")}</TabsTrigger>
          <TabsTrigger value="sections">{t("أقسام المكافآت", "Reward sections")}</TabsTrigger>
        </TabsList>
        <TabsContent value="members">
          <Members tiers={data.tiers} />
        </TabsContent>
        <TabsContent value="tiers">
          <Tiers tiers={data.tiers} />
        </TabsContent>
        <TabsContent value="sections">
          <Sections sections={data.sections} />
        </TabsContent>
      </Tabs>
    </Shell>
  );
}

function Members({ tiers }: { tiers: Tier[] }) {
  const { t, lang, isAr } = useLang();
  const { currency } = useCurrency();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const q = search.q ?? "";
  const page = Math.max(1, search.page ?? 1);
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const fetchMembers = useServerFn(getAdminMembers);
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: ["membership", "admin", q, page],
    queryFn: () => fetchMembers({ data: { search: q, page } }),
    placeholderData: keepPreviousData,
  });
  const changeTier = useServerFn(setMemberTier);
  const tierMutation = useMutation({
    mutationFn: changeTier,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("تم تغيير مستوى العضو", "Member tier changed"));
    },
    onError: () => toast.error(t("تعذر تغيير المستوى", "Could not change the tier")),
  });
  const [editing, setEditing] = useState<AdminMember | null>(null);
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE));
  const Prev = isAr ? ChevronRight : ChevronLeft;
  const Next = isAr ? ChevronLeft : ChevronRight;
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    void navigate({ to: ".", search: value ? { q: value } : {} });
  }
  function go(target: number) {
    void navigate({ to: ".", search: { ...(q ? { q } : {}), ...(target > 1 ? { page: target } : {}) } });
  }
  return (
    <div className="mt-4 space-y-4">
      <form onSubmit={submit} className="flex max-w-xl gap-2" role="search">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t("بحث في الأعضاء", "Search members")}
          placeholder={t("رقم العضوية أو الاسم أو البريد", "Membership no., name or email")}
        />
        <Button type="submit" variant="outline">
          <Search />
          {t("بحث", "Search")}
        </Button>
      </form>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[900px] text-sm" data-testid="members-table">
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{t("رقم العضوية", "Membership no.")}</th>
              <th className="p-3 text-start">{t("العضو", "Member")}</th>
              <th className="p-3 text-start">{t("المستوى", "Tier")}</th>
              <th className="p-3 text-start">{t("المشتريات", "Purchases")}</th>
              <th className="p-3 text-start">{t("النقاط", "Points")}</th>
              <th className="p-3 text-start">{t("الانضمام", "Joined")}</th>
              <th className="p-3 text-start">{t("آخر نشاط", "Last activity")}</th>
            </tr>
          </thead>
          <tbody>
            {data?.rows.map((m) => (
              <tr key={m.id} className="border-t align-middle">
                <td className="p-3">
                  <span className="flex items-center gap-1">
                    <span dir="ltr" className="font-bold">
                      {m.member_no}
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={t(`تعديل رقم العضوية ${m.member_no}`, `Edit membership no. ${m.member_no}`)}
                      onClick={() => setEditing(m)}
                    >
                      <Pencil />
                    </Button>
                  </span>
                </td>
                <td className="p-3">
                  <span className="block font-semibold">{m.full_name || "—"}</span>
                  <span dir="ltr" className="block text-xs text-muted-foreground">
                    {m.email}
                  </span>
                  {m.archived_at && (
                    <span className="text-xs font-bold text-destructive">{t("مؤرشف", "Archived")}</span>
                  )}
                </td>
                <td className="p-3">
                  <Select
                    value={String(m.tier_level)}
                    onValueChange={(v) => tierMutation.mutate({ data: { member: m.id, level: Number(v) } })}
                  >
                    <SelectTrigger
                      className="w-44"
                      aria-label={t(`مستوى العضو ${m.member_no}`, `Tier of member ${m.member_no}`)}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {tiers.map((tier) => (
                        <SelectItem key={tier.level} value={String(tier.level)}>
                          {tier.code} · {tierName(tier, lang)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="p-3">
                  {formatMoney(m.total_spend, currency, lang)}
                  <span className="block text-xs text-muted-foreground">
                    {m.purchases} {t("قطعة", "items")}
                  </span>
                </td>
                <td className="p-3">{Number(m.points.toFixed(2))}</td>
                <td className="p-3">{formatDay(m.joined_at)}</td>
                <td className="p-3">{formatDay(m.last_activity_at)}</td>
              </tr>
            ))}
            {data && !data.rows.length && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  {t("لا أعضاء مطابقون.", "No matching members.")}
                </td>
              </tr>
            )}
            {isPending && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  {t("جارٍ التحميل…", "Loading…")}
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-destructive">
                  {t("تعذر تحميل الأعضاء.", "Could not load members.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">
          {t(`${data?.total ?? 0} عضو`, `${data?.total ?? 0} members`)} · {t("صفحة", "Page")} {page} / {pages}
        </span>
        <span className="flex gap-1">
          <Button size="icon" variant="ghost" disabled={page <= 1} aria-label={t("الصفحة السابقة", "Previous page")} onClick={() => go(page - 1)}>
            <Prev />
          </Button>
          <Button size="icon" variant="ghost" disabled={page >= pages} aria-label={t("الصفحة التالية", "Next page")} onClick={() => go(page + 1)}>
            <Next />
          </Button>
        </span>
      </div>
      {editing && <MemberNoDialog member={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function MemberNoDialog({ member, onClose }: { member: AdminMember; onClose: () => void }) {
  const { t, dir } = useLang();
  const [value, setValue] = useState(member.member_no);
  const queryClient = useQueryClient();
  const save = useServerFn(setMemberNo);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("تم تحديث رقم العضوية", "Membership number updated"));
      onClose();
    },
    onError: () =>
      toast.error(
        t("تعذر الحفظ: الرقم مستخدم أو غير صالح.", "Could not save: the number is in use or invalid."),
      ),
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent dir={dir}>
        <DialogHeader>
          <DialogTitle>{t("تعديل رقم العضوية", "Edit membership number")}</DialogTitle>
          <DialogDescription>
            {t(
              "يُستخدم هذا الرقم في خانة «رقم عضوية المشتري» عند بيع قطعة. أحرف إنجليزية وأرقام فقط.",
              "This number goes in the buyer membership field when an item is sold. Letters and digits only.",
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate({ data: { member: member.id, member_no: value.trim() } });
          }}
        >
          <Input
            dir="ltr"
            required
            pattern="[A-Za-z0-9\-]{3,20}"
            aria-label={t("رقم العضوية", "Membership no.")}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button disabled={mutation.isPending}>{t("حفظ", "Save")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type TierField =
  | "spend_threshold"
  | "years_with_purchases"
  | "years_without_purchases"
  | "listing_fee_percent"
  | "free_listings"
  | "points_rate_year1"
  | "points_rate_year2"
  | "points_rate_later"
  | "points_min_order";
const TIER_FIELDS: { key: TierField; ar: string; en: string; optional?: boolean }[] = [
  { key: "spend_threshold", ar: "حد المشتريات للترقية (درهم)", en: "Purchase threshold to upgrade (AED)", optional: true },
  { key: "years_with_purchases", ar: "سنوات الترقية مع مشتريات", en: "Years to upgrade with purchases", optional: true },
  { key: "years_without_purchases", ar: "سنوات الترقية بدون مشتريات", en: "Years to upgrade without purchases", optional: true },
  { key: "listing_fee_percent", ar: "عمولة العرض %", en: "Listing fee %" },
  { key: "free_listings", ar: "قطع العرض المجانية سنوياً", en: "Free listings per year" },
  { key: "points_rate_year1", ar: "نسبة النقاط % (السنة الأولى)", en: "Points % (first year)" },
  { key: "points_rate_year2", ar: "نسبة النقاط % (السنة الثانية)", en: "Points % (second year)" },
  { key: "points_rate_later", ar: "نسبة النقاط % (السنوات التالية)", en: "Points % (later years)" },
  { key: "points_min_order", ar: "حد أدنى للطلب لاحتساب النقاط (درهم)", en: "Minimum order for points (AED)" },
];

function Tiers({ tiers }: { tiers: Tier[] }) {
  const { t, lang } = useLang();
  const [editing, setEditing] = useState<Tier | null>(null);
  return (
    <div className="mt-4 space-y-4">
      <TierTable tiers={tiers} />
      <div className="flex flex-wrap gap-2">
        {tiers.map((tier) => (
          <Button key={tier.level} variant="outline" onClick={() => setEditing(tier)}>
            <Pencil />
            {t("تعديل", "Edit")} {tier.code} · {tierName(tier, lang)}
          </Button>
        ))}
      </div>
      {editing && <TierDialog tier={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TierDialog({ tier, onClose }: { tier: Tier; onClose: () => void }) {
  const { t, dir } = useLang();
  const [nameAr, setNameAr] = useState(tier.name_ar);
  const [nameEn, setNameEn] = useState(tier.name_en);
  const [values, setValues] = useState<Record<TierField, string>>(() => {
    const entries = TIER_FIELDS.map((f) => [f.key, tier[f.key] === null ? "" : String(tier[f.key])]);
    return Object.fromEntries(entries) as Record<TierField, string>;
  });
  const queryClient = useQueryClient();
  const save = useServerFn(saveTier);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership-tiers"] });
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("تم حفظ المستوى", "Tier saved"));
      onClose();
    },
    onError: () => toast.error(t("تعذر الحفظ، تحقق من القيم", "Could not save, check the values")),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const num = (key: TierField) => Number(values[key]);
    const optional = (key: TierField) => (values[key].trim() === "" ? null : Number(values[key]));
    mutation.mutate({
      data: {
        level: tier.level,
        name_ar: nameAr,
        name_en: nameEn,
        spend_threshold: optional("spend_threshold"),
        years_with_purchases: optional("years_with_purchases"),
        years_without_purchases: optional("years_without_purchases"),
        listing_fee_percent: num("listing_fee_percent"),
        free_listings: Math.round(num("free_listings")),
        points_rate_year1: num("points_rate_year1"),
        points_rate_year2: num("points_rate_year2"),
        points_rate_later: num("points_rate_later"),
        points_min_order: num("points_min_order"),
      },
    });
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent dir={dir} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {t("تعديل المستوى", "Edit tier")} <TierBadge tier={tier} />
          </DialogTitle>
          <DialogDescription>
            {t(
              "التغييرات تسري على الترقيات والنقاط القادمة فقط. اترك الخانات الاختيارية فارغة لإلغاء ذلك المسار.",
              "Changes apply to future upgrades and points only. Leave optional fields empty to turn that path off.",
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm">
            {t("الاسم بالعربية", "Arabic name")}
            <Input required maxLength={60} value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
          </label>
          <label className="grid gap-2 text-sm">
            {t("الاسم بالإنجليزية", "English name")}
            <Input dir="ltr" required maxLength={60} value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
          </label>
          {TIER_FIELDS.map((f) => (
            <label key={f.key} className="grid gap-2 text-sm">
              {t(f.ar, f.en)}
              <Input
                dir="ltr"
                type="number"
                min={0}
                step="any"
                required={!f.optional}
                value={values[f.key]}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              />
            </label>
          ))}
          <div className="sm:col-span-2">
            <Button disabled={mutation.isPending}>{t("حفظ المستوى", "Save tier")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Sections({
  sections,
}: {
  sections: { key: string; name_ar: string; name_en: string; enabled: boolean }[];
}) {
  const { t } = useLang();
  const queryClient = useQueryClient();
  const save = useServerFn(setRewardSection);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership-tiers"] });
      toast.success(t("تم تحديث أقسام المكافآت", "Reward sections updated"));
    },
    onError: () => toast.error(t("تعذر الحفظ", "Could not save")),
  });
  return (
    <div className="mt-4 max-w-2xl space-y-3">
      <p className="text-sm text-muted-foreground">
        {t(
          "القسم المفعّل تُحتسب مبيعاته الجديدة ضمن مشتريات العضو ونقاطه. تعطيل القسم لا يحذف ما سُجّل سابقاً.",
          "New sales of an active section count towards member purchases and points. Turning a section off keeps what was already recorded.",
        )}
      </p>
      {sections.map((s) => (
        <label key={s.key} className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
          <span className="font-semibold">{t(s.name_ar, s.name_en)}</span>
          <Switch
            checked={s.enabled}
            disabled={mutation.isPending}
            aria-label={t(s.name_ar, s.name_en)}
            onCheckedChange={(enabled) => mutation.mutate({ data: { key: s.key, enabled } })}
          />
        </label>
      ))}
      <p className="text-xs text-muted-foreground">
        {t(
          "قسما العملات المعدنية والمزاد جاهزان للتفعيل عند إطلاقهما في الموقع.",
          "The coins and auction sections are ready to switch on once they launch on the site.",
        )}
      </p>
    </div>
  );
}
