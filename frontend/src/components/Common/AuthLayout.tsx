import { Appearance } from "@/components/Common/Appearance"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { Logo } from "@/components/Common/Logo"
import { useI18n } from "@/i18n"
import { Footer } from "./Footer"

interface AuthLayoutProps {
  children: React.ReactNode
}

/**
 * Atelier auth layout: split panel — a warm gold-washed brand panel with
 * the ring mark, and an ivory content panel with the form card.
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useI18n()
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-secondary p-10 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-32 -top-32 size-[420px] rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 -start-24 size-[380px] rounded-full bg-primary/10 blur-3xl"
        />
        <Logo variant="full" asLink={false} className="relative" />
        <div className="relative">
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="h-40 w-40 opacity-90"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="34"
              stroke="var(--primary)"
              strokeWidth="5"
            />
            <circle
              cx="60"
              cy="60"
              r="10"
              fill="var(--primary)"
              opacity="0.85"
            />
            <path
              d="M60 12v12M60 96v12M12 60h12M96 60h12"
              stroke="var(--primary)"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.6"
            />
          </svg>
          <p className="mt-6 max-w-sm text-lg leading-relaxed text-muted-foreground">
            {t(
              "Create jewelry images and prepare posts and stories for your brand.",
            )}
          </p>
        </div>
        <p className="relative text-xs text-muted-foreground">
          {t("Zarnegar")}
        </p>
      </div>
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-end gap-2">
          <LanguageSwitcher />
          <Appearance />
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="anim w-full max-w-sm rounded-[22px] border border-border bg-card p-8 shadow-[0_10px_40px_rgba(160,120,60,0.10)]">
            {children}
          </div>
        </div>
        <Footer />
      </div>
    </div>
  )
}

export default AuthLayout
