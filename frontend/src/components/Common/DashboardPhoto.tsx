import { useState } from "react"
import { useI18n } from "@/i18n"

const imageUrl =
  "https://images.unsplash.com/photo-1722410180644-5955f83ec8b1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MzEzfDB8MXxzZWFyY2h8Mnx8Z29sZCUyMGpld2VscnklMjBuZWNrbGFjZSUyMGVkaXRvcmlhbHxlbnwwfDB8fHwxNzk4NDk0NDI0fDA&ixlib=rb-4.1.0&q=80&w=1080"
const attribution = "?utm_source=zarnegar&utm_medium=referral"
export function DashboardPhoto() {
  const [fallback, setFallback] = useState(false)
  const { t } = useI18n()
  return (
    <div
      className="relative order-first min-h-[190px] overflow-hidden sm:order-last sm:min-h-[310px]"
      data-dashboard-photo
    >
      <img
        src={fallback ? "/assets/images/zarnegar-hero.jpg" : imageUrl}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        loading="eager"
        onError={() => setFallback(true)}
      />
      {!fallback && (
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-x-1 bg-background/95 px-3 py-1 text-xs text-foreground">
          <span>{t("Photo by")}</span>
          <a
            className="inline-flex min-h-11 items-center underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            href={`https://unsplash.com/@prahantstudio${attribution}`}
            target="_blank"
            rel="noreferrer"
          >
            PRAHANT STUDIO
          </a>
          <span>{t("on")}</span>
          <a
            className="inline-flex min-h-11 items-center underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            href={`https://unsplash.com/${attribution}`}
            target="_blank"
            rel="noreferrer"
          >
            Unsplash
          </a>
        </div>
      )}
    </div>
  )
}
