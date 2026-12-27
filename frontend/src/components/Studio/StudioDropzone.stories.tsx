import type { Meta, StoryObj } from "@storybook/react-vite"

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
  args: {
    brandId: "00000000-0000-4000-8000-0000000000aa",
    onUploaded: () => {},
    onPickProduct: () => {},
    onPickLibrary: () => {},
  },
}
