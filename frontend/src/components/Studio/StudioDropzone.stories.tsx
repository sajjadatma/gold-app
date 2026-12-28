import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { StudioDropzone } from "./StudioDropzone"

const meta = {
  component: StudioDropzone,
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof StudioDropzone>

export default meta
type Story = StoryObj<typeof meta>

export const InitialState: Story = {
  play: async ({ canvasElement }) => {
    const files = canvasElement.querySelectorAll('input[type="file"]')
    await expect(files).toHaveLength(2)
    for (const file of files) {
      await expect(file.getAttribute("aria-label")).toBeTruthy()
      await expect(file).not.toBeVisible()
    }
  },
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    onUploaded: () => {},
    onPickProduct: () => {},
    onPickLibrary: () => {},
  },
}
