import { type ReactNode, useState } from "react"

import { Appearance } from "@/components/Common/Appearance"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { Logo } from "@/components/Common/Logo"
import { useI18n } from "@/i18n"
import { Footer } from "./Footer"

const photoUrl =
  "https://images.unsplash.com/photo-1611271511360-f9385e4a45bf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MzEzfDB8MXxzZWFyY2h8MTB8fGdvbGQlMjBqZXdlbHJ5JTIwZGFyayUyMGVsZWdhbnQlMjBlZGl0b3JpYWx8ZW58MHwxfHx8MTc5ODQ5NTM1MXww&ixlib=rb-4.1.0&q=80&w=1080"
const referral = "?utm_source=zarnegar&utm_medium=referral"

export function LoginLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [fallback, setFallback] = useState(false)
  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-2">
      <aside
        className="relative h-36 overflow-hidden bg-secondary sm:h-48 lg:h-auto lg:min-h-svh"
        data-login-photo
      >
        <img
          src={fallback ? "/assets/images/zarnegar-hero.jpg" : photoUrl}
          alt=""
          className="absolute inset-0 size-full object-cover object-center"
          onError={() => setFallback(true)}
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-x-1 bg-background/95 px-4 text-xs text-foreground sm:px-6">
          {!fallback && (
            <>
              <span>{t("Photo by")}</span>
              <a
                className="inline-flex min-h-11 items-center underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                href={`https://unsplash.com/@anastasia3385437${referral}`}
                target="_blank"
                rel="noreferrer"
              >
                Anastasia Anastasia
              </a>
              <span>{t("on")}</span>
              <a
                className="inline-flex min-h-11 items-center underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                href={`https://unsplash.com/${referral}`}
                target="_blank"
                rel="noreferrer"
              >
                Unsplash
              </a>
            </>
          )}
        </div>
      </aside>
      <div className="flex min-h-0 flex-col px-4 sm:px-8 lg:min-h-svh lg:px-12">
        <header className="flex items-center justify-between gap-3 py-4">
          <Logo variant="full" asLink={false} />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Appearance />
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center py-6 sm:py-10">
          <div className="w-full max-w-md rounded-[22px] border border-border bg-card p-6 shadow-[var(--card-shadow)] sm:p-8">
            {children}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}
