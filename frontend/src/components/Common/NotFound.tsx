import { Link } from "@tanstack/react-router"
import { FileQuestion } from "lucide-react"
import { EmptyState } from "@/components/Shell/EmptyState"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"

export default function NotFound() {
  const { t } = useI18n()
  return (
    <main
      className="grid min-h-svh place-items-center p-4"
      data-testid="not-found"
    >
      <EmptyState
        className="w-full max-w-md"
        icon={FileQuestion}
        title={t("404")}
        heading="h1"
        hint={t("The page you are looking for was not found.")}
        action={
          <Button asChild>
            <Link to="/">{t("Home")}</Link>
          </Button>
        }
      />
    </main>
  )
}
