import type { Meta, StoryObj } from "@storybook/react-vite"
import { useI18n } from "@/i18n"
import { ProductReadinessBadge, type readinessConfig } from "./ProductReadiness"

function ReadinessRow({
  readiness,
}: {
  readiness: Parameters<typeof readinessConfig>[0]
}) {
  const { t } = useI18n()
  return (
    <div className="flex items-center gap-3">
      <ProductReadinessBadge readiness={readiness} t={t} />
      <span className="text-sm text-muted-foreground">{readiness}</span>
    </div>
  )
}

function AllReadinessStates() {
  return (
    <div className="grid gap-3">
      <ReadinessRow readiness="missing_image" />
      <ReadinessRow readiness="ready" />
      <ReadinessRow readiness="processing" />
      <ReadinessRow readiness="review_required" />
      <ReadinessRow readiness="approved" />
    </div>
  )
}

const meta = {
  component: AllReadinessStates,
  tags: ["ai-generated"],
} satisfies Meta<typeof AllReadinessStates>

export default meta
type Story = StoryObj<typeof meta>

export const AllStates: Story = {
  render: () => <AllReadinessStates />,
}
