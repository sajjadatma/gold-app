import { FileText, ImageIcon } from "lucide-react"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

export function LibraryNavigation({
  value,
  onChange,
}: {
  value: "images" | "content"
  onChange: (value: "images" | "content") => void
}) {
  const { t } = useI18n()
  return (
    <fieldset
      aria-label={t("Library sections")}
      className="inline-flex w-full max-w-md gap-1 rounded-2xl border border-border bg-muted/40 p-1 sm:w-auto"
    >
      {(
        [
          ["images", ImageIcon, "Images"],
          ["content", FileText, "Content"],
        ] as const
      ).map(([key, Icon, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-w-36",
            value === key
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
          {t(label)}
        </button>
      ))}
    </fieldset>
  )
}
