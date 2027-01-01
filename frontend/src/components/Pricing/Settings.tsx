import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { BrandsService, type PricingPreferences } from "@/client"
import { Button } from "@/components/ui/button"
import { Charges, Field, Purity } from "./Fields"
import { purityOK, termsOK } from "./values"

export function usePricing(id: string) {
  return useQuery({
    queryKey: ["pricing-settings", id],
    queryFn: async () =>
      (await BrandsService.readPricing({ path: { brand_id: id } })).data,
  })
}

export function PricingSettings({ id }: { id: string }) {
  const prefs = usePricing(id)
  const client = useQueryClient()
  const save = useMutation({
    mutationFn: async (body: PricingPreferences) =>
      (await BrandsService.updatePricing({ body, path: { brand_id: id } }))
        .data,
    onSuccess: (data) => {
      client.setQueryData(["pricing-settings", id], data)
      toast.success("تنظیمات قیمت‌گذاری ذخیره شد.")
    },
    onError: () => toast.error("ذخیره انجام نشد. مقادیر را بررسی کنید."),
  })
  return (
    <details className="apple-card mx-auto mt-5 w-full max-w-3xl rounded-[22px] bg-card p-4">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between font-bold">
        تنظیمات قیمت‌گذاری{" "}
        <span className="text-sm text-muted-foreground">استعلام سریع</span>
      </summary>
      {prefs.data ? (
        <PreferencesForm
          initial={prefs.data}
          saving={save.isPending}
          submit={save.mutate}
        />
      ) : prefs.isError ? (
        <Button onClick={() => prefs.refetch()}>دریافت دوباره تنظیمات</Button>
      ) : (
        "در حال دریافت…"
      )}
    </details>
  )
}

export function PreferencesForm({
  initial,
  submit,
  saving,
}: {
  initial: PricingPreferences
  submit: (data: PricingPreferences) => void
  saving: boolean
}) {
  const [p, set] = useState(initial)
  const [minutes, setMinutes] = useState(String(p.minutes))
  const [rows, setRows] = useState(() =>
    Object.entries(p.purchases).map(([a, b]) => [a, String(b)]),
  )
  const change = (patch: Partial<PricingPreferences>) => set({ ...p, ...patch })
  const validRows =
    rows.every(([a, b]) => purityOK(a) && purityOK(b)) &&
    new Set(rows.map(([a]) => a)).size === rows.length
  const duration =
    /^\d+$/.test(minutes) && Number(minutes) > 0 && Number(minutes) <= 10080
  return (
    <div className="grid gap-3 border-t pt-4">
      <div className="grid grid-cols-2 gap-3">
        <Purity
          label="عیار پیش‌فرض"
          value={p.purity}
          onChange={(purity) => change({ purity })}
        />
        <Field label="اعتبار (دقیقه)" value={minutes} onChange={setMinutes} />
      </div>
      {!duration && (
        <p role="alert">اعتبار را بین ۱ و ۱۰٬۰۸۰ دقیقه وارد کنید.</p>
      )}
      <h3 className="font-bold">فروش</h3>
      <div className="grid grid-cols-2 gap-3">
        <Charges item={p} change={change} buy={false} />
      </div>
      <h3 className="font-bold">خرید</h3>
      <div className="grid grid-cols-2 gap-3">
        <Charges item={p} change={change} buy />
      </div>
      <p className="text-sm text-muted-foreground">
        اگر مبنای خرید تعیین نشود، عیار واقعی ملاک است.
      </p>
      {rows.map(([a, b], i) => (
        <div
          key={i}
          className="grid grid-cols-[1fr_1fr_auto] items-start gap-2"
        >
          <Field
            label="عیار واقعی"
            value={a}
            check={purityOK}
            onChange={(v) =>
              setRows(rows.map((r, j) => (i === j ? [v, b] : r)))
            }
          />
          <Field
            label="مبنای خرید"
            value={b}
            check={purityOK}
            onChange={(v) =>
              setRows(rows.map((r, j) => (i === j ? [a, v] : r)))
            }
          />
          <Button
            className="mt-6"
            variant="ghost"
            onClick={() => setRows(rows.filter((_, j) => j !== i))}
          >
            حذف
          </Button>
        </div>
      ))}
      {!validRows && <p role="alert">عیارها را کامل و بدون تکرار وارد کنید.</p>}
      <Button variant="outline" onClick={() => setRows([...rows, ["", ""]])}>
        افزودن مبنای خرید
      </Button>
      <Button
        disabled={
          saving ||
          !validRows ||
          !duration ||
          !termsOK(p) ||
          !purityOK(p.purity)
        }
        onClick={() =>
          submit({
            ...p,
            purchases: Object.fromEntries(rows),
            minutes: Number(minutes),
          })
        }
      >
        ذخیره تنظیمات قیمت‌گذاری
      </Button>
    </div>
  )
}
