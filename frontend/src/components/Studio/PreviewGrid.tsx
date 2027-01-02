import { Check, CircleHelp, TriangleAlert } from "lucide-react"
import { ImagePreview } from "@/components/Library/ImagePreview"
import { Skeleton } from "@/components/ui/skeleton"
import { toPersianDigits } from "@/lib/persianNumber"

export function cellStyle(url: string, i: number) {
  return {
    backgroundImage: "url(" + url + ")",
    backgroundPosition: (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%",
    backgroundSize: "300% 300%",
    backgroundRepeat: "no-repeat",
  }
}

export type CellCheck = {
  status: "unavailable" | "suspect" | "inconclusive" | "preserved" | "similar"
  view: number
}

export function PreviewGrid({
  checks,
  url,
  selected,
  choose,
}: {
  checks?: CellCheck[]
  url?: string
  selected: number | null
  choose: (index: number) => void
}) {
  return (
    <div dir="ltr" className="grid grid-cols-3 gap-1" aria-busy={!url}>
      {Array.from({ length: 9 }, (_, i) =>
        url ? (
          <div key={i} className="relative aspect-square">
            <button
              type="button"
              aria-label={"پیشنهاد " + toPersianDigits(i + 1)}
              disabled={checks?.[i]?.status === "unavailable"}
              aria-description={
                checks?.[i]?.status === "unavailable"
                  ? "محصول مرجع در این تصویر پیدا نشد"
                  : checks?.[i]?.status === "suspect"
                    ? "احتمال تغییر محصول"
                    : checks?.[i]?.status === "inconclusive"
                      ? "شواهد ناکافی"
                      : undefined
              }
              aria-pressed={i === selected}
              onClick={() => choose(i)}
              style={cellStyle(url, i)}
              className="apple-press disabled:cursor-not-allowed disabled:hover:ring-0 block size-full relative aspect-square cursor-pointer rounded-[12px] bg-muted transition-shadow hover:ring-2 hover:ring-primary/60 focus-visible:outline-2 focus-visible:outline-offset-4 aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-inset"
            >
              {checks?.[i]?.status === "unavailable" ? (
                <span
                  className="absolute bottom-1 inset-x-1 truncate rounded-md bg-red-950/95 px-1 py-1 text-xs text-red-100"
                  dir="rtl"
                >
                  بدون محصول
                </span>
              ) : checks?.[i]?.status === "suspect" ? (
                <span
                  className="absolute bottom-1 left-1 rounded-full bg-red-950 p-1 text-red-100"
                  title="احتمال تغییر محصول"
                >
                  <TriangleAlert aria-hidden className="size-4" />
                </span>
              ) : checks?.[i]?.status === "inconclusive" ? (
                <span
                  className="absolute bottom-1 left-1 rounded-full bg-black/75 p-1 text-amber-200"
                  title="شواهد ناکافی"
                >
                  <CircleHelp aria-hidden className="size-4" />
                </span>
              ) : null}
              {selected === i && (
                <Check
                  aria-hidden
                  className="selection-check absolute right-1 top-1 size-5 rounded-full bg-primary p-1 text-primary-foreground"
                />
              )}
            </button>
            <ImagePreview
              iconOnly
              square
              caption={"پیشنهاد " + toPersianDigits(i + 1)}
            >
              <div
                role="img"
                aria-label={"پیشنهاد " + toPersianDigits(i + 1)}
                className="size-full"
                style={cellStyle(url, i)}
              />
            </ImagePreview>
          </div>
        ) : (
          <Skeleton key={i} className="aspect-square rounded-[12px]" />
        ),
      )}
    </div>
  )
}
