import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Megaphone,
  Send,
  Sparkles,
  Wand2,
  XCircle,
} from "lucide-react"
import { useEffect, useState } from "react"
import { ContentService, GenerationsService, ProductsService } from "@/client"
import { planSearch, usePlan } from "@/components/Calendar/workflow"
import { NoBrand } from "@/components/Common/NoBrand"
import { Compare } from "@/components/Generations/Compare"
import { CreationSteps } from "@/components/Generations/CreationSteps"
import { ExportPreview } from "@/components/Generations/ExportPreview"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { ProductImage } from "@/components/Products/ProductImage"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import { Textarea } from "@/components/ui/textarea"
import { useBrand } from "@/hooks/useBrand"
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard"
import useCustomToast from "@/hooks/useCustomToast"
import { useExportBranding } from "@/hooks/useExportBranding"
import { pageTitle, useI18n } from "@/i18n"
import {
  type ContentExportFormat,
  downloadContentExport,
  isApprovedForDownload,
} from "@/lib/contentExport"
import { handleError } from "@/utils"

export const Route = createFileRoute("/_layout/content/$id")({
  validateSearch: planSearch,
  component: ContentDetailPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Content Draft - Jewelry Brand Studio",
          "پیش‌نویس محتوا - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function ContentDetailPage() {
  const plan = usePlan()
  const { id } = Route.useParams()
  const { brand } = useBrand()
  const queryClient = useQueryClient()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { t, formatDate, formatNumber } = useI18n()
  const [caption, setCaption] = useState("")
  const [cta, setCta] = useState("")
  const [hashtags, setHashtags] = useState("")
  const [, copyText] = useCopyToClipboard()

  const { data, isLoading } = useQuery({
    queryKey: ["draft", brand?.id, id],
    queryFn: async () =>
      (
        await ContentService.readDraft({
          path: { brand_id: brand?.id ?? "", draft_id: id },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const { data: generation } = useQuery({
    queryKey: ["generation", brand?.id, data?.generation_request_id],
    enabled: Boolean(brand && data),
    queryFn: async () =>
      (
        await GenerationsService.readGeneration({
          path: {
            brand_id: brand?.id ?? "",
            request_id: data?.generation_request_id ?? "",
          },
        })
      ).data,
  })
  const sourceId = generation?.parameters_json.source_image_id
  const { data: product } = useQuery({
    queryKey: ["product", brand?.id, data?.product_id],
    queryFn: async () =>
      (
        await ProductsService.readProduct({
          path: {
            brand_id: brand?.id ?? "",
            product_id: data?.product_id ?? "",
          },
        })
      ).data,
    enabled: Boolean(brand && data?.product_id),
  })

  useEffect(() => {
    if (data) {
      setCaption(data.caption)
      setCta(data.cta ?? "")
      setHashtags(data.hashtags)
    }
  }, [data])

  const refresh = async () => {
    void queryClient.invalidateQueries({ queryKey: ["planner", brand?.id] })
    void queryClient.invalidateQueries({ queryKey: ["inbox", brand?.id] })
    await queryClient.invalidateQueries({ queryKey: ["draft", brand?.id, id] })
    await queryClient.invalidateQueries({ queryKey: ["drafts", brand?.id] })
  }

  const options = useExportBranding(brand, generation?.brand_profile_id)

  const exportImage = useMutation({
    mutationFn: (format: ContentExportFormat) => {
      if (!brand || !data) throw new Error("Missing export source")
      if (!options.ready) throw new Error("Brand unavailable")
      return downloadContentExport({
        brandId: brand.id,
        brandName: options.name,
        assetId: data.generated_asset_id,
        productName: data.product_name,
        format,
        branding: options.branding,
      })
    },
    onError: () => showErrorToast(t("Could not create the download.")),
  })

  const generate = useMutation({
    mutationFn: async (options: {
      force: boolean
      kind: "post" | "ad"
      instruction?: string
    }) =>
      ContentService.generateCaptionEndpoint({
        path: { brand_id: brand?.id ?? "", draft_id: id },
        body: {
          force: options.force,
          kind: options.kind,
          instruction: options.instruction || null,
        },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Caption generated"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const save = useMutation({
    mutationFn: async () =>
      ContentService.updateDraft({
        path: { brand_id: brand?.id ?? "", draft_id: id },
        body: { caption, cta, hashtags },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Draft saved"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const approve = useMutation({
    mutationFn: async () =>
      ContentService.approveDraft({
        path: { brand_id: brand?.id ?? "", draft_id: id },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Content approved"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const reject = useMutation({
    mutationFn: async () =>
      ContentService.rejectDraft({
        path: { brand_id: brand?.id ?? "", draft_id: id },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Content rejected"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const submit = useMutation({
    mutationFn: async () =>
      ContentService.submitDraft({
        path: { brand_id: brand?.id ?? "", draft_id: id },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Draft submitted for approval"))
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />
  if (isLoading)
    return <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
  if (!data)
    return (
      <p className="text-sm text-muted-foreground">{t("Draft not found.")}</p>
    )

  const sourceImage = !generation
    ? undefined
    : sourceId
      ? { id: String(sourceId) }
      : (product?.images.find((image) => image.is_primary) ??
        product?.images[0])
  const isEditable = !["published", "publish_failed"].includes(data.status)
  const canSubmit = ["draft", "rejected"].includes(data.status)
  const isOwner = brand.role === "owner"
  const canReview = isOwner && data.status === "needs_approval"
  const approvedCopy = [data.caption, data.cta, data.hashtags]
    .map((text) => text?.trim())
    .filter(Boolean)
    .join("\n\n")
  const hasUnsavedCopy =
    caption !== data.caption ||
    cta !== (data.cta ?? "") ||
    hashtags !== data.hashtags
  const canExport =
    isApprovedForDownload(data) && data.integrity_status !== "failed"
  const statusGuide =
    data.status === "needs_approval"
      ? t("Review the image and caption, then approve or reject.")
      : canExport
        ? t(
            "This content is approved. Download the image and copy the caption.",
          )
        : data.status === "rejected"
          ? t("Revise the caption, then submit it for approval again.")
          : t("Edit the caption, then submit it for approval.")

  const generatingCaption =
    generate.isPending &&
    generate.variables?.kind === "post" &&
    !generate.variables?.instruction
  const generatingAd = generate.isPending && generate.variables?.kind === "ad"
  const generatingRewrite =
    generate.isPending && Boolean(generate.variables?.instruction)

  return (
    <div className="mx-auto max-w-[80rem] space-y-6 pb-8">
      <Button variant="ghost" size="sm" asChild className="-ms-2">
        <Link to="/content" search={{ tab: "content" }}>
          <ArrowLeft className="rtl-flip me-2 h-4 w-4" /> {t("All content")}
        </Link>
      </Button>

      <CreationSteps step={canExport && !hasUnsavedCopy ? 5 : 4} />
      <PageHeader
        icon={FileText}
        title={data.product_name || plan.entry?.title || t("Content draft")}
        subtitle={[
          data.brand_profile_version
            ? t("Profile v{version}", {
                version: formatNumber(data.brand_profile_version),
              })
            : null,
          data.model_name
            ? t("Model: {name}", { name: data.model_name })
            : null,
          t(data.product_category),
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={<Badge>{t(data.status)}</Badge>}
      />

      <p
        data-content-guidance
        className="rounded-[18px] bg-secondary px-4 py-3 text-sm text-secondary-foreground"
      >
        {statusGuide}
      </p>

      {data.integrity_status === "failed" ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {t(
            "Integrity failed: this output cannot be approved. Regenerate the image.",
          )}
        </p>
      ) : data.integrity_status === "needs_review" ? (
        <p className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
          {t(
            "Integrity needs review. Compare the source and generated jewelry carefully before approving.",
          )}
        </p>
      ) : null}

      {sourceImage && generation && (
        <Compare
          brandId={brand.id}
          productId={data.product_id}
          imageId={sourceImage.id}
          assetId={data.generated_asset_id}
        />
      )}
      <div className="grid gap-5 @[44rem]:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("Source jewelry")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-square max-h-[48dvh] w-full overflow-hidden rounded-2xl bg-muted">
              {sourceImage ? (
                <ProductImage
                  brandId={brand.id}
                  productId={data.product_id}
                  imageId={sourceImage.id}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {t("Source unavailable")}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("Generated image")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="aspect-square max-h-[48dvh] w-full overflow-hidden rounded-2xl bg-muted">
              <GeneratedImage
                brandId={brand.id}
                assetId={data.generated_asset_id}
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t("Integrity")}</span>
              <Badge
                variant={
                  data.integrity_status === "failed" ? "destructive" : "outline"
                }
                className="capitalize"
              >
                {t(data.integrity_status)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("Social copy")}</CardTitle>
          <CardDescription>
            {t("Generated from the active brand profile and product metadata.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <LoadingButton
              variant="outline"
              onClick={() => {
                if (data.user_edited) {
                  if (
                    window.confirm(
                      t(
                        "You edited this caption manually. Regenerating will replace your text. Continue?",
                      ),
                    )
                  ) {
                    generate.mutate({ force: true, kind: "post" })
                  }
                } else {
                  generate.mutate({ force: false, kind: "post" })
                }
              }}
              disabled={generate.isPending || !isEditable}
              loading={generatingCaption}
            >
              {!generatingCaption && <Sparkles className="me-2 h-4 w-4" />}
              {generate.isPending
                ? t("Generating caption...")
                : t("Generate caption")}
            </LoadingButton>
            <LoadingButton
              variant="outline"
              onClick={() => {
                if (
                  data.user_edited &&
                  !window.confirm(
                    t(
                      "You edited this caption manually. Regenerating will replace your text. Continue?",
                    ),
                  )
                )
                  return
                generate.mutate({ force: true, kind: "ad" })
              }}
              disabled={generate.isPending || !isEditable}
              loading={generatingAd}
            >
              {!generatingAd && <Megaphone className="me-2 h-4 w-4" />}
              {generate.isPending && generate.variables?.kind === "ad"
                ? t("Writing ad copy...")
                : t("Advertising copy")}
            </LoadingButton>
            <LoadingButton
              variant="outline"
              onClick={() => {
                if (
                  !window.confirm(
                    t("Rewriting replaces the current caption. Continue?"),
                  )
                )
                  return
                generate.mutate({
                  force: true,
                  kind: "post",
                  instruction: t("Make it shorter and warmer."),
                })
              }}
              disabled={
                generate.isPending || !isEditable || !data.caption.trim()
              }
              loading={generatingRewrite}
            >
              {!generatingRewrite && <Wand2 className="me-2 h-4 w-4" />}
              {generate.isPending && generate.variables?.instruction
                ? t("Rewriting...")
                : t("Rewrite")}
            </LoadingButton>
            {data.user_edited ? (
              <Badge variant="outline">{t("Manually edited")}</Badge>
            ) : null}
          </div>

          {data.alternative_captions_json.length ? (
            <div className="space-y-2">
              <Label>{t("Alternatives")}</Label>
              {data.alternative_captions_json.map((alternative, index) => (
                <button
                  key={index}
                  type="button"
                  className="w-full rounded-[14px] border border-border bg-card p-3 text-start text-sm transition-colors hover:bg-muted/60"
                  onClick={() => setCaption(alternative)}
                >
                  {alternative}
                </button>
              ))}
            </div>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="caption">{t("Caption")}</Label>
            <Textarea
              id="caption"
              rows={5}
              value={caption}
              disabled={!isEditable}
              onChange={(event) => setCaption(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="cta">{t("Call to action")}</Label>
              <Input
                id="cta"
                value={cta}
                disabled={!isEditable}
                onChange={(event) => setCta(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hashtags">{t("Hashtags")}</Label>
              <Input
                id="hashtags"
                value={hashtags}
                disabled={!isEditable}
                onChange={(event) => setHashtags(event.target.value)}
              />
            </div>
          </div>
          <div className="action-dock flex flex-wrap gap-2">
            <LoadingButton
              variant="outline"
              onClick={() => save.mutate()}
              disabled={!isEditable}
              loading={save.isPending}
            >
              {save.isPending ? t("Saving...") : t("Save draft")}
            </LoadingButton>
            {canSubmit ? (
              <LoadingButton
                onClick={() => submit.mutate()}
                disabled={hasUnsavedCopy}
                loading={submit.isPending}
              >
                {!submit.isPending && <Send className="me-2 h-4 w-4" />}
                {t("Submit for approval")}
              </LoadingButton>
            ) : null}
            {canReview ? (
              <>
                <LoadingButton
                  onClick={() => approve.mutate()}
                  disabled={
                    hasUnsavedCopy || data.integrity_status === "failed"
                  }
                  loading={approve.isPending}
                >
                  {!approve.isPending && (
                    <CheckCircle2 className="me-2 h-4 w-4" />
                  )}
                  {t("Approve")}
                </LoadingButton>
                <LoadingButton
                  variant="outline"
                  onClick={() => {
                    if (window.confirm(t("Reject this content draft?"))) {
                      reject.mutate()
                    }
                  }}
                  loading={reject.isPending}
                >
                  {!reject.isPending && <XCircle className="me-2 h-4 w-4" />}
                  {t("Reject")}
                </LoadingButton>
              </>
            ) : null}
          </div>
          {hasUnsavedCopy && isEditable && !canExport ? (
            <p className="text-sm text-muted-foreground">
              {t("Save your changes before continuing.")}
            </p>
          ) : null}
          {data.status === "approved" && data.approved_at ? (
            <p className="text-sm text-muted-foreground">
              {t("Approved by Owner on {date}.", {
                date: formatDate(data.approved_at, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }),
              })}
              .
            </p>
          ) : null}
        </CardContent>
      </Card>

      {canExport ? (
        <Card id="output" className="scroll-mt-24">
          <CardHeader>
            <CardTitle>{t("Download for manual publishing")}</CardTitle>
            <CardDescription>
              {t(
                "Download an image with your brand and product names, then copy the approved caption.",
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {options.selector}
            {options.ready && !hasUnsavedCopy && !save.isPending && (
              <ExportPreview
                key={data.id}
                brandId={brand.id}
                brandName={options.name}
                branding={options.branding}
                assetId={data.generated_asset_id}
                productName={data.product_name}
              />
            )}
            <div className="action-dock flex flex-wrap gap-2">
              {(plan.entry?.kind === "story"
                ? (["story", "post"] as const)
                : (["post", "story"] as const)
              ).map((format) => {
                const exportingThis =
                  exportImage.isPending && exportImage.variables === format
                return (
                  <LoadingButton
                    key={format}
                    variant={format === "post" ? "default" : "outline"}
                    onClick={() => exportImage.mutate(format)}
                    disabled={
                      !options.ready ||
                      exportImage.isPending ||
                      hasUnsavedCopy ||
                      save.isPending
                    }
                    loading={exportingThis}
                  >
                    {!exportingThis && <Download className="h-4 w-4" />}
                    {exportingThis
                      ? t("Preparing download...")
                      : t(
                          format === "post"
                            ? "Download post"
                            : "Download story",
                        )}
                  </LoadingButton>
                )
              })}
              <Button
                variant="outline"
                disabled={!approvedCopy || hasUnsavedCopy || save.isPending}
                onClick={async () => {
                  if (await copyText(approvedCopy))
                    showSuccessToast(t("Caption copied"))
                  else showErrorToast(t("Could not copy the caption."))
                }}
              >
                <Copy className="h-4 w-4" /> {t("Copy approved caption")}
              </Button>
              {plan.entry?.draft_id === id && !plan.entry.published_at && (
                <Button
                  disabled={
                    hasUnsavedCopy || save.isPending || plan.update.isPending
                  }
                  onClick={() => {
                    if (window.confirm(t("Have you published this content?")))
                      plan.update.mutate({ published: true })
                  }}
                >
                  {t("Mark as published")}
                </Button>
              )}
            </div>
            {hasUnsavedCopy ? (
              <p className="text-sm text-muted-foreground">
                {t("Save and approve your changes before downloading.")}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
