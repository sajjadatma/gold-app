import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { ArrowRight, Download } from "lucide-react"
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
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useStudioPrices } from "@/hooks/useStudioPrices"
import { useI18n } from "@/i18n"
import { toPersianDigits } from "@/lib/persianNumber"
import { downloadPrivateFile, fetchPrivateFile } from "@/lib/privateFiles"
import { AttachToProductDialog } from "./AttachToProductDialog"
import { cellStyle, PreviewGrid } from "./PreviewGrid"
import { styles, zar } from "./SmartPicker"

export function SmartResult({
  data,
  retry,
  retrying,
}: {
  data: GenerationDetail
  retry: () => void
  retrying: boolean
}) {
  const { id, brand_id, parameters_json: p, status } = data
  const plan = usePlan()
  const resume = useResume(brand_id)
  const { t } = useI18n()
  const path = { brand_id, request_id: id }
  const final = p.kind === "final"
  const asset = data.assets[0]
  const key = "smart-cell:" + id
  const [selected, choose] = useState<number | null>(() => {
    if (plan.entry?.generation_id === id) return plan.entry.selected_cell
    const saved = sessionStorage.getItem(key)
    return saved && /^[0-8]$/.test(saved) ? Number(saved) : null
  })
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
    mutationFn: async (action: "save" | "report") =>
      (await GenerationsService.reviewSmart({ path, query: { action } })).data,
    onSuccess: (result) => {
      cache.setQueryData(["generation", brand_id, id], result)
      void cache.invalidateQueries({ queryKey: ["library"] })
    },
  })
  const download = useMutation({
    mutationFn: () =>
      downloadPrivateFile(file(asset.id), "zarnegar-" + id + ".png"),
  })
  const create = useMutation({
    mutationFn: async (action: SmartInput["action"]) => {
      const cell = action === "more" ? null : final ? Number(p.cell) : selected
      const batch_id = final ? String(p.batch_id) : id
      const token = ["smart", brand_id, plan.id, batch_id, action, cell].join(
        ":",
      )
      const client_request_id =
        sessionStorage.getItem(token) ?? crypto.randomUUID()
      sessionStorage.setItem(token, client_request_id)
      const result = await GenerationsService.createGeneration({
        path: { brand_id },
        body: {
          ...plan.link,
          client_request_id,
          quoted_units:
            action === "final" ? prices?.smart_final : prices?.smart_preview,
          smart: {
            action,
            batch_id,
            cell,
            new_version: final && action === "final",
          },
        },
      })
      await cache.invalidateQueries({ queryKey: ["planner", brand_id] })
      await navigate({
        search: plan.search,
        to: "/studio/generations/$id",
        params: { id: result.data.id },
      })
      sessionStorage.removeItem(token)
    },
  })
  const busy =
    plan.update.isPending ||
    create.isPending ||
    retrying ||
    (prices?.kie_ready ?? 1) <= 0
  const amount = prices?.smart_final
  const cost = prices?.smart_preview

  const back =
    typeof p.batch_id === "string" ? (
      <Button variant="outline" asChild>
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
  const again = existing ? (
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
      className={final ? undefined : "max-md:order-first"}
      disabled={busy || !amount || (!final && selected === null)}
      onClick={() => create.mutate("final")}
    >
      {final ? "ساخت نسخه دیگر" : "ساخت عکس نهایی"} · {zar(amount)}
    </Button>
  )

  return (
    <section dir="rtl" className="mx-auto grid w-full max-w-5xl min-w-0 gap-5">
      <header className="flex items-center justify-between gap-3 border-b pb-3">
        <Button variant="ghost" asChild>
          <Link to="/studio">
            <ArrowRight />
            استودیو
          </Link>
        </Button>
        <span className="text-sm text-muted-foreground">
          {styles[p.smart_style as keyof typeof styles]?.[0]} ·{" "}
          {final ? "عکس نهایی" : "۹ پیشنهاد"}
        </span>
      </header>
      <h1 className="font-heading text-xl font-bold sm:text-2xl">
        {final ? "عکس نهایی" : "کدوم عکس رو بیشتر دوست داری؟"}
      </h1>
      {status === "failed" ? (
        <div role="alert" className="grid justify-items-start gap-4">
          <p>ساخت عکس انجام نشد. پیشنهادهای قبلی همچنان در دسترس‌اند.</p>
          {p.retry_zar !== null && (
            <Button disabled={busy} onClick={retry}>
              تلاش دوباره · {zar(Number(p.retry_zar ?? p.credits))}
            </Button>
          )}
          {p.retry_zar === null && (
            <p>
              وضعیت هزینه مشخص نیست. برای جلوگیری از هزینهٔ تکراری، درخواست
              دوباره ارسال نشد.
            </p>
          )}
          {back}
        </div>
      ) : (
        <div className="grid min-w-0 items-start gap-6 md:grid-cols-[1.15fr_1fr]">
          {final ? (
            asset ? (
              <GeneratedImage
                brandId={brand_id}
                assetId={asset.id}
                alt="عکس نهایی"
                className="aspect-square w-full rounded-2xl object-contain"
              />
            ) : (
              <Skeleton className="aspect-square" />
            )
          ) : (
            <PreviewGrid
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
          <div className="grid min-w-0 gap-4">
            {final && asset ? (
              <>
                {url && (
                  <div className="flex items-center gap-3">
                    <div
                      className="size-24 rounded-xl"
                      style={cellStyle(url, Number(p.cell))}
                    />
                    پیشنهاد انتخاب‌شده · {toPersianDigits(Number(p.cell) + 1)}
                  </div>
                )}
                <p className="text-sm leading-7 text-muted-foreground">
                  قبل از ذخیره، رنگ فلز، فرم، تعداد و جای سنگ‌ها و جزئیات را با
                  اصل مقایسه کن. بازسازی ممکن است دقیق نباشد.
                </p>
                <Compare
                  brandId={brand_id}
                  productId={data.product_id}
                  imageId={String(p.source_image_id)}
                  assetId={asset.id}
                  ratio={(asset.width || 1) / (asset.height || 1)}
                />
                <Button
                  disabled={!!p.saved || review.isPending}
                  onClick={() => review.mutate("save")}
                >
                  {p.saved ? "در کتابخانه ذخیره شد" : "ذخیره در کتابخانه"}
                </Button>
                <Button
                  variant="outline"
                  disabled={download.isPending}
                  onClick={() => download.mutate()}
                >
                  <Download />
                  دانلود عکس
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
                <AddPlan
                  source={{ asset_id: asset.id }}
                  title={t("Final image")}
                />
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
                {back}
                {again}
              </>
            ) : (
              <>
                {selected !== null && url ? (
                  <div
                    className="mx-auto aspect-square w-full max-w-64 md:max-w-sm rounded-2xl bg-muted"
                    aria-label="نمای بزرگ پیشنهاد"
                    role="img"
                    style={cellStyle(url, selected)}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    برای دیدن نمای بزرگ‌تر یک عکس را انتخاب کن.
                  </p>
                )}
                {again}
                <Button
                  variant="outline"
                  disabled={busy || !cost || selected === null}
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
                درخواست انجام نشد. اتصال و موجودی را بررسی کن و دوباره تلاش کن.
              </p>
            )}
          </div>
        </div>
      )}
      {batches.length > 1 && (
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
