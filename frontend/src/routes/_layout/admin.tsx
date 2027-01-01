import "@/components/Admin/users.css"
import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { ShieldCheck } from "lucide-react"
import { Suspense } from "react"
import { type UserPublic, UsersService } from "@/client"
import AddUser from "@/components/Admin/AddUser"
import { getColumns, type UserTableData } from "@/components/Admin/columns"
import { DataTable } from "@/components/Common/DataTable"
import PendingUsers from "@/components/Pending/PendingUsers"
import { PageHeader } from "@/components/Shell/PageHeader"
import useAuth from "@/hooks/useAuth"
import { pageTitle, useI18n } from "@/i18n"

function getUsersQueryOptions() {
  return {
    queryFn: async () =>
      (await UsersService.readUsers({ query: { skip: 0, limit: 100 } })).data,
    queryKey: ["users"],
  }
}

export const Route = createFileRoute("/_layout/admin")({
  component: Admin,
  beforeLoad: async () => {
    const { data: user } = await UsersService.readUserMe()
    if (!user.is_superuser) {
      throw redirect({
        to: "/",
      })
    }
  },
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Admin - Jewelry Brand Studio",
          "مدیریت - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function UsersTableContent() {
  const { user: currentUser } = useAuth()
  const { t, formatNumber } = useI18n()
  const { data: users } = useSuspenseQuery(getUsersQueryOptions())

  const tableData: UserTableData[] = users.data.map((user: UserPublic) => ({
    ...user,
    isCurrentUser: currentUser?.id === user.id,
  }))

  return (
    <div className="admin-users min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold">{t("Users")}</h2>
        <span className="rounded-full bg-secondary px-3 py-1 text-sm font-bold text-secondary-foreground">
          {formatNumber(users.count)}
        </span>
      </div>
      <DataTable columns={getColumns(t)} data={tableData} />
    </div>
  )
}

function UsersTable() {
  return (
    <Suspense fallback={<PendingUsers />}>
      <UsersTableContent />
    </Suspense>
  )
}

function Admin() {
  const { t } = useI18n()
  return (
    <div className="mx-auto flex max-w-[90rem] flex-col gap-6">
      <PageHeader
        icon={ShieldCheck}
        title={t("Users")}
        subtitle={t("Manage user accounts and permissions")}
        actions={<AddUser />}
      />
      <UsersTable />
    </div>
  )
}
