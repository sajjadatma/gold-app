import { useQuery } from "@tanstack/react-query"
import { AdminService } from "@/client"
import useAuth from "@/hooks/useAuth"

export function useKieBalance() {
  const { user } = useAuth()
  const query = useQuery({
    queryKey: ["credits", "kie", user?.id],
    enabled: Boolean(user?.is_superuser),
    queryFn: async () => (await AdminService.imageBalance()).data,
    refetchInterval: 30000,
    staleTime: 15000,
    retry: false,
  })
  const data = query.data
  return {
    enabled: Boolean(user?.is_superuser && data?.enabled !== false),
    loading: query.isLoading,
    value:
      !query.isError &&
      data?.available === true &&
      typeof data.balance === "number"
        ? data.balance
        : undefined,
  }
}
