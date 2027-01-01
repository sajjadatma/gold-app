import { type ReactNode, useState } from "react"

import { Appearance } from "@/components/Common/Appearance"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { Logo } from "@/components/Common/Logo"
import { useI18n } from "@/i18n"

export function LoginLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [fallback, setFallback] = useState(false)
  return (
    <div className="flex min-h-svh flex-col bg-background lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-4 lg:p-5 xl:gap-8 xl:p-7">
      <aside
        className="relative isolate flex h-[clamp(7rem,20svh,14rem)] items-end overflow-hidden rounded-b-[26px] bg-secondary lg:h-full lg:rounded-[26px]"
        data-login-photo
      >
        <img
          src={
            fallback
              ? "/assets/images/zarnegar-hero.jpg"
              : "/assets/images/login-jewelry-dark.jpg"
          }
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover object-center"
          onError={() => setFallback(true)}
        />
        <div className="hidden w-full bg-linear-to-t from-black/90 via-black/40 to-transparent px-10 pt-32 pb-12 text-white lg:block xl:px-14">
          <p className="max-w-[26ch] text-balance text-3xl leading-snug font-bold xl:text-4xl">
            {t(
              "Create jewelry images and prepare posts and stories for your brand.",
            )}
          </p>
        </div>
      </aside>
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 sm:px-8 lg:px-5">
        <header className="flex flex-wrap items-center justify-between gap-2 py-5">
          <Logo variant="full" asLink={false} />
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <Appearance />
          </div>
        </header>
        <main className="flex min-w-0 flex-1 items-center justify-center pt-4 pb-12 lg:pb-20">
          <div className="panel-in w-full max-w-lg sm:rounded-[26px] sm:border sm:bg-card sm:p-8 sm:shadow-sm xl:p-10 [&_h1]:text-balance [&_h1]:text-[1.75rem] [&_h1]:font-extrabold sm:[&_h1]:text-[2rem]">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
