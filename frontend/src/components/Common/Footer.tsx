import { useI18n } from "@/i18n"

export function Footer() {
  const { t } = useI18n()
  return (
    <footer className="border-t px-6 py-4">
      <p className="text-sm text-muted-foreground">{t("Zarnegar")}</p>
    </footer>
  )
}
