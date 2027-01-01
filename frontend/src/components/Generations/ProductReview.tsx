import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useI18n } from "@/i18n"

const checks = [
  "Shape, proportions and clasp",
  "Metal color, finish and engraving",
  "Stones, placement and prongs",
] as const

export function ProductReview({
  ready,
  pending,
  failed,
  confirm,
}: {
  ready: boolean
  pending: boolean
  failed: boolean
  confirm: () => void
}) {
  const { t } = useI18n()
  const id = useId()
  const [matched, setMatched] = useState<string[]>([])
  return (
    <fieldset
      className="grid min-w-0 gap-1 border-t pt-2"
      disabled={!ready || pending}
    >
      <legend className="float-start w-full text-sm font-semibold">
        {t("Only confirm details you can verify against the original.")}
      </legend>
      <div className="grid sm:grid-cols-3 sm:gap-3">
        {checks.map((check, i) => (
          <label
            key={check}
            htmlFor={id + i}
            className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox
              id={id + i}
              checked={matched.includes(check)}
              disabled={!ready || pending}
              onCheckedChange={(next) =>
                setMatched((current) =>
                  next === true
                    ? [...current, check]
                    : current.filter((item) => item !== check),
                )
              }
            />
            {t(check)}
          </label>
        ))}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t("Could not record your review. Try again.")}
        </p>
      )}
      <Button
        disabled={!ready || pending || matched.length !== checks.length}
        onClick={confirm}
      >
        {t(pending ? "Saving review…" : "Confirm product match")}
      </Button>
    </fieldset>
  )
}
