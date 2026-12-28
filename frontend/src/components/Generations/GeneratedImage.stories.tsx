import { Fixture } from "../../../.storybook/Fixture"
import { GeneratedImage } from "./GeneratedImage"

export default { component: GeneratedImage }
export const Unavailable = {
  render: () => (
    <Fixture>
      <GeneratedImage brandId="sample" assetId="example" alt="پیش‌نمایش" />
    </Fixture>
  ),
}
