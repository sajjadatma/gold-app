import { Fixture } from "../../../.storybook/Fixture"
import { AttachToProductDialog } from "./AttachToProductDialog"

export default { component: AttachToProductDialog }
export const Default = {
  render: () => (
    <Fixture>
      <AttachToProductDialog
        open
        onOpenChange={() => {}}
        payload={{ originalImageIds: ["photo"], generatedAssetIds: [] }}
      />
    </Fixture>
  ),
}
