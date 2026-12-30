import { CircleCheck, Info, Loader2 } from "lucide-react"
import type { PhotoCheck } from "@/client"
import { Button } from "@/components/ui/button"
import { labels } from "./scenes"

const hints: Record<string, string> = {
  low_resolution: "یک عکس بزرگ‌تر انتخاب کنید تا جزئیات بهتر دیده شوند.",
  likely_blurred: "ممکن است عکس کمی تار باشد. عکس واضح‌تری را امتحان کنید.",
  low_contrast: "عکسی انتخاب کنید که محصول از زمینه بهتر تشخیص داده شود.",
  underexposed: "عکس کمی تاریک به نظر می‌رسد. نور بیشتری روی محصول بیندازید.",
  overexposed:
    "نور زیاد ممکن است جزئیات را پنهان کند. نور ملایم‌تر را امتحان کنید.",
  possible_reflection: "بازتاب نور ممکن است بخشی از محصول را بپوشاند.",
  boundary_crop: "بهتر است اطراف محصول کمی فضای خالی باشد.",
  unusable_crop: "عکسی انتخاب کنید که کل محصول در کادر باشد.",
}
export function PhotoNotice({
  report,
  analyze,
  busy,
  analysisError,
  failed,
  accepted,
  accept,
  retry,
  change,
}: {
  report?: PhotoCheck
  analyze?: () => void
  busy?: boolean
  analysisError?: boolean
  failed: boolean
  accepted: boolean
  accept: () => void
  retry: () => void
  change: () => void
}) {
  if (failed)
    return (
      <div role="alert" className="rounded-xl border p-3 text-sm">
        دریافت گزارش عکس ممکن نشد.
        <div className="flex flex-wrap gap-2 pt-2">
          <Button type="button" variant="outline" onClick={retry}>
            تلاش دوباره
          </Button>
          <Button type="button" variant="ghost" onClick={change}>
            تغییر عکس
          </Button>
        </div>
      </div>
    )
  if (!report)
    return (
      <p
        role="status"
        className="flex items-center gap-2 py-2 text-sm text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin" />
        در حال بررسی عکس…
      </p>
    )
  const warnings = report.warnings
  const ai = report.assessment
  const score = report.score ?? report.readiness
  const suitability =
    score >= 70 ? "مناسب" : score >= 50 ? "نیاز به بهبود" : "نامناسب"
  const percent = (n: number) => n.toLocaleString("fa-IR") + "٪"
  const needsChoice =
    (report.score != null ? score < 70 : warnings.length > 0 || score < 70) &&
    !accepted
  const pending = busy || report.analysis_status === "processing"
  const uncertain = report.analysis_status === "uncertain"

  const tip =
    warnings.includes("low_resolution") && warnings.includes("likely_blurred")
      ? "برای نمایش بهتر جزئیات، عکس بزرگ‌تر و واضح‌تری انتخاب کنید."
      : (hints[warnings[0]] ?? "بهتر است عکس دیگری انتخاب کنید.")
  return (
    <div
      className={
        needsChoice
          ? "rounded-2xl border border-primary/30 bg-primary/5 p-4 text-sm"
          : "text-sm text-muted-foreground"
      }
    >
      <div
        className="space-y-2 rounded-xl border border-border bg-card p-3 text-foreground"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">
            {ai ? "کیفیت عکس برای تولید" : "آمادگی عکس برای تحلیل"}
          </span>
          <span className="font-semibold">
            {percent(score)} · {suitability}
          </span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-muted"
          aria-hidden
        >
          <div
            className={
              score >= 70
                ? "h-full bg-emerald-500"
                : score >= 50
                  ? "h-full bg-amber-500"
                  : "h-full bg-destructive"
            }
            style={{ width: score + "%" }}
          />
        </div>
        {ai ? (
          <>
            <p className="text-sm leading-6">{ai.advice}</p>
            <p className="text-xs leading-6 text-muted-foreground">
              تحلیل ذخیره‌شدهٔ Gemini 3.6 Flash · سبک‌های پیشنهادی{" "}
              {ai.styles.map((style) => labels[style]).join("، ")}
            </p>
          </>
        ) : pending ? (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" />
            در حال تحلیل جزئیات جواهر…
          </p>
        ) : uncertain ? (
          <p className="text-sm leading-6">
            نتیجهٔ تحلیل دریافت نشد. برای جلوگیری از هزینهٔ دوباره، عکس مجدداً
            ارسال نمی‌شود. امتیاز بالا برآورد فنی است.
          </p>
        ) : report.analysis_status === "available" && analyze ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 basis-44 text-xs leading-5 text-muted-foreground">
              عکس برای تحلیل به Kie ارسال می‌شود. هزینهٔ API فقط برای بار اول است
              و نتیجه در برند ذخیره می‌شود.
            </p>
            <Button
              type="button"
              className="max-w-full whitespace-normal"
              variant="outline"
              onClick={analyze}
            >
              تحلیل با Gemini 3.6 Flash
            </Button>
          </div>
        ) : (
          <p className="text-xs">
            برآورد فنی · تحلیل Gemini فعلاً در دسترس نیست.
          </p>
        )}
        {analysisError && !uncertain && !ai && !pending && (
          <p role="alert" className="text-sm">
            تحلیل کامل نشد. وضعیت اتصال را بررسی کنید.
          </p>
        )}
      </div>
      {needsChoice && !ai && !pending && (
        <div role="status" className="flex items-start gap-2">
          <Info className="mt-1 size-4 shrink-0 text-primary" />
          <div>
            <p className="font-semibold">برای نتیجهٔ بهتر</p>
            <p className="mt-1 leading-6">{tip}</p>
          </div>
        </div>
      )}
      {needsChoice && !pending && (
        <div className="my-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={change}>
            تغییر عکس
          </Button>
          <Button type="button" variant="secondary" onClick={accept}>
            ادامه با همین عکس
          </Button>
        </div>
      )}
      <details className="text-xs leading-6 text-muted-foreground">
        <summary className="cursor-pointer py-1">
          {!needsChoice && <CircleCheck className="me-1 inline size-4" />}گزارش
          بررسی عکس ورودی
        </summary>
        <p>
          اندازهٔ عکس{" "}
          <bdi dir="ltr">
            {report.width} × {report.height}
          </bdi>{" "}
          پیکسل
        </p>
        <p>
          آمادگی فنی برای تحلیل {percent(report.readiness)} · از ۷۰٪ مناسب، ۵۰
          تا ۶۹٪ نیازمند بهبود
        </p>
        {ai && (
          <div className="grid grid-cols-2 gap-1">
            <span>وضوح {percent(ai.focus)}</span>
            <span>نور {percent(ai.lighting)}</span>
            <span>کادربندی {percent(ai.framing)}</span>
            <span>جزئیات {percent(ai.detail)}</span>
          </div>
        )}
        {warnings.length ? (
          warnings.map((code) => <p key={code}>{hints[code]}</p>)
        ) : (
          <p>مشکل مهمی در کیفیت عکس پیدا نشد.</p>
        )}
        <p>
          {report.isolated
            ? "محصول از زمینه جداست."
            : "برای حفظ دقیق‌تر شکل محصول، از عکس با زمینهٔ شفاف و حاشیهٔ خالی استفاده کنید."}
        </p>
      </details>
    </div>
  )
}
