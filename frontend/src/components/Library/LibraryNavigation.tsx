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
      className="inline-flex w-full min-w-0 max-w-md gap-1 rounded-[18px] bg-muted p-1 sm:w-auto"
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
            "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-[14px] px-2 @xs:px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-w-36",
            value === key
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
          )}
        >
          <Icon aria-hidden="true" className="hidden size-4 @[17rem]:block" />
          {t(label)}
        </button>
      ))}
    </fieldset>
  )
}
