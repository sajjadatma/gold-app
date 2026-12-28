import { Fixture } from "../../../.storybook/Fixture"
import { ProductImage } from "./ProductImage"

export default { component: ProductImage }
export const Unavailable = {
  render: () => (
    <Fixture>
      <ProductImage brandId="sample" imageId="example" alt="انگشتر" />
    </Fixture>
  ),
}
