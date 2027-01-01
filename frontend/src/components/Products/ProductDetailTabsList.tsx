import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n } from "@/i18n"

export function ProductDetailTabsList() {
  const { t } = useI18n()
  return (
    <TabsList className="grid h-auto w-full max-w-2xl grid-cols-3 gap-1 rounded-[18px] bg-muted p-1">
      {(
        [
          ["overview", "Overview"],
          ["photos", "Source photos"],
          ["content", "Generated content"],
        ] as const
      ).map(([value, label]) => (
        <TabsTrigger
          key={value}
          value={value}
          className="h-auto min-h-11 min-w-0 rounded-[14px] px-1 text-xs whitespace-normal data-[state=active]:text-primary @sm:px-3 @sm:text-sm"
        >
          {t(label)}
        </TabsTrigger>
      ))}
    </TabsList>
  )
}
