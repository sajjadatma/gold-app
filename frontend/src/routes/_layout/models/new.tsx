import { useMutation } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { UserRoundPlus } from "lucide-react"
import { useState } from "react"
import { BrandModelsService } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { PageHeader } from "@/components/Shell/PageHeader"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/models/new")({
  component: NewModelPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "New Brand Model - Jewelry Brand Studio",
          "مدل جدید برند - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function NewModelPage() {
  const { brand } = useBrand()
  const navigate = useNavigate()
  const { showErrorToast } = useCustomToast()
  const { t } = useI18n()
  const [type, setType] = useState<"virtual" | "real">("virtual")
  const [name, setName] = useState("")
  const [config, setConfig] = useState({
    gender_presentation: "",
    age_range: "",
    skin: "",
    hair: "",
    makeup: "",
    wardrobe: "",
    hands_and_nails: "",
    notes: "",
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (!brand) throw new Error(t("No brand selected"))
      return (
        await BrandModelsService.createModel({
          path: { brand_id: brand.id },
          body: { type, name, config_json: config },
        })
      ).data
    },
    onSuccess: (model) => {
      navigate({ to: "/models/$id", params: { id: model.id } })
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />

  const field = (key: keyof typeof config, label: string) => (
    <div className="grid gap-2">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        value={config[key]}
        onChange={(event) =>
          setConfig({ ...config, [key]: event.target.value })
        }
      />
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        icon={UserRoundPlus}
        title={t("New brand model")}
        subtitle={t(
          "Virtual models use reference-based generation. Real models require reference photos and a consent record.",
        )}
      />

      <form
        className="grid grid-cols-1 items-start gap-5 @[50rem]:grid-cols-[minmax(16rem,35%)_minmax(0,1fr)]"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim()) mutation.mutate()
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>{t("Model basics")}</CardTitle>
            <CardDescription>
              {t("The active brand profile guides the style.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="model-type">{t("Type")}</Label>
              <Select
                value={type}
                onValueChange={(value) => setType(value as "virtual" | "real")}
              >
                <SelectTrigger id="model-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="virtual">{t("Virtual model")}</SelectItem>
                  <SelectItem value="real">{t("Real model")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="model-name">{t("Name")}</Label>
              <Input
                id="model-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t("e.g. Aria")}
              />
            </div>
          </CardContent>
        </Card>
        <Card className="panel-in" key={type}>
          <CardHeader>
            <CardTitle>
              {type === "virtual"
                ? t("Visual direction")
                : t("Real model references and consent")}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            {type === "virtual" ? (
              <div className="grid gap-4 md:grid-cols-2">
                {field("gender_presentation", t("Gender presentation"))}
                {field("age_range", t("Apparent age range"))}
                {field("skin", t("Skin appearance"))}
                {field("hair", t("Hair"))}
                {field("makeup", t("Makeup"))}
                {field("wardrobe", t("Wardrobe"))}
                {field("hands_and_nails", t("Hands and nails"))}
                <div className="grid gap-2 md:col-span-2">
                  <Label htmlFor="notes">{t("Notes")}</Label>
                  <Textarea
                    id="notes"
                    rows={3}
                    value={config.notes}
                    onChange={(event) =>
                      setConfig({ ...config, notes: event.target.value })
                    }
                  />
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-secondary/40 p-4 text-sm text-muted-foreground">
                {t(
                  "Create the model first, then upload reference photos and record the model's consent on the detail page.",
                )}
              </p>
            )}

            <LoadingButton
              type="submit"
              disabled={!name.trim()}
              loading={mutation.isPending}
            >
              {mutation.isPending ? t("Creating...") : t("Create model")}
            </LoadingButton>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
