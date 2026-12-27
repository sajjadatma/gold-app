import { useQueryClient } from "@tanstack/react-query"
import { Languages } from "lucide-react"

import { type UserPublic, UsersService } from "@/client"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { currentUserQuery } from "@/hooks/useAuth"
import { useI18n } from "@/i18n"

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useI18n()
  const queryClient = useQueryClient()
  const label = language === "fa" ? "فارسی" : "English"

  const switchTo = (next: "fa" | "en") => {
    setLanguage(next)
    // Persist for signed-in users so the choice follows the account.
    if (queryClient.getQueryData<UserPublic>(currentUserQuery.queryKey)) {
      UsersService.updateUserMe({ body: { language: next } }).catch(() => {
        // Best-effort; the settings panel surfaces real errors.
      })
    }
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant={compact ? "outline" : "ghost"}
          size={compact ? "icon" : "sm"}
          aria-label={t("Language")}
          className="text-muted-foreground"
        >
          <Languages className="h-4 w-4" />
          {!compact ? <span className="ms-2">{label}</span> : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => switchTo("en")}>
          English
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => switchTo("fa")}>
          فارسی
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
