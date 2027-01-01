import { useQuery } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import {
  BrandImportService,
  type BrandKit,
  type BrandPublic,
  BrandsService,
} from "@/client"
import type { ExportBranding } from "@/lib/contentExport"

type Snapshot = {
  identity?: { brand_name?: string }
  kit?: BrandKit
  colors?: { hex?: string }[]
  logos?: { asset_id?: string | null }[]
  typography?: { family?: string }[]
}

// Keep the original version as the default. Applying today's kit only
// affects this local render, never the source image, draft or profile.
export function useExportBranding(
  brand: BrandPublic | null,
  profileId?: string | null,
) {
  const [current, setCurrent] = useState(false)
  const id = brand?.id ?? ""
  const snapshot = useQuery({
    queryKey: ["export-profile", id, profileId],
    queryFn: async () =>
      (
        await BrandImportService.readProfile({
          path: { brand_id: id, profile_id: profileId ?? "" },
        })
      ).data.profile_json as Snapshot,
    enabled: !!id && !!profileId && !current,
    retry: false,
  })
  const live = useQuery({
    queryKey: ["kit", id],
    queryFn: async () =>
      (await BrandsService.readBrandKit({ path: { brand_id: id } })).data,
    enabled: !!id && current,
  })
  const data = snapshot.data
  const branding = useMemo<ExportBranding>(
    () =>
      current
        ? { kit: live.data, logoAssetId: live.data?.logo_id ?? undefined }
        : {
            kit: data?.kit,
            colors: data?.colors
              ?.map((color) => color.hex ?? "")
              .filter(Boolean),
            logoAssetId:
              data?.kit?.logo_id ??
              data?.logos?.find((logo) => logo.asset_id)?.asset_id ??
              undefined,
            fontFamily: data?.typography?.[0]?.family,
          },
    [current, live.data, data],
  )
  return {
    branding,
    ready: current ? live.isSuccess : !profileId || snapshot.isSuccess,
    name:
      (!current && data?.kit && data.identity?.brand_name) || brand?.name || "",
    selector: (
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={current}
          onChange={(event) => setCurrent(event.target.checked)}
        />
        استفاده از هویت فعلی برند در این خروجی
        {(current ? live.isError : profileId && snapshot.isError) && (
          <span role="alert">دریافت هویت برند ناموفق بود.</span>
        )}
      </label>
    ),
  }
}
