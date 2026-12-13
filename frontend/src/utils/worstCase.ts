import { useEffect, useState } from "react"

/**
 * break-ui dev toggle: ?data=demo|worst|empty|one
 * Dev-only. Swaps realistic worst-case data in at the same boundary
 * the API data enters. Never ships to production.
 */
export type DataMode = "demo" | "worst" | "empty" | "one"

export function useDataMode(): DataMode {
  const [mode, setMode] = useState<DataMode>("demo")
  useEffect(() => {
    const apply = () => {
      const v = new URLSearchParams(window.location.search).get("data")
      setMode(v === "worst" || v === "empty" || v === "one" ? v : "demo")
    }
    apply()
    window.addEventListener("popstate", apply)
    return () => window.removeEventListener("popstate", apply)
  }, [])
  return mode
}

/* Plausible worst cases — every value exists in production somewhere */
export const worstUser = {
  full_name: "Aleksandra Wiśniewska-Kowalczyk-Żółć-Schröbenhausen III",
  email: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
  is_superuser: true,
}

export const worstBrands = [
  {
    id: "b1",
    name: "شرکتِ جواهراتسازیِ زرین‌زررین‌ترینِ زرزاریانِ زبردستِ زربافانِ زرگران",
    slug: "s",
    status: "active",
    role: "owner",
  },
  {
    id: "b2",
    name: "L.L.L. Montgomery-Rothschild-Featherstonehaugh-Smithington III & Sons Fine Jewellers Ltd.",
    slug: "s2",
    status: "active",
    role: "owner",
  },
  {
    id: "b3",
    name: "J",
    slug: "s3",
    status: "active",
    role: "content_manager",
  },
  {
    id: "b4",
    name: "💎💎💎 Đ백옥주얼리 백화점 본점 지점",
    slug: "s4",
    status: "draft",
    role: "owner",
  },
]

export const worstGenerations = {
  count: 1284,
  data: [
    {
      id: "g1",
      brand_id: "b1",
      product_id: "p1",
      brand_profile_id: "x",
      brand_model_id: null,
      mode: "studio",
      aspect_ratio: "4:5",
      status: "completed",
      provider: "fake",
      model: "m",
      prompt_version: "1",
      parameters_json: {},
      error_message: null,
      created_at: "2026-12-13T10:00:00Z",
      updated_at: "2026-12-13T10:00:00Z",
    },
    {
      id: "g2",
      brand_id: "b1",
      product_id: "p2",
      brand_profile_id: "x",
      brand_model_id: null,
      mode: "social",
      aspect_ratio: "1:1",
      status: "running",
      provider: "fake",
      model: "m",
      prompt_version: "1",
      parameters_json: {},
      error_message: null,
      created_at: "2026-12-13T09:59:59Z",
      updated_at: "2026-12-13T09:59:59Z",
    },
    {
      id: "g3",
      brand_id: "b1",
      product_id: "p3",
      brand_profile_id: "x",
      brand_model_id: null,
      mode: "studio",
      aspect_ratio: "1:1",
      status: "failed",
      provider: "fake",
      model: "m",
      prompt_version: "1",
      parameters_json: {},
      error_message: "boom",
      created_at: "2026-12-12T23:59:59Z",
      updated_at: "2026-12-12T23:59:59Z",
    },
    {
      id: "g4",
      brand_id: "b1",
      product_id: "p4",
      brand_profile_id: "x",
      brand_model_id: null,
      mode: "studio",
      aspect_ratio: "1:1",
      status: "pending",
      provider: "fake",
      model: "m",
      prompt_version: "1",
      parameters_json: {},
      error_message: null,
      created_at: "2026-12-06T00:00:00Z",
      updated_at: "2026-12-06T00:00:00Z",
    },
  ],
}

export const worstProduct = { count: 1284, data: [] as unknown[] }

export function setModeInUrl(mode: DataMode) {
  const url = new URL(window.location.href)
  if (mode === "demo") url.searchParams.delete("data")
  else url.searchParams.set("data", mode)
  window.history.replaceState(null, "", url)
}
