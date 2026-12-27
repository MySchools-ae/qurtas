import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useLang } from "@/lib/i18n";
import {
  clearLoginFailures,
  deleteLoginFailure,
  getLoginFailures,
} from "@/lib/login-attempts.functions";
import { LOGIN_REASON_LABELS, type LoginFailureReason } from "@/lib/login-attempts";

const KEY = ["membership", "login-failures"] as const;

const REASON_TONE: Record<LoginFailureReason, string> = {
  wrong_password: "bg-destructive text-destructive-foreground",
  unconfirmed: "bg-invite text-invite-foreground",
  disabled: "bg-foreground text-background",
  unregistered_email: "border border-destructive/40 bg-background text-foreground",
  unregistered_member_no: "border border-destructive/40 bg-background text-foreground",
};

function moment(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function useLoginFailures() {
  const fetchRows = useServerFn(getLoginFailures);
  return useQuery({ queryKey: KEY, queryFn: () => fetchRows() });
}

/** Number shown on the tab so the administrator sees new failures without opening it. */
export function LoginFailuresCount() {
  const { data } = useLoginFailures();
  if (!data?.length) return null;
  return (
    <span className="ms-1.5 rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">
      <bdi dir="ltr">{data.length}</bdi>
    </span>
  );
}

export function LoginFailures() {
  const { t, isAr, dir } = useLang();
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useLoginFailures();
  const [clearing, setClearing] = useState(false);
  const remove = useServerFn(deleteLoginFailure);
  const clear = useServerFn(clearLoginFailures);
  const removeMutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: KEY });
      toast.success(t("تم حذف السجل", "Record deleted"));
    },
    onError: () => toast.error(t("تعذر حذف السجل", "Could not delete the record")),
  });
  const clearMutation = useMutation({
    mutationFn: () => clear(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: KEY });
      setClearing(false);
      toast.success(t("تم مسح سجل المحاولات", "The attempts log was cleared"));
    },
    onError: () => toast.error(t("تعذر مسح السجل", "Could not clear the log")),
  });
  const rows = data ?? [];
  const attempts = rows.reduce((sum, row) => sum + row.attempts, 0);
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <ShieldAlert className="size-5 text-destructive" aria-hidden="true" />
            {t("محاولات دخول فاشلة", "Failed sign-in attempts")}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(
              "رمز المرور المدخل لا يُحفظ إطلاقاً. المحاولات المتكررة لنفس المعرّف والسبب تُجمع في سجل واحد، وتُحذف السجلات تلقائياً بعد 30 يوماً.",
              "The typed password is never stored. Repeated attempts with the same identifier and reason are merged into one record, and records are removed automatically after 30 days.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground" data-testid="login-failures-summary">
            {t(
              `${rows.length} سجل · ${attempts} محاولة`,
              `${rows.length} records · ${attempts} attempts`,
            )}
          </span>
          <Button variant="outline" disabled={!rows.length} onClick={() => setClearing(true)}>
            <Trash2 />
            {t("مسح السجل", "Clear log")}
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-destructive/30 bg-destructive/10">
        <TooltipProvider delayDuration={200}>
          <table className="w-full min-w-[980px] text-xs" data-testid="login-failures-table">
            <thead className="bg-destructive/15 text-[10px] text-foreground">
              <tr>
                <th className="p-3 text-start">{t("البيانات المدخلة", "Entered identifier")}</th>
                <th className="p-3 text-start">{t("طريقة الدخول", "Sign-in method")}</th>
                <th className="p-3 text-start">{t("العضو المطابق", "Matching member")}</th>
                <th className="p-3 text-start">{t("سبب عدم الدخول", "Reason")}</th>
                <th className="p-3 text-start">{t("عدد المحاولات", "Attempts")}</th>
                <th className="p-3 text-start">{t("أول محاولة", "First attempt")}</th>
                <th className="p-3 text-start">{t("آخر محاولة", "Last attempt")}</th>
                <th className="p-3 text-start">{t("الإجراءات", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-destructive/20 align-middle">
                  <td className="p-3 font-semibold">
                    <bdi dir="ltr" className="break-all">
                      {row.identifier}
                    </bdi>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {row.method === "email"
                      ? t("البريد الإلكتروني", "Email")
                      : t("رقم العضوية", "Membership no.")}
                  </td>
                  <td className="p-3">
                    {row.member_no ? (
                      <>
                        <span className="block font-semibold">{row.full_name || "—"}</span>
                        <bdi dir="ltr" className="block text-[10px] text-muted-foreground">
                          {row.member_no}
                        </bdi>
                      </>
                    ) : (
                      <span className="text-muted-foreground">{t("لا يوجد", "None")}</span>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      data-reason={row.reason}
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${REASON_TONE[row.reason]}`}
                    >
                      {isAr
                        ? LOGIN_REASON_LABELS[row.reason].ar
                        : LOGIN_REASON_LABELS[row.reason].en}
                    </span>
                  </td>
                  <td className="p-3 font-bold">
                    <bdi dir="ltr">{row.attempts}</bdi>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <bdi dir="ltr">{moment(row.first_at)}</bdi>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <bdi dir="ltr">{moment(row.last_at)}</bdi>
                  </td>
                  <td className="p-3">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          disabled={removeMutation.isPending}
                          aria-label={t(
                            `حذف سجل ${row.identifier}`,
                            `Delete record ${row.identifier}`,
                          )}
                          onClick={() => removeMutation.mutate({ data: { id: row.id } })}
                        >
                          <Trash2 />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {t("حذف السجل بعد المعاينة", "Delete record after review")}
                      </TooltipContent>
                    </Tooltip>
                  </td>
                </tr>
              ))}
              {data && !rows.length && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    {t("لا توجد محاولات دخول فاشلة.", "No failed sign-in attempts.")}
                  </td>
                </tr>
              )}
              {isPending && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    {t("جارٍ التحميل…", "Loading…")}
                  </td>
                </tr>
              )}
              {isError && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-destructive">
                    {t("تعذر تحميل السجل.", "Could not load the log.")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TooltipProvider>
      </div>
      {clearing && (
        <AlertDialog
          open
          onOpenChange={(open) => !open && !clearMutation.isPending && setClearing(false)}
        >
          <AlertDialogContent dir={dir} className="text-start">
            <AlertDialogHeader className="text-start sm:text-start">
              <AlertDialogTitle>
                {t("مسح سجل المحاولات الفاشلة", "Clear the failed attempts log")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t(
                  "سيُحذف جميع السجلات المعروضة نهائياً، ولا يمكن التراجع عن ذلك.",
                  "All listed records will be deleted permanently. This cannot be undone.",
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2 sm:space-x-0">
              <AlertDialogCancel disabled={clearMutation.isPending}>
                {t("إلغاء", "Cancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={clearMutation.isPending}
                onClick={(e) => {
                  e.preventDefault();
                  clearMutation.mutate();
                }}
              >
                {t("مسح السجل", "Clear log")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
