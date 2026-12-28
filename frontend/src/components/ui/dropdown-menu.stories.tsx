import { expect, screen, waitFor } from "storybook/test"
import { Button } from "./button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu"

function Example() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>Actions</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>ویرایش</DropdownMenuItem>
        <DropdownMenuItem disabled>Archive</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
export default { component: Example, title: "UI/DropdownMenu" }

import type { StoryObj } from "@storybook/react-vite"
export const Default: StoryObj<typeof Example> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"))
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible())
    await userEvent.keyboard("{Escape}")
  },
}
