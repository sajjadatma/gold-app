import { Fixture } from "../../../.storybook/Fixture"
import { Compare } from "./Compare"

export default { component: Compare }
export const Default = {
  render: () => (
    <Fixture>
      <Compare brandId="sample" assetId="example" imageId="example" />
    </Fixture>
  ),
}
export const Portrait = {
  render: () => (
    <Fixture>
      <Compare
        brandId="sample"
        assetId="example"
        imageId="example"
        ratio={0.8}
      />
    </Fixture>
  ),
}
