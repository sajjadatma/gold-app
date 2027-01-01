import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { Loader2, Plus, Trash2, Users } from "lucide-react"
import { useState } from "react"
import { BrandsService, type MemberPublic, type MemberRole } from "@/client"
import { NoBrand } from "@/components/Common/NoBrand"
import { QueryError } from "@/components/Common/QueryError"
import { EmptyState } from "@/components/Shell/EmptyState"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { exitDelayMs } from "@/lib/motion"
import { getInitials, handleError } from "@/utils"

export const Route = createFileRoute("/_layout/team")({
  component: TeamPage,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Team - Jewelry Brand Studio",
          "تیم - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms))

function AddMemberDialog({
  brandId,
  onAdded,
}: {
  brandId: string
  onAdded: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<MemberRole>("content_manager")
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { t } = useI18n()

  const mutation = useMutation({
    mutationFn: async () =>
      (
        await BrandsService.addMember({
          path: { brand_id: brandId },
          body: { email, role },
        })
      ).data,
    onSuccess: async () => {
      await onAdded()
      showSuccessToast(t("Member added"))
      setEmail("")
      setOpen(false)
    },
    onError: handleError.bind(showErrorToast),
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1 h-4 w-4" /> {t("Add member")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Add team member")}</DialogTitle>
          <DialogDescription>
            {t("The person must already have an account in this application.")}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (email.trim()) mutation.mutate()
          }}
        >
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label htmlFor="member-email">{t("Email")}</Label>
              <Input
                id="member-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@brand.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="member-role">{t("Role")}</Label>
              <Select
                value={role}
                onValueChange={(value) => setRole(value as MemberRole)}
              >
                <SelectTrigger id="member-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="content_manager">
                    {t("Content Manager")}
                  </SelectItem>
                  <SelectItem value="owner">{t("Owner")}</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {role === "owner"
                  ? t("Owners can manage brand settings and members.")
                  : t(
                      "Content managers can add products, generate images and prepare content.",
                    )}
              </p>
            </div>
          </div>
          <DialogFooter>
            <LoadingButton type="submit" loading={mutation.isPending}>
              {mutation.isPending ? t("Adding...") : t("Add member")}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function TeamPage() {
  const { brand } = useBrand()
  const queryClient = useQueryClient()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { t } = useI18n()
  const [leavingId, setLeavingId] = useState<string | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["members", brand?.id],
    queryFn: async () =>
      (
        await BrandsService.readMembers({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["members", brand?.id] })
  }

  const updateMutation = useMutation({
    mutationFn: async ({
      membershipId,
      role,
    }: {
      membershipId: string
      role: MemberRole
    }) =>
      BrandsService.updateMember({
        path: { brand_id: brand?.id ?? "", membership_id: membershipId },
        body: { role },
      }),
    onSuccess: async () => {
      await refresh()
      showSuccessToast(t("Role updated"))
    },
    onError: handleError.bind(showErrorToast),
  })

  const removeMutation = useMutation({
    mutationFn: async (membershipId: string) =>
      BrandsService.deleteMember({
        path: { brand_id: brand?.id ?? "", membership_id: membershipId },
      }),
    onSuccess: async (_data, membershipId) => {
      setLeavingId(membershipId)
      await wait(exitDelayMs())
      await refresh()
      setLeavingId(null)
      showSuccessToast(t("Member removed"))
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!brand) return <NoBrand />
  if (isError) return <QueryError onRetry={() => refetch()} />

  const isOwner = brand.role === "owner"
  const members: MemberPublic[] = data?.data ?? []

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        icon={Users}
        title={t("Team")}
        subtitle={t("People with access to {name}.", { name: brand.name })}
        actions={
          isOwner ? (
            <AddMemberDialog brandId={brand.id} onAdded={refresh} />
          ) : null
        }
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">
          {t("Loading members...")}
        </p>
      ) : !members.length ? (
        <EmptyState icon={Users} title={t("No team members")} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 @[42rem]:grid-cols-2 @[64rem]:grid-cols-3">
          {members.map((member, index) => (
            <li
              key={member.id}
              className={`${
                leavingId === member.id
                  ? "anim-out pointer-events-none"
                  : "anim"
              } apple-card flex min-w-0 flex-wrap items-center gap-3 rounded-[22px] bg-card p-4 @sm:p-5`}
              style={
                leavingId === member.id
                  ? undefined
                  : { animationDelay: `${Math.min(index, 4) * 0.03}s` }
              }
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-sm font-semibold text-secondary-foreground">
                {getInitials(member.full_name || member.email)}
              </span>
              <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] space-y-1">
                <p className="truncate font-semibold text-foreground">
                  {member.full_name || t("No name yet")}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {member.email}
                </p>
              </div>
              {isOwner ? (
                <Select
                  value={member.role}
                  disabled={
                    updateMutation.isPending &&
                    updateMutation.variables?.membershipId === member.id
                  }
                  onValueChange={(value) =>
                    updateMutation.mutate({
                      membershipId: member.id,
                      role: value as MemberRole,
                    })
                  }
                >
                  <SelectTrigger
                    className="min-w-0 flex-1"
                    aria-label={t("Member role")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="owner">{t("Owner")}</SelectItem>
                    <SelectItem value="content_manager">
                      {t("Content Manager")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge variant="outline" className="capitalize">
                  {t(member.role)}
                </Badge>
              )}
              {isOwner ? (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={
                    removeMutation.isPending &&
                    removeMutation.variables === member.id
                  }
                  aria-label={t("Remove {email}", {
                    email: member.email,
                  })}
                  onClick={() => {
                    if (
                      window.confirm(
                        t("Remove {email} from {brand}?", {
                          email: member.email,
                          brand: brand.name,
                        }),
                      )
                    ) {
                      removeMutation.mutate(member.id)
                    }
                  }}
                >
                  {removeMutation.isPending &&
                  removeMutation.variables === member.id ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
