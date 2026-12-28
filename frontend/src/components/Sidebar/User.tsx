import { Link as RouterLink } from "@tanstack/react-router"
import { ChevronsUpDown, Loader2, LogOut, Settings } from "lucide-react"
import { useState } from "react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import useAuth from "@/hooks/useAuth"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import { getInitials } from "@/utils"

interface UserInfoProps {
  fullName?: string
  email?: string
}

function UserInfo({ fullName, email }: UserInfoProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar className="size-8">
        <AvatarFallback className="bg-[var(--primary-container)] font-bold text-primary">
          {getInitials(fullName || "User")}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col items-start">
        <p className="w-full truncate text-sm font-medium">{fullName}</p>
        <p className="w-full truncate text-xs text-muted-foreground">{email}</p>
      </div>
    </div>
  )
}

/**
 * Account menu. Keeps the `user-menu` testid the e2e suite relies on.
 * Render exactly once per view: sidebar footer (desktop) or top bar (mobile).
 * `compact` renders the avatar-only trigger for the collapsed rail.
 */
export function User({
  user,
  compact = false,
}: {
  user: any
  compact?: boolean
}) {
  const { logout } = useAuth()
  const { t } = useI18n()
  const [loggingOut, setLoggingOut] = useState(false)

  if (!user) return null

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-testid="user-menu"
          aria-label={
            compact ? user.full_name || user.email || t("Settings") : undefined
          }
          className={cn(
            "flex min-w-0 max-w-full items-center gap-1.5 rounded-full outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50",
            compact ? "p-1" : "w-full p-1",
          )}
        >
          {compact ? (
            <Avatar className="size-9">
              <AvatarFallback className="bg-[var(--primary-container)] font-bold text-primary">
                {getInitials(user.full_name || user.email || "U")}
              </AvatarFallback>
            </Avatar>
          ) : (
            <>
              <UserInfo fullName={user.full_name} email={user.email} />
              <ChevronsUpDown className="size-4 text-muted-foreground" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuLabel className="flex items-center gap-2">
          <UserInfo fullName={user.full_name} email={user.email} />
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <RouterLink to="/settings" className="flex w-full items-center gap-2">
            <Settings className="size-4 text-muted-foreground" />
            {t("Settings")}
          </RouterLink>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={loggingOut}
          aria-busy={loggingOut}
          onClick={(e) => {
            e.preventDefault()
            if (loggingOut) return
            setLoggingOut(true)
            void logout()
          }}
          className="text-destructive data-[highlighted]:text-destructive"
        >
          {loggingOut ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="size-4" />
          )}
          {t("Log out")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default User
