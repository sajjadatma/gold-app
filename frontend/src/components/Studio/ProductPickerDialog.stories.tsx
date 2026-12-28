import { Fixture } from "../../../.storybook/Fixture"
import { ProductPickerDialog } from "./ProductPickerDialog"

export default { component: ProductPickerDialog }
export const Default = {
  render: () => (
    <Fixture>
      <ProductPickerDialog open onOpenChange={() => {}} onPick={() => {}} />
    </Fixture>
  ),
}
