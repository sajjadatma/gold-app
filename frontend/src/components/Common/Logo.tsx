import { Link } from "@tanstack/react-router"

import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

function AtelierMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-primary to-[#a3641f] shadow-[0_2px_8px_rgba(160,110,30,0.35)]",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-4.5"
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="6.5"
          stroke="white"
          strokeWidth="2.2"
          opacity="0.95"
        />
        <circle cx="12" cy="12" r="2" fill="white" opacity="0.9" />
      </svg>
    </span>
  )
}

function Wordmark({ className }: { className?: string }) {
  const { t } = useI18n()
  return (
    <span
      className={cn(
        "font-heading text-lg font-semibold tracking-tight text-foreground",
        className,
      )}
    >
      {t("Zarnegar")}
    </span>
  )
}

interface LogoProps {
  variant?: "full" | "icon" | "responsive"
  className?: string
  asLink?: boolean
}

export function Logo({
  variant = "full",
  className,
  asLink = true,
}: LogoProps) {
  const { t } = useI18n()
  const content =
    variant === "responsive" ? (
      <>
        <AtelierMark className={className} />
        <Wordmark
          className={cn("group-data-[collapsed=true]:hidden", className)}
        />
      </>
    ) : variant === "icon" ? (
      <AtelierMark className={className} />
    ) : (
      <span className="inline-flex items-center gap-2.5">
        <AtelierMark className={className} />
        <Wordmark className={className} />
      </span>
    )

  if (!asLink) {
    return content
  }

  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-[10px]"
      aria-label={t("Zarnegar")}
    >
      {content}
    </Link>
  )
}

export default Logo
