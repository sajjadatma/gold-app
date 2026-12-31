import { AlertCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"

export function QueryError({ onRetry }: { onRetry?: () => void }) {
  const { t } = useI18n()

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-[18px] bg-[var(--bad-bg)] p-4 text-[var(--bad)]"
    >
      <AlertCircle aria-hidden className="size-5 shrink-0" />
      <p className="min-w-0 flex-[1_1_12rem] text-sm font-semibold">
        {t("Could not load data. Please try again.")}
      </p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("Retry")}
        </Button>
      ) : null}
    </div>
  )
}
