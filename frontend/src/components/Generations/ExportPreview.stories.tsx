import { Fixture } from "../../../.storybook/Fixture"
import { ExportPreview } from "./ExportPreview"

export default { component: ExportPreview }
export const Default = {
  render: () => (
    <Fixture>
      <ExportPreview
        brandId="sample"
        assetId="example"
        brandName="زرنگار"
        productName="انگشتر"
      />
    </Fixture>
  ),
}
