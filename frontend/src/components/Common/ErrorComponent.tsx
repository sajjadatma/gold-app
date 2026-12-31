import { Link } from "@tanstack/react-router"
import { CircleAlert } from "lucide-react"
import { EmptyState } from "@/components/Shell/EmptyState"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"

export default function ErrorComponent() {
  const { t } = useI18n()
  return (
    <main
      className="grid min-h-svh place-items-center p-4"
      data-testid="error-component"
    >
      <EmptyState
        className="w-full max-w-md"
        icon={CircleAlert}
        title={t("Error")}
        heading="h1"
        hint={t("Something went wrong. Please try again.")}
        action={
          <Button asChild>
            <Link to="/">{t("Go Home")}</Link>
          </Button>
        }
      />
    </main>
  )
}
