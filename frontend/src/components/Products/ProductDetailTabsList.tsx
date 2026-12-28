import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n } from "@/i18n"

export function ProductDetailTabsList() {
  const { t } = useI18n()
  return (
    <TabsList className="h-auto w-full max-w-4xl justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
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
          className="h-12 flex-none rounded-none border-x-0 border-t-0 border-b-2 px-4 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
        >
          {t(label)}
        </TabsTrigger>
      ))}
    </TabsList>
  )
}
