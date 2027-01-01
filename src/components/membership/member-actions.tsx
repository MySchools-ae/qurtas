import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Eye, Pencil, Trash2, UserRoundCheck, UserRoundX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import { MEMBER_REMINDER_AR, MEMBER_REMINDER_EN, memberStatus, tierName, type Tier } from "@/lib/membership";
import { DateInput } from "@/components/ui/date-input";
import { formatIsoToDmy, parseDmyToIso } from "@/lib/date";
import {
  approveMember,
  getAdminMemberPreview,
  deleteMember,
  setMemberActive,
  updateMember,
  type AdminMember,
} from "@/lib/membership.functions";

import { MemberDashboardContent } from "./member-dashboard";

export function MemberActions({ member, tiers }: { member: AdminMember; tiers: Tier[] }) {
  const { t } = useLang();
  const [reminder, setReminder] = useState(false);
  const [preview, setPreview] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const queryClient = useQueryClient();
  const changeStatus = useServerFn(setMemberActive);
  const disabled = memberStatus(member) === "disabled";
  const statusMutation = useMutation({
    mutationFn: changeStatus,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(
        disabled
          ? t("أُعيد تنشيط الحساب", "Account reactivated")
          : t("عُطّل الحساب ومُنع دخول العضو", "Account disabled and member access blocked"),
      );
    },
    onError: () => toast.error(t("تعذر تغيير حالة الحساب", "Could not change the account status")),
  });
  const approve = useServerFn(approveMember);
  const approveMutation = useMutation({
    mutationFn: approve,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("اعتُمد الحساب", "Account approved"));
    },
    onError: () => toast.error(t("تعذر اعتماد الحساب", "Could not approve the account")),
  });
  const selfTitle = member.is_current
    ? t("لا يمكنك تعطيل أو حذف حسابك الحالي", "You cannot disable or delete your current account")
    : undefined;
  return (
    <div className="flex items-center gap-1">
      {member.approved_at === null && member.email_verified && (
        <Button
          size="sm"
          className="bg-join text-join-foreground hover:bg-join/90"
          disabled={approveMutation.isPending}
          aria-label={t(`اعتماد العضو ${member.member_no}`, `Approve member ${member.member_no}`)}
          onClick={() => approveMutation.mutate({ data: { member: member.id } })}
        >
          <BadgeCheck />
          {t("اعتماد", "Approve")}
        </Button>
      )}
      <Button size="icon" variant="ghost" aria-label={t(`معاينة حساب العضو ${member.member_no}`, `Preview member ${member.member_no}`)} onClick={() => setPreview(true)}><Eye /></Button>
      {!member.email_verified && <Button size="sm" variant="outline" aria-label={t(`معاينة تذكير العضو ${member.member_no}`, `Preview reminder for ${member.member_no}`)} onClick={() => setReminder(true)}>{t("إرسال تذكير", "Send reminder")}</Button>}
      <Button
        size="icon"
        variant="ghost"
        title={t("تعديل بيانات العضو", "Edit member details")}
        aria-label={t(`تعديل بيانات العضو ${member.member_no}`, `Edit member ${member.member_no}`)}
        onClick={() => setEditing(true)}
      >
        <Pencil />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        disabled={member.is_current || statusMutation.isPending}
        title={selfTitle ?? (disabled ? t("إعادة تنشيط الحساب", "Reactivate account") : t("تعطيل الحساب", "Disable account"))}
        aria-label={disabled
          ? t(`إعادة تنشيط الحساب ${member.member_no}`, `Reactivate account ${member.member_no}`)
          : t(`تعطيل الحساب ${member.member_no}`, `Disable account ${member.member_no}`)}
        onClick={() => statusMutation.mutate({ data: { member: member.id, active: disabled } })}
      >
        {disabled ? <UserRoundCheck /> : <UserRoundX />}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="text-destructive hover:text-destructive"
        disabled={member.is_current}
        title={selfTitle ?? t("حذف العضو نهائياً", "Permanently delete member")}
        aria-label={t(`حذف العضو ${member.member_no}`, `Delete member ${member.member_no}`)}
        onClick={() => setDeleting(true)}
      >
        <Trash2 />
      </Button>
      {reminder && <ReminderDialog member={member} onClose={() => setReminder(false)} />}
      {preview && <MemberPreviewDialog member={member} onClose={() => setPreview(false)} />}
      {editing && <MemberEditDialog member={member} tiers={tiers} onClose={() => setEditing(false)} />}
      {deleting && <DeleteMemberDialog member={member} onClose={() => setDeleting(false)} />}
    </div>
  );
}

function MemberEditDialog({ member, tiers, onClose }: { member: AdminMember; tiers: Tier[]; onClose: () => void }) {
  const { t, dir, lang } = useLang();
  const [memberNo, setMemberNo] = useState(member.member_no);
  const [fullName, setFullName] = useState(member.full_name);
  const [email, setEmail] = useState(member.email);
  const [phone, setPhone] = useState(member.phone);
  const [interests, setInterests] = useState(member.interests);
  const [level, setLevel] = useState(String(member.tier_level));
  const joinedBefore = formatIsoToDmy(member.joined_at.slice(0, 10));
  const [joined, setJoined] = useState(joinedBefore);
  const queryClient = useQueryClient();
  const save = useServerFn(updateMember);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("حُفظت بيانات العضو", "Member details saved"));
      onClose();
    },
    onError: () =>
      toast.error(
        t(
          "تعذر الحفظ. تحقق من البيانات ومن عدم تكرار رقم العضوية أو البريد.",
          "Could not save. Check the details and that the membership number and email are unique.",
        ),
      ),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const joinedIso = parseDmyToIso(joined);
    if (!joinedIso) {
      toast.error(t("اكتب تاريخ الانضمام بصيغة يوم/شهر/سنة.", "Enter the join date as dd/mm/yyyy."));
      return;
    }
    mutation.mutate({
      data: {
        ...(joined !== joinedBefore ? { joined_on: joinedIso } : {}),
        member: member.id,
        member_no: memberNo.trim(),
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        interests: interests.trim(),
        tier_level: Number(level),
      },
    });
  }
  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent dir={dir} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("تعديل بيانات العضو", "Edit member details")}</DialogTitle>
          <DialogDescription>
            {t(
              "تُحفظ البيانات في ملف العضو. تغيير البريد يغيّر بريد تسجيل الدخول أيضاً.",
              "Changes are saved to the member profile. Changing the email also changes the sign-in email.",
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm">
            {t("رقم العضوية", "Membership no.")}
            <Input dir="ltr" required pattern="[A-Za-z0-9\-]{3,20}" value={memberNo} onChange={(e) => setMemberNo(e.target.value)} />
          </label>
          <label className="grid gap-2 text-sm">
            {t("الاسم الكامل", "Full name")}
            <Input required minLength={2} maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <label className="grid gap-2 text-sm">
            {t("البريد الإلكتروني", "Email")}
            <Input dir="ltr" type="email" required maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="grid gap-2 text-sm">
            {t("رقم التواصل", "Contact number")}
            <Input dir="ltr" type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <div className="grid gap-2 text-sm">
            {t("تاريخ الانضمام", "Join date")}
            <DateInput value={joined} onChange={setJoined} ariaLabel={t("تاريخ الانضمام", "Join date")} />
          </div>
          <label className="grid gap-2 text-sm">
            {t("المستوى", "Tier")}
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger aria-label={t("مستوى العضو في نموذج التعديل", "Member tier in edit form")}>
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
          </label>
          <label className="grid gap-2 text-sm sm:col-span-2">
            {t("الاهتمامات", "Interests")}
            <Textarea rows={3} maxLength={500} value={interests} onChange={(e) => setInterests(e.target.value)} />
          </label>
          <DialogFooter className="gap-2 sm:col-span-2 sm:space-x-0">
            <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>
              {t("إلغاء", "Cancel")}
            </Button>
            <Button disabled={mutation.isPending}>
              {mutation.isPending ? t("جارٍ الحفظ…", "Saving…") : t("حفظ التعديلات", "Save changes")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteMemberDialog({ member, onClose }: { member: AdminMember; onClose: () => void }) {
  const { t, dir } = useLang();
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteMember);
  const mutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t(`حُذف العضو ${member.member_no} نهائياً`, `Member ${member.member_no} permanently deleted`));
      onClose();
    },
    onError: () => toast.error(t("تعذر حذف العضو", "Could not delete the member")),
  });
  return (
    <AlertDialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <AlertDialogContent dir={dir} className="text-start">
        <AlertDialogHeader className="text-start sm:text-start">
          <AlertDialogTitle>{t("تأكيد حذف العضو نهائياً", "Confirm permanent member deletion")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t(
              `سيتم حذف حساب ${member.full_name || member.member_no} (${member.member_no}) نهائياً، مع سجل مشترياته ونقاطه وأحداث عضويته. لا يمكن التراجع عن هذا الإجراء.`,
              `The account ${member.full_name || member.member_no} (${member.member_no}) will be permanently deleted, including its purchase, points and membership event history. This cannot be undone.`,
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:space-x-0">
          <AlertDialogCancel disabled={mutation.isPending}>{t("إلغاء", "Cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={mutation.isPending}
            onClick={(e) => {
              e.preventDefault();
              mutation.mutate({ data: { member: member.id } });
            }}
          >
            {mutation.isPending ? t("جارٍ الحذف…", "Deleting…") : t("حذف نهائي", "Delete permanently")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function MemberPreviewDialog({ member, onClose }: { member: AdminMember; onClose: () => void }) {
  const { t, dir } = useLang();
  const fetchPreview = useServerFn(getAdminMemberPreview);
  const { data, isPending, isError } = useQuery({ queryKey: ["membership", "preview", member.id], queryFn: () => fetchPreview({ data: { member: member.id } }) });
  return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent dir={dir} className="max-h-[90vh] overflow-y-auto sm:max-w-5xl"><DialogHeader><DialogTitle>{t("معاينة حساب العضو", "Member account preview")}</DialogTitle><DialogDescription>{t(`أنت تعاين الآن حساب العضو: ${member.full_name || member.member_no} — للقراءة فقط، دون تغيير جلسة الدخول.`, `You are previewing: ${member.full_name || member.member_no} — read only, without changing your session.`)}</DialogDescription></DialogHeader>{isPending && <p>{t("جارٍ التحميل…", "Loading…")}</p>}{isError && <p role="alert">{t("تعذر تحميل المعاينة", "Could not load preview")}</p>}{data && <MemberDashboardContent data={data} preview albumMember={member.id} />}</DialogContent></Dialog>;
}

function ReminderDialog({ member, onClose }: { member: AdminMember; onClose: () => void }) {
  const { t, dir } = useLang();
  return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent dir={dir}><DialogHeader><DialogTitle>{t("معاينة تذكير تأكيد البريد", "Email confirmation reminder preview")}</DialogTitle><DialogDescription>{member.email}</DialogDescription></DialogHeader><div dir="rtl" className="whitespace-pre-line rounded-xl bg-gold/15 p-4 text-sm leading-relaxed">{MEMBER_REMINDER_AR}</div><div dir="ltr" className="whitespace-pre-line rounded-xl border p-4 text-sm leading-relaxed">{MEMBER_REMINDER_EN}</div><p className="text-xs text-muted-foreground">{t("هذه معاينة فقط. الإرسال والحذف بعد 30 يوماً لم يُفعّلا بعد؛ ينتظران إعداد نطاق بريد الإرسال.", "Preview only. Sending and deletion after 30 days are not enabled yet; they require a sender domain.")}</p><Button disabled>{t("إرسال التذكير — يتطلب إعداد البريد", "Send reminder — email setup required")}</Button></DialogContent></Dialog>;
}
