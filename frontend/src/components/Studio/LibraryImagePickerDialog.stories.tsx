import { Fixture } from "../../../.storybook/Fixture"
import { LibraryImagePickerDialog } from "./LibraryImagePickerDialog"

export default { component: LibraryImagePickerDialog }
export const Default = {
  render: () => (
    <Fixture>
      <LibraryImagePickerDialog
        open
        onOpenChange={() => {}}
        onPick={() => {}}
      />
    </Fixture>
  ),
}
