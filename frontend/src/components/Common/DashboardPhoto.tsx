import { useState } from "react"

const imageUrl =
  "https://images.unsplash.com/photo-1722410180644-5955f83ec8b1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MzEzfDB8MXxzZWFyY2h8Mnx8Z29sZCUyMGpld2VscnklMjBuZWNrbGFjZSUyMGVkaXRvcmlhbHxlbnwwfDB8fHwxNzk4NDk0NDI0fDA&ixlib=rb-4.1.0&q=80&w=1080"
export function DashboardPhoto({
  onUnavailable,
}: {
  onUnavailable?: () => void
}) {
  const [fallback, setFallback] = useState(false)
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
        onError={() => {
          setFallback(true)
          onUnavailable?.()
        }}
      />
    </div>
  )
}
