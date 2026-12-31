import { Link } from "@tanstack/react-router"

import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

function AtelierMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-[14px] bg-primary text-primary-foreground shadow-sm",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-6"
        aria-hidden="true"
      >
        <path
          d="M2 9 7 3h10l5 6-10 12L2 9Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.7"
        />
        <path
          d="M2 9h20M10 3 8 9l4 12 4-12-2-6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M8 9h8l-4 12Z" fill="currentColor" opacity=".4" />
      </svg>
    </span>
  )
}

function Wordmark({ className }: { className?: string }) {
  const { t } = useI18n()
  return (
    <span
      className={cn(
        "font-heading text-[20px] font-extrabold tracking-[-0.03em] text-foreground",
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
