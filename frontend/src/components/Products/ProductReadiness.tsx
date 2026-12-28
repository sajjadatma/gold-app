import type { LucideIcon } from "lucide-react"
import { BadgeCheck, Eye, ImageOff, Loader } from "lucide-react"

import { Badge } from "@/components/ui/badge"

export type CatalogReadiness =
  "missing_image" | "ready" | "processing" | "review_required" | "approved"

type Translator = (key: string) => string

export type ReadinessConfig = {
  label: string
  icon: LucideIcon
  action: string
  variant: "default" | "secondary" | "outline"
}

export function readinessConfig(
  readiness: CatalogReadiness,
  t: Translator,
): ReadinessConfig {
  const fallback: ReadinessConfig = {
    label: t("Ready to generate"),
    icon: BadgeCheck,
    action: t("View progress"),
    variant: "default",
  }
  const config: Partial<Record<CatalogReadiness, ReadinessConfig>> = {
    missing_image: {
      label: t("Without image"),
      icon: ImageOff,
      action: t("Add photo"),
      variant: "outline",
    },
    ready: {
      label: t("Ready to generate"),
      icon: BadgeCheck,
      action: t("Create content"),
      variant: "default",
    },
    processing: {
      label: t("Generating"),
      icon: Loader,
      action: t("View progress"),
      variant: "secondary",
    },
    review_required: {
      label: t("Needs review"),
      icon: Eye,
      action: t("Review output"),
      variant: "outline",
    },
    approved: {
      label: t("Approved"),
      icon: BadgeCheck,
      action: t("Download"),
      variant: "default",
    },
  }
  return config[readiness] ?? fallback
}

export function ProductReadinessBadge({
  readiness,
  t,
}: {
  readiness: CatalogReadiness
  t: Translator
}) {
  const config = readinessConfig(readiness, t)
  const Icon = config.icon
  return (
    <Badge variant={config.variant} className="gap-1.5">
      <Icon className="h-3 w-3" aria-hidden="true" />
      {config.label}
    </Badge>
  )
}
