import { Menu, PanelLeft } from "lucide-react"

import { Appearance } from "@/components/Common/Appearance"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { User } from "@/components/Sidebar/User"
import { Button } from "@/components/ui/button"
import useAuth from "@/hooks/useAuth"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

export function TopBar({
  onToggleCollapse,
  onOpenMobile,
  collapsed,
}: {
  onToggleCollapse: () => void
  onOpenMobile: () => void
  collapsed: boolean
}) {
  const { user: currentUser } = useAuth()
  const { dir } = useI18n()

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-background/95 px-4 backdrop-blur-sm">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onOpenMobile}
        aria-label={dir === "rtl" ? "فتح القائمة" : "Open menu"}
      >
        <Menu className="size-5 text-muted-foreground" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={cn("hidden md:inline-flex", collapsed && "rotate-180")}
        onClick={onToggleCollapse}
        aria-label={dir === "rtl" ? "طي القائمة" : "Toggle sidebar"}
      >
        <PanelLeft className="lucide-panel-left size-5 text-muted-foreground" />
      </Button>
      <div className="flex-1" />
      <LanguageSwitcher />
      <Appearance />
      <User user={currentUser} />
    </header>
  )
}

export default TopBar
