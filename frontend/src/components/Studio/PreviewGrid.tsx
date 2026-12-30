import { Check } from "lucide-react"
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

export function PreviewGrid({
  url,
  selected,
  choose,
}: {
  url?: string
  selected: number | null
  choose: (index: number) => void
}) {
  return (
    <div dir="ltr" className="grid grid-cols-3 gap-2 sm:gap-3" aria-busy={!url}>
      {Array.from({ length: 9 }, (_, i) =>
        url ? (
          <button
            key={i}
            type="button"
            aria-label={"پیشنهاد " + toPersianDigits(i + 1)}
            aria-pressed={i === selected}
            onClick={() => choose(i)}
            style={cellStyle(url, i)}
            className="relative aspect-square cursor-pointer rounded-xl bg-muted transition-shadow hover:ring-2 hover:ring-primary/60 focus-visible:outline-2 focus-visible:outline-offset-4 aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-2 aria-pressed:ring-offset-background"
          >
            {selected === i && (
              <Check
                aria-hidden
                className="absolute right-2 top-2 size-6 rounded-full bg-primary p-1 text-primary-foreground"
              />
            )}
          </button>
        ) : (
          <Skeleton key={i} className="aspect-square rounded-xl" />
        ),
      )}
    </div>
  )
}
