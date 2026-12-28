import { Fixture, sampleUser } from "../../../.storybook/Fixture"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu"
import EditUser from "./EditUser"
export default { component: EditUser }
export const Default = {
  render: () => (
    <Fixture>
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <EditUser user={sampleUser} onSuccess={() => {}} />
        </DropdownMenuContent>
      </DropdownMenu>
    </Fixture>
  ),
}
