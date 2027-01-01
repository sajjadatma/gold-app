import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Plus, UserRound } from "lucide-react"
import { BrandModelsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"
import { getInitials } from "@/utils"

export const Route = createFileRoute("/_layout/models/")({
  component: ModelsPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Brand Models - Jewelry Brand Studio",
          "مدل‌های برند - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function ModelsPage() {
  const { brand } = useBrand()
  const { t, formatDate } = useI18n()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["models", brand?.id],
    queryFn: async () =>
      (
        await BrandModelsService.readModels({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />

  return (
    <div className="mx-auto max-w-[112rem] space-y-6">
      <PageHeader
        cover="models"
        title={t("Brand models")}
        subtitle={t("Real or virtual people who wear the jewelry.")}
        actions={
          <Button asChild>
            <Link to="/models/new">
              <Plus className="mr-2 h-4 w-4" /> {t("New model")}
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">
          {t("Loading models...")}
        </p>
      ) : !data?.data.length ? (
        <EmptyState
          icon={UserRound}
          title={t("No brand models")}
          hint={t(
            "No models yet. Create a virtual model or add a real model with consent.",
          )}
        />
      ) : (
        <div className="grid gap-4 @xl:grid-cols-2 @[54rem]:grid-cols-3 @[1360px]:grid-cols-4">
          {data.data.map((model) => (
            <Link key={model.id} to="/models/$id" params={{ id: model.id }}>
              <Card className="apple-card-hover h-full justify-between gap-5">
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="grid min-w-0 gap-3 text-lg [overflow-wrap:anywhere]">
                      <span
                        aria-hidden
                        className="grid size-14 place-items-center rounded-full bg-secondary text-primary"
                      >
                        {getInitials(model.name)}
                      </span>
                      {model.name}
                    </CardTitle>
                    {model.is_default ? <Badge>{t("Default")}</Badge> : null}
                  </div>
                  <CardDescription className="capitalize">
                    {t(model.type)} · {t(model.status)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="border-t pt-4 text-xs text-muted-foreground">
                  {t("Updated {date}", {
                    date: formatDate(model.updated_at),
                  })}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
