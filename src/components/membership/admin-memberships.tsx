import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getRouteApi } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  MailPlus,
  Pencil,
  Search,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminAlbums } from "@/components/album/admin-albums";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import {
  addMember,
  getAdminMembers,
  inviteMember,
  saveTier,
  setMemberNo,
  setMemberTier,
  setRewardSection,
  type AdminMember,
} from "@/lib/membership.functions";
import { membershipTiersOptions } from "@/lib/membership.queries";
import {
  adminMemberSort,
  formatDay,
  memberStatus,
  tierName,
  type AdminMemberSort,
  type MemberStatus,
  type Tier,
} from "@/lib/membership";
import { TierBadge, TierTable } from "./tier-table";
import { MemberActions } from "./member-actions";
import { Balances, Coupons } from "./admin-rewards";
import { LoginFailures, LoginFailuresCount } from "./login-failures";
import { Money } from "@/components/storefront/money";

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
          <TabsTrigger value="balances">{t("الأرصدة والمكافآت", "Balances & rewards")}</TabsTrigger>
          <TabsTrigger value="coupons">{t("الكوبونات", "Coupons")}</TabsTrigger>
          <TabsTrigger value="tiers">{t("المستويات", "Tiers")}</TabsTrigger>
          <TabsTrigger value="sections">{t("أقسام المكافآت", "Reward sections")}</TabsTrigger>
          <TabsTrigger value="albums">{t("ألبومات الأعضاء", "Member albums")}</TabsTrigger>
          <TabsTrigger value="login-failures">
            {t("محاولات دخول فاشلة", "Failed sign-in attempts")}
            <LoginFailuresCount />
          </TabsTrigger>
        </TabsList>
        <TabsContent value="members">
          <Members tiers={data.tiers} />
        </TabsContent>
        <TabsContent value="balances">
          <Balances />
        </TabsContent>
        <TabsContent value="coupons">
          <Coupons />
        </TabsContent>
        <TabsContent value="tiers">
          <Tiers tiers={data.tiers} />
        </TabsContent>
        <TabsContent value="sections">
          <Sections sections={data.sections} />
        </TabsContent>
        <TabsContent value="albums">
          <AdminAlbums />
        </TabsContent>
        <TabsContent value="login-failures">
          <LoginFailures />
        </TabsContent>
      </Tabs>
    </Shell>
  );
}

function Members({ tiers }: { tiers: Tier[] }) {
  const { t, isAr } = useLang();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const group = search.group === "pending" || search.group === "unconfirmed" ? search.group : "members";
  const q = search.q ?? "";
  const page = Math.max(1, search.page ?? 1);
  const sort = adminMemberSort(search.sort);
  const direction: "asc" | "desc" = search.direction === "asc" ? "asc" : "desc";
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const fetchMembers = useServerFn(getAdminMembers);
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: ["membership", "admin", q, page, sort, direction, group],
    queryFn: () => fetchMembers({ data: { search: q, page, sort, group, descending: direction === "desc" } }),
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
  const [creating, setCreating] = useState<"add" | "invite" | null>(null);
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE));
  const Prev = isAr ? ChevronRight : ChevronLeft;
  const Next = isAr ? ChevronLeft : ChevronRight;
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    void navigate({ to: ".", search: { group, ...(value ? { q: value } : {}), sort, direction } });
  }
  function go(target: number) {
    void navigate({
      to: ".",
      search: { group, ...(q ? { q } : {}), ...(target > 1 ? { page: target } : {}), sort, direction },
    });
  }
  function sortBy(column: AdminMemberSort) {
    const nextDirection = sort === column && direction === "asc" ? "desc" : "asc";
    void navigate({ to: ".", search: { group, ...(q ? { q } : {}), sort: column, direction: nextDirection } });
  }
  const sortProps = { sort, direction, onSort: sortBy };
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
      <form onSubmit={submit} className="flex w-full max-w-xl gap-2" role="search">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t("بحث في الأعضاء", "Search members")}
          placeholder={t("رقم العضوية أو الاسم أو البريد أو رقم التواصل", "Membership no., name, email or phone")}
        />
        <Button type="submit" variant="outline">
          <Search />
          {t("بحث", "Search")}
        </Button>
      </form>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setCreating("add")}>
            <UserPlus />
            {t("إضافة عضو", "Add member")}
          </Button>
          <Button variant="outline" aria-pressed={group === "members"} onClick={() => void navigate({ to: ".", search: { group: "members" } })}>{t("الأعضاء", "Members")} ({data?.counts.members ?? 0})</Button>
          <Button className="border border-join/30 bg-join/10 text-foreground hover:bg-join/20" aria-pressed={group === "pending"} onClick={() => void navigate({ to: ".", search: { group: "pending" } })}>{t("انتظار الاعتماد", "Awaiting approval")} ({data?.counts.pending ?? 0})</Button>
          <Button className="border border-destructive/30 bg-destructive/10 text-foreground hover:bg-destructive/20" aria-pressed={group === "unconfirmed"} onClick={() => void navigate({ to: ".", search: { group: "unconfirmed" } })}>{t("غير مؤكد", "Unconfirmed")} ({data?.counts.unconfirmed ?? 0})</Button>
          <Button className="bg-invite text-invite-foreground hover:bg-invite/90" onClick={() => setCreating("invite")}>
            <MailPlus />
            {t("دعوة للانضمام", "Invite to join")}
          </Button>
        </div>
      </div>
      <div className={`overflow-x-auto rounded-xl border ${group === "pending" ? "border-join/30 bg-join/10" : group === "unconfirmed" ? "border-destructive/30 bg-destructive/10" : "bg-card"}`}>
        <table className="w-full min-w-[1740px] text-xs" data-testid="members-table">
          <thead className="bg-muted text-[10px] text-muted-foreground">
            <tr>
              <SortableHeader {...sortProps} id="member_no" label={t("رقم العضوية", "Membership no.")} />
              <SortableHeader {...sortProps} id="tier_level" label={t("المستوى", "Tier")} />
              <SortableHeader {...sortProps} id="member" label={t("العضو", "Member")} />
              <SortableHeader {...sortProps} id="email_verified" label={t("البريد المؤكد", "Email Verified")} />
              <SortableHeader {...sortProps} id="phone" label={t("رقم التواصل", "Contact number")} />
              <SortableHeader {...sortProps} id="total_spend" label={t("المشتريات", "Purchases")} />
              <SortableHeader {...sortProps} id="points" label="Q-Points" />
              <SortableHeader {...sortProps} id="wallet" label="Q-Account" />
              <SortableHeader {...sortProps} id="coupon_total" label={t("كوبون", "Coupon")} />
              <SortableHeader {...sortProps} id="joined_at" label={t("الانضمام", "Joined")} />
              <SortableHeader {...sortProps} id="last_activity_at" label={t("آخر نشاط", "Last activity")} />
              <SortableHeader {...sortProps} id="last_seen_at" label={t("آخر ظهور", "Last seen")} />
              <SortableHeader {...sortProps} id="status" label={t("الحالة", "Status")} />
              {group !== "members" && <th className="p-3 text-start">{t("تاريخ تأكيد البريد", "Email confirmed on")}</th>}
              <th className="p-3 text-start">{t("الإجراءات", "Actions")}</th>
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
                  <Select
                    value={String(m.tier_level)}
                    onValueChange={(v) => tierMutation.mutate({ data: { member: m.id, level: Number(v) } })}
                  >
                    <SelectTrigger
                      data-tier={tiers.find((tier) => tier.level === m.tier_level)?.color}
                      className="w-16 border-transparent bg-tier text-xs font-bold text-tier-ink [&_svg]:text-tier-ink [&_svg]:opacity-80"
                      aria-label={t(`مستوى العضو ${m.member_no}`, `Tier of member ${m.member_no}`)}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {tiers.map((tier) => (
                        <SelectItem key={tier.level} value={String(tier.level)}>
                          {tier.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="p-3">
                  <span className="block font-semibold">{m.full_name || "—"}</span>
                  <span dir="ltr" className="block text-[10px] text-muted-foreground">
                    {m.email}
                  </span>
                </td>
                <td className="p-3">
                  {m.email_verified ? (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap text-finance-ink">
                      <BadgeCheck className="size-4" />
                      {t("مؤكد", "Verified")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap text-destructive">
                      <CircleAlert className="size-4" />
                      {t("غير مؤكد", "Not verified")}
                    </span>
                  )}
                </td>
                <td className="p-3">
                  <span dir="ltr" className="whitespace-nowrap">
                    {m.phone || "—"}
                  </span>
                </td>
                <td className="p-3">
                  <Money value={m.total_spend} />
                  <span className="block text-[10px] text-muted-foreground">
                    {m.purchases} {t("قطعة", "items")}
                  </span>
                </td>
                <td className={`p-3 ${m.points < 0 ? "text-destructive" : ""}`}><bdi dir="ltr">{Number(m.points.toFixed(2))}</bdi></td>
                <td className="p-3">
                  <Money value={m.wallet} />
                </td>
                <td className="p-3" data-testid={`coupon-total-${m.member_no}`}>
                  <Money value={m.coupon_total} />
                </td>
                <td className="p-3">{formatDay(m.joined_at)}</td>
                <td className="p-3">{formatDay(m.last_activity_at)}</td>
                <td className="p-3">{m.last_seen_at ? formatDay(m.last_seen_at) : "—"}</td>
                <td className="p-3">
                  <StatusBadge status={memberStatus(m)} />
                </td>
                {group !== "members" && <td className="p-3">{m.email_confirmed_at ? formatDay(m.email_confirmed_at) : "—"}</td>}
                <td className="p-3">
                  <MemberActions member={m} tiers={tiers} />
                </td>
              </tr>
            ))}
            {data && !data.rows.length && (
              <tr>
                <td colSpan={group === "members" ? 14 : 15} className="p-8 text-center text-muted-foreground">
                  {t("لا أعضاء مطابقون.", "No matching members.")}
                </td>
              </tr>
            )}
            {isPending && (
              <tr>
                <td colSpan={group === "members" ? 14 : 15} className="p-8 text-center text-muted-foreground">
                  {t("جارٍ التحميل…", "Loading…")}
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={group === "members" ? 14 : 15} className="p-8 text-center text-destructive">
                  {t("تعذر تحميل الأعضاء.", "Could not load members.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {group === "unconfirmed" && <p className="text-xs text-muted-foreground">{t("إرسال التذكير باللغتين وحذف الحساب بعد 30 يوماً من التذكير غير مفعّلين حتى إعداد نطاق بريد الإرسال. تأكيد البريد ينقل الحساب إلى انتظار الاعتماد.", "Bilingual reminders and deletion 30 days after a reminder are not enabled until a sender domain is configured. Email confirmation moves the account to awaiting approval.")}</p>}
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
      {creating && <MemberCreateDialog mode={creating} onClose={() => setCreating(null)} />}
    </div>
  );
}

function SortableHeader({
  id,
  label,
  sort,
  direction,
  onSort,
}: {
  id: AdminMemberSort;
  label: string;
  sort: AdminMemberSort;
  direction: "asc" | "desc";
  onSort: (column: AdminMemberSort) => void;
}) {
  const { t } = useLang();
  const active = sort === id;
  const Icon = !active ? ChevronsUpDown : direction === "asc" ? ArrowUp : ArrowDown;
  const ariaSort = active ? (direction === "asc" ? "ascending" : "descending") : "none";
  return (
    <th className="p-1 text-start" aria-sort={ariaSort}>
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded px-2 py-2 text-start font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={t(`ترتيب حسب ${label}`, `Sort by ${label}`)}
        onClick={() => onSort(id)}
      >
        <span>{label}</span>
        <Icon className={`size-3 shrink-0 ${active ? "text-foreground" : "opacity-50"}`} aria-hidden="true" />
      </button>
    </th>
  );
}

function StatusBadge({ status }: { status: MemberStatus }) {
  const { t } = useLang();
  const look =
    status === "active"
      ? "bg-primary/10 text-primary"
      : status === "disabled"
        ? "bg-destructive/10 text-destructive"
        : "bg-invite/15 text-invite-foreground";
  if (status === "pending")
    return (
      <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-bold ${look}`}>
        {t("قيد الاعتماد", "Pending approval")}
      </span>
    );
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-bold ${look}`}>
      {status === "active"
        ? t("نشط", "Active")
        : status === "disabled"
          ? t("معطل", "Disabled")
          : t("دعوة لم تُقبل بعد", "Invitation pending")}
    </span>
  );
}

function MemberCreateDialog({ mode, onClose }: { mode: "add" | "invite"; onClose: () => void }) {
  const { t, dir } = useLang();
  const invite = mode === "invite";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const queryClient = useQueryClient();
  const add = useServerFn(addMember);
  const send = useServerFn(inviteMember);
  const mutation = useMutation({
    mutationFn: () =>
      invite
        ? send({ data: { email, full_name: fullName } })
        : add({ data: { email, full_name: fullName, phone, password } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(
          result.reason === "exists"
            ? t("هذا البريد مسجل مسبقاً في قرطاس.", "This email is already registered with Qurtas.")
            : invite
              ? t("تعذر إرسال الدعوة، حاول مجدداً.", "Could not send the invitation, try again.")
              : t("تعذر إضافة العضو، حاول مجدداً.", "Could not add the member, try again."),
        );
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(
        invite
          ? t(`أُرسلت الدعوة إلى ${email}`, `Invitation sent to ${email}`)
          : t(`أُضيف العضو برقم ${result.member_no}`, `Member added with no. ${result.member_no}`),
      );
      onClose();
    },
    onError: () => toast.error(t("تعذر إتمام الطلب، تحقق من البيانات.", "Could not complete the request, check the details.")),
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent dir={dir}>
        <DialogHeader>
          <DialogTitle>{invite ? t("دعوة للانضمام إلى قرطاس", "Invite to join Qurtas") : t("إضافة عضو", "Add member")}</DialogTitle>
          <DialogDescription>
            {invite
              ? t(
                  "تصل المدعو رسالة بريد فيها رابط يعيّن منه كلمة المرور ويفتح عضويته. يُحجز له رقم عضوية من الآن.",
                  "The person receives an email with a link to set a password and open their membership. A membership number is reserved now.",
                )
              : t(
                  "يُنشأ حساب مؤكد برقم عضوية جديد. سلّم العضو كلمة المرور، ويمكنه تغييرها من «نسيت كلمة المرور».",
                  "A confirmed account is created with a new membership number. Give the member the password; they can change it through “Forgot password”.",
                )}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <label className="grid gap-2 text-sm">
            {invite ? t("الاسم (اختياري)", "Name (optional)") : t("الاسم الكامل", "Full name")}
            <Input required={!invite} {...(invite ? {} : { minLength: 2 })} maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <label className="grid gap-2 text-sm">
            {t("البريد الإلكتروني", "Email")}
            <Input dir="ltr" type="email" required maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {!invite && (
            <>
              <label className="grid gap-2 text-sm">
                {t("رقم التواصل", "Contact number")}
                <Input dir="ltr" type="tel" required minLength={4} maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
              <label className="grid gap-2 text-sm">
                {t("كلمة المرور (8 أحرف على الأقل)", "Password (at least 8 characters)")}
                <Input dir="ltr" type="text" required minLength={8} maxLength={72} autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            </>
          )}
          <Button
            disabled={mutation.isPending}
            className={invite ? "bg-invite text-invite-foreground hover:bg-invite/90" : ""}
          >
            {invite ? t("إرسال الدعوة", "Send invitation") : t("إضافة العضو", "Add member")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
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
