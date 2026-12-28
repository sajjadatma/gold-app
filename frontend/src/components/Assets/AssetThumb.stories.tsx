import { Fixture } from "../../../.storybook/Fixture"
import { AssetThumb } from "./AssetThumb"

export default { component: AssetThumb }
export const Default = {
  render: () => (
    <Fixture>
      <AssetThumb
        brandId="sample"
        asset={{
          id: "pdf",
          asset_type: "document",
          original_filename: "brand.pdf",
          content_type: "application/pdf",
          size_bytes: 1200,
          checksum: "",
          width: null,
          height: null,
          page_count: 1,
          processing_status: "completed",
          is_active: true,
          created_at: "2026-03-21",
        }}
      />
    </Fixture>
  ),
}
