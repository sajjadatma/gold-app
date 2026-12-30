import { Check, Heart, Star } from "lucide-react"
import { useState } from "react"
import type { StudioChange, StudioPreferences } from "@/client"
import { allScenes, type Scene, sceneName } from "./scenes"

const sections = ["پیشنهادی", "علاقه‌مندی‌ها", "اخیر", "همه"] as const
export function ScenePicker({
  scene,
  select,
  preferences,
  recommended,
  recent,
  category,
  change,
  busy,
  error,
}: {
  scene: Scene
  select: (scene: Scene) => void
  preferences?: StudioPreferences
  recommended: Scene[]
  recent: Scene[]
  category?: string
  change: (change: StudioChange) => void
  busy: boolean
  error: boolean
}) {
  const [tab, setTab] = useState(0)
  const favorites = preferences?.favorites ?? []
  const selectedDefault = preferences?.default_scene === scene
  const items = [recommended, favorites, recent, allScenes][tab]
  return (
    <section dir="rtl" className="min-w-0 space-y-3" aria-label="انتخاب سبک">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="font-heading text-base font-semibold">
          چه عکسی دوست داری؟
        </h2>
        <span aria-live="polite" className="text-xs text-muted-foreground">
          {sceneName(scene, category)}
        </span>
      </div>
      <div className="flex flex-wrap rounded-xl bg-muted p-1">
        {sections.map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={i === tab}
            onClick={() => setTab(i)}
            className="min-h-10 grow cursor-pointer rounded-lg px-1 text-xs text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
          >
            {label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          بارگذاری یا ذخیرهٔ تنظیمات سبک ممکن نشد. دوباره تلاش کنید.
        </p>
      )}
      {!items.length && (
        <div className="rounded-xl border border-dashed p-4 text-center text-sm">
          <p>
            {tab === 1
              ? "برای ذخیرهٔ سبک، قلب روی عکس را بزنید."
              : "بعد از تولید عکس، سبک‌های اخیر اینجا نمایش داده می‌شوند."}
          </p>
          <button
            type="button"
            className="min-h-11 text-primary underline"
            onClick={() => setTab(3)}
          >
            مشاهدهٔ همه سبک‌ها
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-3">
        {items.map((id) => {
          const index = allScenes.indexOf(id)
          const name = sceneName(id, category)
          const favorite = favorites.includes(id)
          return (
            <div className="relative min-w-0" key={id}>
              <button
                type="button"
                aria-label={name}
                aria-pressed={id === scene}
                onClick={() => select(id)}
                className="group block w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-background transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:ring-1 aria-pressed:ring-primary"
              >
                <span
                  aria-hidden
                  className="relative block aspect-square bg-muted"
                  style={{
                    backgroundImage:
                      "url(/studio/" +
                      (index < 4
                        ? "surfaces"
                        : index < 8
                          ? "details"
                          : "campaign") +
                      ".webp)",
                    backgroundSize: index === 8 ? "cover" : "202% 202%",
                    backgroundPosition:
                      index === 8
                        ? "center"
                        : (index % 2 ? "right" : "left") +
                          " " +
                          (index % 4 >= 2 ? "bottom" : "top"),
                  }}
                >
                  {id === scene && (
                    <Check className="absolute bottom-1 right-1 size-5 rounded-full bg-primary p-0.5 text-primary-foreground" />
                  )}
                </span>
                <span className="block py-2 text-xs font-medium">{name}</span>
              </button>
              <button
                type="button"
                aria-label={"علاقه‌مندی " + name}
                aria-pressed={favorite}
                disabled={busy || !preferences}
                onClick={() =>
                  change({
                    scene: id,
                    action: favorite ? "unfavorite" : "favorite",
                  })
                }
                className="absolute top-0 left-0 grid size-11 cursor-pointer place-items-center disabled:opacity-60"
              >
                <Heart
                  className="size-7 rounded-full bg-black/60 p-1.5 text-white"
                  fill={favorite ? "currentColor" : "none"}
                />
              </button>
            </div>
          )
        })}
      </div>
      {preferences?.owner && (
        <button
          type="button"
          disabled={busy}
          aria-pressed={selectedDefault}
          onClick={() =>
            change({ scene, action: selectedDefault ? "clear" : "default" })
          }
          className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-xs text-muted-foreground hover:bg-muted aria-pressed:text-primary"
        >
          <Star size={16} fill={selectedDefault ? "currentColor" : "none"} />
          {selectedDefault
            ? "پیش‌فرض برند · لغو"
            : "انتخاب «" + sceneName(scene, category) + "» برای پیش‌فرض برند"}
        </button>
      )}
    </section>
  )
}
