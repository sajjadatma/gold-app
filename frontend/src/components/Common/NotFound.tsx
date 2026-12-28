import { Link } from "@tanstack/react-router"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"

const NotFound = () => {
  const { t } = useI18n()
  return (
    <div
      className="flex min-h-screen items-center justify-center flex-col p-4"
      data-testid="not-found"
    >
      <div className="flex items-center z-10">
        <div className="flex flex-col items-center justify-center p-4">
          <span className="text-6xl md:text-8xl font-bold leading-none mb-4">
            404
          </span>
          <h1 className="text-2xl font-bold mb-2">{t("Oops!")}</h1>
        </div>
      </div>

      <p className="text-lg text-muted-foreground mb-4 text-center z-10">
        {t("The page you are looking for was not found.")}
      </p>
      <div className="z-10">
        <Button asChild className="mt-4">
          <Link to="/">{t("Home")}</Link>
        </Button>
      </div>
    </div>
  )
}

export default NotFound
