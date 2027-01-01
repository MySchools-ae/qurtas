import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, Coins, ShieldCheck, Store, TicketPercent, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { SiteLogo } from "@/components/site-logo";
import { useLang } from "@/lib/i18n";
import { Money } from "@/components/storefront/money";
import { couponLabel, LEDGER_LABELS, whatsappUrl } from "@/lib/checkout";
import { formatMoney, useCurrency } from "@/lib/currency";
import { updateMyProfile, type getMyMembership } from "@/lib/membership.functions";
import { myMembershipOptions } from "@/lib/membership.queries";
import {
  activityStatus,
  EVENT_LABELS,
  formatDay,
  listingBenefitText,
  percentText,
  pointsRate,
  spendProgress,
  tierName,
  timeUpgradeDate,
  wholeDays,
  yearsText,
} from "@/lib/membership";
import { TierBadge, TierTable } from "./tier-table";
import { MyOrders } from "./my-orders";
import { AlbumSummaryCard } from "@/components/album/album-summary-card";

export function MemberDashboard() {
  const { data } = useSuspenseQuery(myMembershipOptions);
  return <MemberDashboardContent data={data} />;
}

export function MemberDashboardContent({ data, preview = false, albumMember }: { data: Awaited<ReturnType<typeof getMyMembership>>; preview?: boolean; /** Member whose album the administrator preview links to. */ albumMember?: string }) {
  const { lang, t } = useLang();
  const { currency } = useCurrency();
  const money = (value: number) => formatMoney(value, currency, lang);
  const { profile, totals, tiers, sections, purchases, events, ledger, coupons, orders } = data;
  const tier = tiers.find((x) => x.level === profile.tier_level) ?? tiers[0];
  if (!tier) return null;
  const next = tiers.find((x) => x.level === tier.level + 1);
  const now = new Date();
  const tierSince = new Date(profile.tier_upgraded_at);
  const spend = spendProgress(tier, totals.total_spend);
  const upgradeDate = timeUpgradeDate(tier, tierSince, totals.purchases > 0);
  const daysToUpgrade = upgradeDate ? Math.max(0, wholeDays(now, upgradeDate)) : null;
  const activity = activityStatus(tier.level, new Date(profile.inactivity_checked_from), now);
  // Rate for an order placed today that passes the tier's minimum order.
  const rateNow = pointsRate(tier, tierSince, now, tier.points_min_order + 1);
  const splitYears =
    tier.years_with_purchases !== null &&
    tier.years_with_purchases !== tier.years_without_purchases;
  const activeSections = sections.filter((s) => s.enabled);

  const pending = profile.approved_at === null;

  return (
    <div className="space-y-8">
      {pending && (
        <div role="status" data-testid="pending-approval" className="rounded-xl border border-invite/40 bg-invite/10 p-5 text-center">
          <p className="text-lg font-bold">{t("جاري اعتماد الحساب", "Your account is being approved")}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {t(
              "في حالة لم يتم اعتماد حسابك خلال 24 ساعة راسلنا على البريد الإلكتروني",
              "If your account is not approved within 24 hours, please email us",
            )}
          </p>
        </div>
      )}
      <section
        data-tier={tier.color}
        data-testid="member-card"
        className="relative overflow-hidden rounded-2xl bg-tier p-6 text-tier-ink shadow-lg md:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs opacity-80">{t("بطاقة عضوية قرطاس", "Qurtas membership card")}</p>
            <h1 className="mt-2 truncate text-2xl font-extrabold md:text-3xl">
              {profile.full_name || profile.email}
            </h1>
            <p className="mt-2 text-lg font-bold">
              {t("المستوى", "Level")} {tier.code} · {tierName(tier, lang)}
            </p>
          </div>
          <div className="rounded-xl bg-card/90 px-3 py-2">
            <SiteLogo className="h-10" />
          </div>
        </div>
        <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs opacity-80">{t("رقم العضوية", "Membership no.")}</dt>
            <dd className="text-start text-xl font-extrabold tracking-wider" data-testid="member-no">
              <bdi dir="ltr">{profile.member_no}</bdi>
            </dd>
          </div>
          <div>
            <dt className="text-xs opacity-80">{t("تاريخ الانضمام", "Member since")}</dt>
            <dd className="font-bold">{formatDay(profile.joined_at)}</dd>
          </div>
          <div>
            <dt className="text-xs opacity-80">{t("آخر نشاط", "Last activity")}</dt>
            <dd className="font-bold">{formatDay(profile.last_activity_at)}</dd>
          </div>
        </dl>
      </section>

      {!pending && (!preview || albumMember) && <AlbumSummaryCard {...(albumMember ? { member: albumMember } : {})} />}

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold">
            <TrendingUp className="size-5 text-gold" />
            {t("الترقية الاستثنائية بالمشتريات", "Exceptional upgrade by purchases")}
          </h2>
          {spend && next ? (
            <>
              <p className="mt-4 text-sm leading-relaxed" data-testid="spend-progress">
                {t("أنفقت", "You have spent")} <Money value={totals.total_spend} className="font-bold" />{" "}
                {t("من أصل", "of")} <Money value={spend.target} className="font-bold" />{" "}
                {t(`للوصول إلى العضوية ${next.name_ar}.`, `needed for ${next.name_en}.`)}
              </p>
              <Progress value={spend.percent} className="mt-4" />
              <p className="mt-3 text-xs text-muted-foreground">
                {t("المتبقي: أكثر من", "Remaining: more than")} <Money value={spend.remaining} />{" "}
                {t("للترقية الفورية.", "for an instant upgrade.")}
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              {t("أنت في أعلى مستويات العضوية.", "You are on the highest membership tier.")}
            </p>
          )}
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold">
            <CalendarClock className="size-5 text-gold" />
            {t("الترقية الزمنية", "Time-based upgrade")}
          </h2>
          {upgradeDate && next && daysToUpgrade !== null ? (
            <>
              <p className="mt-4 text-3xl font-extrabold">
                {daysToUpgrade}{" "}
                <span className="text-base font-semibold">{t("يوماً متبقياً", "days left")}</span>
              </p>
              <p className="mt-2 text-sm">
                {t(
                  `ترقية تلقائية إلى العضوية ${next.name_ar} بتاريخ ${formatDay(upgradeDate)}.`,
                  `Automatic upgrade to ${next.name_en} on ${formatDay(upgradeDate)}.`,
                )}
              </p>
              {splitYears && (
                <p className="mt-3 text-xs text-muted-foreground">
                  {t(
                    `في هذا المستوى: ${yearsText(tier.years_with_purchases ?? 0, "ar")} عند وجود مشتريات، و${yearsText(tier.years_without_purchases ?? 0, "ar")} بدونها.`,
                    `On this tier: ${yearsText(tier.years_with_purchases ?? 0, "en")} with purchases, ${yearsText(tier.years_without_purchases ?? 0, "en")} without.`,
                  )}
                </p>
              )}
            </>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              {t("لا توجد ترقية زمنية بعد هذا المستوى.", "No time-based upgrade beyond this tier.")}
            </p>
          )}
        </article>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold">
            <Coins className="size-5 text-gold" />
            {t("مكافآت قرطاس Q-Points", "Qurtas rewards Q-Points")}
          </h2>
          <p className={`mt-4 text-3xl font-extrabold ${totals.points < 0 ? "text-destructive" : ""}`} data-testid="points-balance">
            <bdi dir="ltr">{Number(totals.points.toFixed(2))}</bdi>
          </p>
          <p className="mt-2 text-sm">
            {t("نسبتك الحالية", "Your current rate")}: <b>{percentText(rateNow)}</b>
            {tier.points_min_order > 0 && (
              <>
                {" "}
                {t("للطلب فوق", "on orders above")} <Money value={tier.points_min_order} />
              </>
            )}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {activeSections.length
              ? `${t("تُحتسب على", "Earned on")}: ${activeSections.map((s) => t(s.name_ar, s.name_en)).join(t("، ", ", "))}`
              : t("احتساب النقاط متوقف حالياً.", "Points are currently paused.")}
          </p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold">
            <Store className="size-5 text-gold" />
            {t("مزايا العرض", "Listing benefits")}
          </h2>
          <p className="mt-4 text-lg font-bold">{listingBenefitText(tier, lang)}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {t(
              "تُطبق عند عرض قطعك في متجر ومزاد قرطاس.",
              "Applies when you list items in the Qurtas shop and auction.",
            )}
          </p>
        </article>
        <article
          data-testid="activity-status"
          className={`rounded-xl border p-5 ${activity.state === "warning" ? "border-destructive bg-destructive/10" : "bg-card"}`}
        >
          <h2 className="flex items-center gap-2 font-bold">
            {activity.state === "warning" ? (
              <AlertTriangle className="size-5 text-destructive" />
            ) : (
              <ShieldCheck className="size-5 text-primary" />
            )}
            {t("حالة النشاط", "Activity status")}
          </h2>
          <p className="mt-4 text-lg font-bold">
            {activity.state === "warning"
              ? t(`بقي ${activity.daysLeft} يوماً`, `${activity.daysLeft} days left`)
              : t("حسابك نشط", "Your account is active")}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {activity.state === "safe"
              ? t(
                  "المستوى الأول لا يتأثر بقاعدة التخفيض؛ ويُؤرشف الحساب بعد 730 يوماً من الخمول التام.",
                  "Level 1 is not stepped down; the account is archived after 730 fully idle days.",
                )
              : t(
                  "يُخفَّض المستوى درجة واحدة بعد 365 يوماً دون نشاط. تسجيل الدخول أو الشراء يعيد العدّاد.",
                  "The tier steps down one level after 365 idle days. Signing in or buying resets the timer.",
                )}
          </p>
        </article>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold">
            <Wallet className="size-5 text-gold" />
            {t("رصيد حسابي Q-Account", "My Q-Account balance")}
          </h2>
          <p className="mt-4 text-3xl font-extrabold" data-testid="wallet-balance">
            <Money value={totals.wallet} />
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {t(
              "حوّل المبلغ إلى قرطاس فيُضاف إلى رصيدك لتستخدمه عند الشراء، ويبقى الباقي في حسابك.",
              "Transfer an amount to Qurtas and it is added to your balance to use when buying; the remainder stays in your account.",
            )}
          </p>
          {!preview && <Button asChild variant="outline" size="sm" className="mt-3">
            <a
              href={whatsappUrl(
                t(
                  `أرغب في تعبئة رصيد Q-Account لرقم العضوية ${profile.member_no}`,
                  `I would like to top up the Q-Account of membership no. ${profile.member_no}`,
                ),
              )}
              target="_blank"
              rel="noreferrer"
            >
              {t("طلب تعبئة الرصيد", "Request a top-up")}
            </a>
          </Button>}
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold">
            <TicketPercent className="size-5 text-gold" />
            {t("كوبوناتي", "My coupons")}
          </h2>
          {coupons.length ? (
            <ul className="mt-4 space-y-2 text-sm" data-testid="my-coupons">
              {coupons.map((c) => (
                <li key={c.code} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed p-3">
                  <bdi dir="ltr" className="font-bold tracking-wider">{c.code}</bdi>
                  <span>
                    {t("خصم", "Discount")} <b>{couponLabel(c, money)}</b>
                    {c.discount_type === "amount" && (
                      <span className="ms-2 text-xs text-muted-foreground">
                        {c.usage_rule === "no_excess"
                          ? t("للسلة التي تساوي قيمته أو تزيد", "for carts worth at least its value")
                          : t("لمرة واحدة، والمتبقي لا يُرحَّل", "single use, unused amount is not carried over")}
                      </span>
                    )}
                    {c.expires_on && (
                      <span className="ms-2 text-xs text-muted-foreground">
                        {t("حتى", "until")} {formatDay(c.expires_on)}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">{t("لا كوبونات متاحة حالياً.", "No coupons available right now.")}</p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            {t("اختر الكوبون من سلة قرطاس عند إرسال طلب الشراء.", "Pick the coupon in the Qurtas cart when sending a purchase request.")}
          </p>
        </article>
      </section>

      <MyOrders orders={orders} readOnly={preview} />

      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-bold">{t("حركات الرصيد", "Balance movements")}</h2>
        {ledger.length ? (
          <ul className="mt-4 divide-y text-sm" data-testid="my-ledger">
            {ledger.map((l) => {
              const label = LEDGER_LABELS[l.kind];
              return (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {label ? t(label.ar, label.en) : l.kind} · {l.account === "points" ? "Q-Points" : "Q-Account"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDay(l.created_at)}
                      {l.note && ` · ${l.note}`}
                    </span>
                  </span>
                  <bdi dir="ltr" className={`font-bold ${l.amount < 0 ? "text-destructive" : "text-finance-ink"}`}>
                    {l.amount > 0 ? "+" : ""}
                    {Number(l.amount.toFixed(2))}
                  </bdi>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">{t("لا حركات بعد.", "No movements yet.")}</p>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">{t("مقارنة المستويات", "Tier comparison")}</h2>
        <TierTable tiers={tiers} current={tier.level} />
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-bold">{t("مشترياتي ونقاطي", "My purchases and points")}</h2>
          {purchases.length ? (
            <ul className="mt-4 divide-y text-sm">
              {purchases.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="min-w-0">
                    <span dir="ltr" className="block break-all font-semibold">
                      {p.label}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDay(p.sold_at)}</span>
                  </span>
                  <span className="text-end">
                    <Money value={p.amount} className="font-bold" />
                    <span className="text-xs text-finance-ink">
                      +{Number(p.points.toFixed(2))} {t("نقطة", "pts")} ({percentText(p.points_rate)})
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              {t(
                "لا مشتريات مسجلة بعد. اذكر رقم عضويتك عند الشراء لتُحتسب لك.",
                "No purchases recorded yet. Quote your membership number when you buy.",
              )}{" "}
              <Link to="/souq" className="font-semibold text-gold underline">
                {t("تصفح سوق قرطاس", "Browse QurtaShop")}
              </Link>
            </p>
          )}
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-bold">{t("سجل العضوية", "Membership history")}</h2>
          <ul className="mt-4 divide-y text-sm">
            {events.map((e) => {
              const label = EVENT_LABELS[e.kind];
              const to = tiers.find((x) => x.level === e.to_level);
              return (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span>
                    {label ? t(label.ar, label.en) : e.kind}
                    {to && e.from_level !== e.to_level && e.kind !== "joined" && (
                      <TierBadge tier={to} className="ms-2" />
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">{formatDay(e.created_at)}</span>
                </li>
              );
            })}
            {!events.length && (
              <li className="py-3 text-muted-foreground">{t("لا أحداث بعد.", "No events yet.")}</li>
            )}
          </ul>
        </article>
      </section>

      {preview && <section className="rounded-xl border bg-card p-5"><h2 className="font-bold">{t("بيانات العضو", "Member details")}</h2><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2"><div><dt>{t("البريد الإلكتروني", "Email")}</dt><dd><bdi dir="ltr">{profile.email}</bdi></dd></div><div><dt>{t("رقم الهاتف", "Phone number")}</dt><dd><bdi dir="ltr">{profile.phone || "—"}</bdi></dd></div><div className="sm:col-span-2"><dt>{t("الاهتمامات", "Interests")}</dt><dd className="whitespace-pre-wrap">{profile.interests || "—"}</dd></div></dl></section>}
      {!pending && !preview && (
        <ProfileForm
          fullName={profile.full_name}
          phone={profile.phone}
          interests={profile.interests}
        />
      )}
    </div>
  );
}

function ProfileForm(props: { fullName: string; phone: string; interests: string }) {
  const { t } = useLang();
  const [fullName, setFullName] = useState(props.fullName);
  const [phone, setPhone] = useState(props.phone);
  const [interests, setInterests] = useState(props.interests);
  const queryClient = useQueryClient();
  const save = useServerFn(updateMyProfile);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("تم حفظ بياناتك", "Your details were saved"));
    },
    onError: () => toast.error(t("تعذر الحفظ، تحقق من البيانات", "Could not save, check your details")),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    mutation.mutate({ data: { full_name: fullName, phone, interests } });
  }
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="font-bold">{t("بياناتي", "My details")}</h2>
      <form onSubmit={submit} className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm">
          {t("الاسم الكامل", "Full name")}
          <Input required minLength={2} maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">
          {t("رقم الهاتف", "Phone number")}
          <Input dir="ltr" type="tel" required minLength={4} maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label className="grid gap-2 text-sm md:col-span-2">
          {t(
            "اهتماماتي في الاقتناء (اختياري): بلدان، فترات، أنواع",
            "My collecting interests (optional): countries, periods, types",
          )}
          <Textarea maxLength={500} rows={3} value={interests} onChange={(e) => setInterests(e.target.value)} />
        </label>
        <div className="md:col-span-2">
          <Button disabled={mutation.isPending}>{t("حفظ البيانات", "Save details")}</Button>
        </div>
      </form>
    </section>
  );
}
