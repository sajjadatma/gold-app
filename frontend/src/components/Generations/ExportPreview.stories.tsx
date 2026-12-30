import { Fixture } from "../../../.storybook/Fixture"
import { ExportPreview } from "./ExportPreview"

export default { component: ExportPreview }
export const Default = {
  render: () => (
    <Fixture>
      <ExportPreview
        brandId="sample"
        branding={{
          kit: {
            primary: "#483420",
            background: "#FFF8EA",
            secondary: "#B18948",
          },
        }}
        assetId="example"
        brandName="زرنگار"
        productName="انگشتر"
      />
    </Fixture>
  ),
}
