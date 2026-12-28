import { type ReactNode, useState } from "react"

import { Appearance } from "@/components/Common/Appearance"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { Logo } from "@/components/Common/Logo"
import { Footer } from "./Footer"

export function LoginLayout({ children }: { children: ReactNode }) {
  const [fallback, setFallback] = useState(false)
  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-2">
      <aside
        className="relative h-36 overflow-hidden bg-secondary sm:h-48 lg:h-auto lg:min-h-svh"
        data-login-photo
      >
        <img
          src={
            fallback
              ? "/assets/images/zarnegar-hero.jpg"
              : "/assets/images/login-jewelry-dark.jpg"
          }
          alt=""
          className="absolute inset-0 size-full object-cover object-center"
          onError={() => setFallback(true)}
        />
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
