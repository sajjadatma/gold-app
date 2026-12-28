import { Fixture } from "../../../.storybook/Fixture"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu"
import DeleteUser from "./DeleteUser"
export default { component: DeleteUser }
export const Default = {
  render: () => (
    <Fixture>
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DeleteUser id="example" onSuccess={() => {}} />
        </DropdownMenuContent>
      </DropdownMenu>
    </Fixture>
  ),
}
