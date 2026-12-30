import { CircleCheck, Info, Loader2 } from "lucide-react"
import type { PhotoCheck } from "@/client"
import { Button } from "@/components/ui/button"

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
  failed,
  accepted,
  accept,
  retry,
  change,
}: {
  report?: PhotoCheck
  failed: boolean
  accepted: boolean
  accept: () => void
  retry: () => void
  change: () => void
}) {
  if (failed)
    return (
      <div role="alert" className="rounded-xl border p-3 text-sm">
        بررسی عکس انجام نشد. اعتباری مصرف نشده است.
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
  const needsChoice = warnings.length > 0 && !accepted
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
      {needsChoice && (
        <div role="status" className="flex items-start gap-2">
          <Info className="mt-1 size-4 shrink-0 text-primary" />
          <div>
            <p className="font-semibold">برای نتیجهٔ بهتر</p>
            <p className="mt-1 leading-6">{tip}</p>
          </div>
        </div>
      )}
      {needsChoice && (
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
