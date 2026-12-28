import { Fixture } from "../../../.storybook/Fixture"
import { CreateBrandDialog } from "./CreateBrandDialog"

export default { component: CreateBrandDialog }
export const Default = {
  render: () => (
    <Fixture>
      <CreateBrandDialog />
    </Fixture>
  ),
}
