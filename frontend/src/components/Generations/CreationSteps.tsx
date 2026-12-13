import { Check } from "lucide-react"
import { useI18n } from "@/i18n"

export function CreationSteps({ step }: { step: 1 | 2 | 3 | 4 | 5 }) {
  const { t, formatNumber } = useI18n()
  return (
    <ol className="flex items-start text-xs sm:text-sm">
      {["Product", "Style", "Generate", "Review", "Download"].map(
        (label, index) => {
          const n = index + 1
          return (
            <li
              key={label}
              aria-current={n === step ? "step" : undefined}
              className="relative grid flex-1 justify-items-center gap-2 text-muted-foreground aria-[current]:font-semibold aria-[current]:text-foreground"
            >
              {n > 1 && (
                <span className="absolute end-1/2 top-3.5 h-px w-full bg-border" />
              )}
              <span
                className={
                  "relative z-[1] grid size-7 place-items-center rounded-full " +
                  (n === step
                    ? "bg-primary text-primary-foreground"
                    : n < step
                      ? "bg-card text-[var(--gold)] ring-1 ring-[var(--gold)]"
                      : "bg-muted ring-1 ring-border")
                }
              >
                {n < step ? (
                  <Check aria-label={t("completed")} size={15} />
                ) : (
                  formatNumber(n)
                )}
              </span>
              {t(label)}
            </li>
          )
        },
      )}
    </ol>
  )
}
