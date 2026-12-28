import { Fixture } from "../../../.storybook/Fixture"
import { ProductCreativeHistory } from "./ProductCreativeHistory"

export default { component: ProductCreativeHistory }
export const Default = {
  render: () => (
    <Fixture>
      <ProductCreativeHistory productId="example" sourceImageId={null} />
    </Fixture>
  ),
}
