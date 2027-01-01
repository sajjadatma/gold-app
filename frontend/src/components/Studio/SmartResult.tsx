import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import {
  Aperture,
  ArrowLeft,
  Bookmark,
  Download,
  SlidersHorizontal,
} from "lucide-react"
import { useEffect, useState } from "react"
import {
  type GenerationDetail,
  GenerationsService,
  type SmartInput,
} from "@/client"
import { AddPlan } from "@/components/Calendar/QuickPlan"
import { usePlan, useResume } from "@/components/Calendar/workflow"
import { Compare } from "@/components/Generations/Compare"
import { GeneratedImage } from "@/components/Generations/GeneratedImage"
import { ImagePreview } from "@/components/Library/ImagePreview"
import { ProductImage } from "@/components/Products/ProductImage"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useStudioPrices } from "@/hooks/useStudioPrices"
import { useI18n } from "@/i18n"
import { toPersianDigits } from "@/lib/persianNumber"
import { downloadPrivateFile, fetchPrivateFile } from "@/lib/privateFiles"
import { AttachToProductDialog } from "./AttachToProductDialog"
import { type Edit, PhotoEditor } from "./PhotoEditor"
import { type CellCheck, cellStyle, PreviewGrid } from "./PreviewGrid"
import { styles, zar } from "./SmartPicker"

const features = {
  shape: "فرم و ابعاد",
  stones: "سنگ‌ها",
  links: "حلقه‌ها و اتصالات",
  clasp: "قفل",
  metal: "رنگ و جنس فلز",
  markings: "حکاکی و نشانه‌ها",
  scale: "اندازهٔ محصول نسبت به محیط",
}
type Expert = {
  decision: "accept" | "review" | "reject"
  changed: (keyof typeof features)[]
}

export function SmartResult({
  data,
  retry,
  retrying,
  signature,
}: {
  signature?: React.ReactNode
  data: GenerationDetail
  retry: () => void
  retrying: boolean
}) {
  const { id, brand_id, parameters_json: p, status } = data
  const plan = usePlan()
  const resume = useResume(brand_id)
  const { t } = useI18n()
  const path = { brand_id, request_id: id }
  const unclearProduct = data.error_message === "Product details not visible"
  const missingPassport =
    unclearProduct || data.error_message === "Product passport unavailable"
  const final = p.kind === "final"
  const locked = p.strategy === "lock"
  const asset = data.assets[0]
  const key = `smart-cell:${id}`
  const [selected, choose] = useState<number | null>(() => {
    if (plan.entry?.generation_id === id) return plan.entry.selected_cell
    const saved = sessionStorage.getItem(key)
    return saved && /^[0-8]$/.test(saved) ? Number(saved) : null
  })
  const fidelity = asset?.integrity_findings_json?.fidelity as
    | {
        cells?: (CellCheck & { expert?: Expert })[]
        expert?: Expert
        expert_available?: boolean
      }
    | undefined
  const checks = fidelity?.cells
  const check = selected === null ? undefined : checks?.[selected]
  const suspect = check?.status === "suspect"
  const expert = final ? fidelity?.expert : check?.expert
  const rejected = suspect || expert?.decision === "reject"
  const incompleteGrid =
    !final &&
    data.provider === "kie" &&
    (fidelity?.expert_available !== true ||
      checks?.length !== 9 ||
      checks.some((item) => !item.expert?.decision))
  const reference = [
    p.source_image_id,
    ...(Array.isArray(p.additional_image_ids) ? p.additional_image_ids : []),
  ][check?.view ?? 0]
  const [showPrevious, setShowPrevious] = useState(false)
  const [editing, setEditing] = useState(false)
  const [attach, setAttach] = useState(false)
  const navigate = useNavigate()
  const cache = useQueryClient()
  const { data: prices } = useStudioPrices(brand_id)
  const session = String(p.session_id)
  const history = useQuery({
    queryKey: ["smart-history", brand_id, session, id, status],
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id },
          query: { smart_session: session },
        })
      ).data.data,
  })
  const batches =
    history.data
      ?.filter(
        (g) =>
          g.status === "completed" &&
          g.parameters_json.kind === "grid" &&
          g.assets?.length,
      )
      .reverse() ?? []
  const versions =
    history.data
      ?.filter(
        (g) =>
          g.parameters_json.kind === "final" &&
          g.parameters_json.batch_id === p.batch_id &&
          g.parameters_json.cell === p.cell &&
          g.status === "completed" &&
          g.assets?.length,
      )
      .reverse() ?? []
  const previous = versions.find((v) => v.id === p.edit_from)?.assets?.[0]
  const parent = batches.find((g) => g.id === p.batch_id)
  const sheet = final ? parent?.assets?.[0]?.id : asset?.id
  const file = (assetId: string) =>
    "/api/v1/brands/" +
    brand_id +
    "/generations/assets/" +
    assetId +
    "/download"
  const blob = useQuery({
    queryKey: ["smart-sheet", brand_id, sheet],
    enabled: !!sheet,
    staleTime: Infinity,
    queryFn: () => fetchPrivateFile(file(String(sheet))),
  })
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob.data) return
    const src = URL.createObjectURL(blob.data)
    setUrl(src)
    return () => URL.revokeObjectURL(src)
  }, [blob.data])
  const review = useMutation({
    retry: false,
    mutationFn: async (action: "save" | "report" | "recheck") =>
      (await GenerationsService.reviewSmart({ path, query: { action } })).data,
    onSuccess: (result) => {
      cache.setQueryData(["generation", brand_id, id], result)
      void cache.invalidateQueries({ queryKey: ["library"] })
    },
  })
  const download = useMutation({
    mutationFn: () => downloadPrivateFile(file(asset.id), `zarnegar-${id}.png`),
  })
  const create = useMutation({
    mutationFn: async (input: Exclude<SmartInput["action"], "edit"> | Edit) => {
      const edit = typeof input === "string" ? undefined : input
      const action = typeof input === "string" ? input : "edit"
      const manual =
        edit && "adjustments" in edit ? edit.adjustments : undefined
      const instruction =
        edit && "instruction" in edit ? edit.instruction : undefined
      const cell = action === "more" ? null : final ? Number(p.cell) : selected
      const batch_id = final ? String(p.batch_id) : id
      const token = ["smart", brand_id, plan.id, batch_id, action, cell].join(
        ":",
      )
      const identity = edit
        ? token +
          ":" +
          id +
          ":" +
          Array.from(
            new Uint8Array(
              await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(JSON.stringify(edit)),
              ),
            ),
          ).join(".")
        : token
      const client_request_id =
        sessionStorage.getItem(identity) ?? crypto.randomUUID()
      sessionStorage.setItem(identity, client_request_id)
      const result = await GenerationsService.createGeneration({
        path: { brand_id },
        body: {
          ...plan.link,
          client_request_id,
          quoted_units: manual
            ? 0
            : action === "final" || edit
              ? prices?.smart_final
              : prices?.smart_preview,
          edit_instruction: instruction,
          smart: {
            action,
            edit_from: edit ? id : undefined,
            adjustments: manual,
            batch_id,
            cell,
          },
        },
      })
      await cache.invalidateQueries({ queryKey: ["planner", brand_id] })
      await navigate({
        search: plan.search,
        to: "/studio/generations/$id",
        params: { id: result.data.id },
      })
      sessionStorage.removeItem(identity)
    },
  })
  const busy =
    review.isPending ||
    plan.update.isPending ||
    create.isPending ||
    retrying ||
    (prices?.kie_ready ?? 1) <= 0
  const amount = prices?.smart_final
  const cost = prices?.smart_preview

  const back =
    typeof p.batch_id === "string" ? (
      <Button variant="ghost" asChild>
        <Link
          search={plan.search}
          to="/studio/generations/$id"
          params={{ id: p.batch_id }}
        >
          بازگشت به پیشنهادها
        </Link>
      </Button>
    ) : null
  const existing =
    !final &&
    selected !== null &&
    history.data?.find(
      (g) =>
        g.parameters_json.batch_id === id &&
        g.parameters_json.cell === selected &&
        g.parameters_json.smart_action === "final" &&
        (g.status === "processing" ||
          g.status === "queued" ||
          (g.status === "completed" && g.assets?.length)),
    )
  const finalAction = existing ? (
    <Button className="max-md:order-first" asChild>
      <Link
        search={plan.search}
        to="/studio/generations/$id"
        params={{ id: existing.id }}
        onClick={(event) => {
          if (
            plan.entry &&
            !plan.entry.draft_id &&
            plan.entry.generation_id !== existing.id
          ) {
            event.preventDefault()
            plan.update.mutate(
              { resume_generation_id: existing.id },
              {
                onSuccess: () =>
                  void navigate({
                    to: "/studio/generations/$id",
                    params: { id: existing.id },
                    search: plan.search,
                  }),
              },
            )
          }
        }}
      >
        {existing.status === "completed"
          ? "مشاهده عکس نهایی"
          : "مشاهده روند ساخت"}
      </Link>
    </Button>
  ) : (
    <Button
      variant="default"
      className="max-md:order-first"
      disabled={busy || !amount || selected === null || rejected}
      onClick={() => create.mutate("final")}
    >
      ساخت عکس نهایی · {zar(amount)}
    </Button>
  )

  if (editing && asset)
    return (
      <section
        dir="rtl"
        lang="fa"
        className="@container mx-auto grid w-full max-w-5xl min-w-0 gap-4"
      >
        <PageHeader title="ویرایش عکس" />
        <PhotoEditor
          src={(import.meta.env.VITE_API_URL ?? "") + file(asset.id)}
          ratio={data.aspect_ratio}
          locked={locked}
          cost={(prices?.kie_ready ?? 1) > 0 ? amount : undefined}
          pending={create.isPending}
          error={
            create.isError
              ? "ویرایش ثبت نشد. اتصال و موجودی را بررسی کن."
              : undefined
          }
          submit={(edit) => create.mutate(edit)}
          close={() => {
            create.reset()
            setEditing(false)
          }}
        />
      </section>
    )

  return (
    <section
      dir="rtl"
      lang="fa"
      className="@container mx-auto grid w-full max-w-5xl min-w-0 gap-5"
    >
      <PageHeader
        icon={Aperture}
        title={final ? "عکس نهایی" : "یک پیشنهاد را انتخاب کن"}
        subtitle={
          <>
            {t(styles[p.smart_style as keyof typeof styles] ?? "")} ·{" "}
            {final ? "عکس نهایی" : "۹ پیشنهاد"}
            {final && asset?.width && asset.height ? (
              <bdi dir="ltr">
                {" "}
                · {asset.width} × {asset.height} px
              </bdi>
            ) : null}
          </>
        }
        actions={
          <Button variant="outline" asChild>
            <Link to="/studio">
              <ArrowLeft className="rtl:rotate-180" />
              استودیو
            </Link>
          </Button>
        }
      />
      {status === "failed" ? (
        <div
          role="alert"
          className="apple-card grid justify-items-start gap-4 rounded-[22px] bg-card p-5"
        >
          {missingPassport ? (
            <>
              <p>
                {unclearProduct
                  ? "جزئیات محصول در عکس مرجع مشخص نیست. عکسی انتخاب کن که کل قطعه و اتصالاتش دیده شود."
                  : "بررسی مشخصات محصول با خطای فنی روبه‌رو شد. نیازی به تغییر عکس نیست."}{" "}
                درخواست تولید عکس ارسال نشد.
              </p>
              <Button asChild variant="outline">
                <Link to="/studio">
                  {unclearProduct
                    ? "انتخاب عکس مرجع دیگر"
                    : "بازگشت به استودیو"}
                </Link>
              </Button>
            </>
          ) : (
            <p>ساخت عکس انجام نشد. پیشنهادهای قبلی همچنان در دسترس‌اند.</p>
          )}
          {!missingPassport && p.retry_zar !== null && (
            <Button
              disabled={
                retrying || (Number(p.retry_zar ?? p.credits) > 0 && busy)
              }
              onClick={retry}
            >
              تلاش دوباره · {zar(Number(p.retry_zar ?? p.credits))}
            </Button>
          )}
          {!missingPassport && p.retry_zar === null && (
            <p>
              وضعیت هزینه مشخص نیست. برای جلوگیری از هزینهٔ تکراری، درخواست
              دوباره ارسال نشد.
            </p>
          )}
          {typeof p.edit_from === "string" && (
            <Button asChild>
              <Link
                to="/studio/generations/$id"
                search={plan.search}
                params={{ id: p.edit_from }}
              >
                بازگشت به نسخه قبلی
              </Link>
            </Button>
          )}
          {back}
        </div>
      ) : (
        <div className="grid min-w-0 items-start gap-5 @[790px]:grid-cols-[1.15fr_1fr]">
          {final ? (
            asset ? (
              <div className="grid min-w-0 gap-3">
                <div
                  style={{
                    aspectRatio: (asset.width || 1) / (asset.height || 1),
                  }}
                  className="relative mx-auto max-h-[62dvh] w-full overflow-hidden rounded-2xl bg-muted"
                >
                  <ImagePreview caption="عکس نهایی">
                    <GeneratedImage
                      brandId={brand_id}
                      assetId={asset.id}
                      alt="عکس نهایی"
                    />
                  </ImagePreview>
                  {previous && (
                    <>
                      <div
                        className="absolute inset-0 bg-muted"
                        hidden={!showPrevious}
                      >
                        <ImagePreview caption="قبل از ویرایش">
                          <GeneratedImage
                            brandId={brand_id}
                            assetId={previous.id}
                            alt="قبل از ویرایش"
                          />
                        </ImagePreview>
                      </div>
                      <Button
                        variant="outline"
                        className="absolute bottom-3 end-3"
                        aria-pressed={showPrevious}
                        onClick={() => setShowPrevious(!showPrevious)}
                      >
                        {showPrevious ? "نمایش بعد" : "نمایش قبل"}
                      </Button>
                    </>
                  )}
                </div>
                {versions.length > 1 && (
                  <nav
                    aria-label="نسخه‌های عکس"
                    className="flex gap-2 overflow-x-auto p-1"
                  >
                    {versions.map((v, i) => (
                      <Link
                        key={v.id}
                        search={plan.search}
                        to="/studio/generations/$id"
                        params={{ id: v.id }}
                        aria-current={id === v.id ? "true" : undefined}
                        className="apple-press grid w-20 shrink-0 justify-items-center gap-1 rounded-xl border p-1 text-xs aria-[current=true]:border-primary aria-[current=true]:bg-secondary"
                      >
                        <GeneratedImage
                          brandId={brand_id}
                          assetId={v.assets![0].id}
                          alt=""
                          className="size-16 rounded-lg object-contain"
                        />
                        {i === 0
                          ? "نسخه اول"
                          : `نسخه ${toPersianDigits(i + 1)}`}
                      </Link>
                    ))}
                  </nav>
                )}
              </div>
            ) : (
              <Skeleton className="aspect-square" />
            )
          ) : (
            <PreviewGrid
              checks={checks}
              url={url}
              selected={selected}
              choose={(i) => {
                if (plan.update.isPending) return
                if (plan.entry && !plan.entry.draft_id)
                  plan.update.mutate({
                    resume_generation_id: id,
                    selected_cell: i,
                  })
                choose(i)
                sessionStorage.setItem(key, String(i))
              }}
            />
          )}
          <div className="apple-card @container/tools grid min-w-0 gap-3 rounded-[22px] bg-card p-4 @[790px]:p-5">
            {final && fidelity?.expert_available === false ? (
              <p role="status" className="text-sm text-muted-foreground">
                بررسی تخصصی کامل نشد. جزئیات را با عکس اصلی مقایسه کن.
              </p>
            ) : expert && rejected ? (
              <div
                role="status"
                className="rounded-xl bg-[var(--bad-bg)] p-3 text-sm leading-6 text-[var(--bad)]"
              >
                <p className="font-medium">احتمال تغییر محصول</p>
                {expert.changed.length > 0 && (
                  <p>
                    اختلاف در{" "}
                    {expert.changed.map((k) => features[k]).join("، ")}
                  </p>
                )}
              </div>
            ) : null}
            {final && asset ? (
              <>
                <div className="flex items-center gap-3">
                  {url && (
                    <div className="size-14 shrink-0 overflow-hidden rounded-xl">
                      <ImagePreview square caption="پیشنهاد انتخاب‌شده">
                        <div
                          className="size-full"
                          style={cellStyle(url, Number(p.cell))}
                        />
                      </ImagePreview>
                    </div>
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-bold">
                      پیشنهاد انتخاب‌شده · {toPersianDigits(Number(p.cell) + 1)}
                    </p>
                    <p className="text-sm leading-6 text-muted-foreground">
                      پیش از انتشار، جزئیات طلا را با عکس اصلی مقایسه کن.
                    </p>
                  </div>
                </div>
                <div className="grid gap-2 @[19rem]/tools:grid-cols-[auto_minmax(0,1fr)] [&_button]:min-w-0 [&_button]:whitespace-normal">
                  <Button
                    variant="secondary"
                    disabled={create.isPending}
                    onClick={() => {
                      create.reset()
                      setEditing(true)
                      window.scrollTo(0, 0)
                    }}
                  >
                    <SlidersHorizontal />
                    ویرایش عکس
                  </Button>
                  <Compare
                    brandId={brand_id}
                    imageId={String(p.source_image_id)}
                    additionalImageIds={
                      Array.isArray(p.additional_image_ids)
                        ? p.additional_image_ids.map(String)
                        : []
                    }
                    assetId={asset.id}
                    ratio={(asset.width || 1) / (asset.height || 1)}
                  />
                </div>
                {signature}
                <Button
                  disabled={!!p.saved || review.isPending}
                  onClick={() => review.mutate("save")}
                >
                  <Bookmark />
                  {p.saved ? "در کتابخانه ذخیره شد" : "ذخیره در کتابخانه"}
                </Button>
                {plan.entry && plan.entry.generation_id === id && (
                  <Button
                    disabled={resume.isPending}
                    onClick={() =>
                      resume.mutate({ ...plan.entry!, asset_id: asset.id })
                    }
                  >
                    {t("Prepare content")}
                  </Button>
                )}
                <div className="grid gap-2 @[19rem]/tools:grid-cols-2 [&_button]:min-w-0 [&_button]:whitespace-normal">
                  <Button
                    variant="outline"
                    disabled={download.isPending}
                    onClick={() => download.mutate()}
                  >
                    <Download />
                    دانلود عکس
                  </Button>
                  <AddPlan
                    source={{ asset_id: asset.id }}
                    title={t("Final image")}
                  />
                </div>
                {Boolean(p.saved) && !asset.product_id && (
                  <Button variant="outline" onClick={() => setAttach(true)}>
                    اتصال به محصول
                  </Button>
                )}
                <AttachToProductDialog
                  open={attach}
                  onOpenChange={setAttach}
                  payload={{
                    originalImageIds: [String(p.source_image_id)],
                    generatedAssetIds: [asset.id],
                  }}
                />
                <div className="grid gap-2 border-t pt-3">{back}</div>
              </>
            ) : (
              <>
                <p
                  role="status"
                  className="text-sm leading-6 text-muted-foreground"
                >
                  {rejected
                    ? "احتمال تغییر محصول وجود دارد. برای ساخت عکس نهایی، پیشنهاد دیگری انتخاب کن."
                    : incompleteGrid
                      ? "بررسی اصالت این مجموعه کامل نشد. قبل از ساخت، جزئیات را با عکس مرجع مقایسه کن."
                      : expert?.decision === "review"
                        ? "مطابقت این پیشنهاد با محصول تأیید نشد. جزئیات را با مرجع مقایسه کن."
                        : check?.status === "inconclusive"
                          ? "شواهد کافی برای تطبیق نیست. جزئیات را با عکس مرجع مقایسه کن."
                          : check?.status === "similar"
                            ? "بعضی جزئیات مشابه‌اند. تعداد سنگ‌ها، اتصالات و رنگ را با مرجع مقایسه کن."
                            : locked
                              ? "زاویه و رنگ قطعه از عکس اصلی حفظ می‌شود. فقط صحنه را انتخاب کن."
                              : checks
                                ? "مثلث یعنی احتمال تغییر محصول و علامت سؤال یعنی شواهد ناکافی. برای حفظ خود قطعه از عکس با پس‌زمینه شفاف در سبک بدون مدل استفاده کن."
                                : "این مجموعه بررسی جداگانه ندارد. برای حفظ خود قطعه از عکس با پس‌زمینه شفاف در سبک بدون مدل استفاده کن."}
                </p>
                {selected !== null && url ? (
                  <div className="grid grid-cols-2 gap-2 text-center text-xs text-muted-foreground">
                    <div className="space-y-2">
                      <div className="aspect-square overflow-hidden rounded-xl bg-muted">
                        {typeof reference === "string" && (
                          <ImagePreview caption="عکس مرجع">
                            <ProductImage
                              key={reference}
                              brandId={brand_id}
                              imageId={reference}
                              alt="عکس مرجع"
                              className="size-full object-contain"
                            />
                          </ImagePreview>
                        )}
                      </div>
                      <p>عکس مرجع</p>
                    </div>
                    <div className="space-y-2">
                      <div className="aspect-square overflow-hidden rounded-xl">
                        <ImagePreview
                          square
                          caption={
                            "نمای بزرگ پیشنهاد " + toPersianDigits(selected + 1)
                          }
                        >
                          <div
                            className="size-full bg-muted"
                            aria-label="نمای بزرگ پیشنهاد"
                            role="img"
                            style={cellStyle(url, selected)}
                          />
                        </ImagePreview>
                      </div>
                      <p>پیشنهاد {toPersianDigits(selected + 1)}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    برای دیدن جزئیات، روی یکی از ۹ عکس بزن. انتخاب و مقایسه
                    رایگان است.
                  </p>
                )}
                {incompleteGrid && (
                  <div className="grid gap-2 text-center">
                    <Button
                      variant="outline"
                      disabled={review.isPending || create.isPending}
                      onClick={() => review.mutate("recheck")}
                    >
                      {review.isPending && review.variables === "recheck"
                        ? "در حال بررسی…"
                        : "بررسی دوبارهٔ ۹ پیشنهاد"}
                    </Button>
                    <p className="text-xs leading-5 text-muted-foreground">
                      فقط تحلیل هزینه دارد. عکس‌ها دوباره ساخته نمی‌شوند.
                    </p>
                  </div>
                )}
                {finalAction}
                <Button
                  variant="outline"
                  disabled={busy || !cost || selected === null || rejected}
                  onClick={() => create.mutate("similar")}
                >
                  مشابه این بساز · {zar(cost)}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !cost}
                  onClick={() => create.mutate("more")}
                >
                  پیشنهادهای بیشتر · {zar(cost)}
                </Button>
                <Button
                  variant="ghost"
                  disabled={!!p.reported || review.isPending}
                  onClick={() => review.mutate("report")}
                >
                  {p.reported ? "گزارش ثبت شد" : "گزارش برش نادرست عکس‌ها"}
                </Button>
              </>
            )}
            {blob.isError && (
              <Button variant="outline" onClick={() => void blob.refetch()}>
                بارگیری دوبارهٔ پیشنهادها
              </Button>
            )}
            {create.isPending && <p role="status">در حال ثبت درخواست…</p>}
            {(review.isError || create.isError || download.isError) && (
              <p role="alert">
                {review.isError && review.variables === "recheck"
                  ? "بررسی کامل نشد. پیشنهادهای قبلی همچنان در دسترس‌اند."
                  : "درخواست انجام نشد. اتصال و موجودی را بررسی کن و دوباره تلاش کن."}
              </p>
            )}
          </div>
        </div>
      )}
      {!final && batches.length > 1 && (
        <nav
          className="flex flex-wrap items-center gap-2 border-t pt-4"
          aria-label="دسته‌های پیشنهاد"
        >
          <span>پیشنهادها</span>
          {batches.map((g, i) => (
            <Button
              key={g.id}
              asChild
              variant={g.id === id ? "default" : "outline"}
            >
              <Link
                search={plan.search}
                to="/studio/generations/$id"
                params={{ id: g.id }}
              >
                {toPersianDigits(i + 1)}
              </Link>
            </Button>
          ))}
        </nav>
      )}
    </section>
  )
}
