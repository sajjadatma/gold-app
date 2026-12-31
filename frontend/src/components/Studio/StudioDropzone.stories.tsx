import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"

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
    onPickProduct: fn(),
    onPickLibrary: fn(),
  },
}

export const SourceChoices: Story = {
  args: InitialState.args,
  play: async ({ canvas, userEvent, args }) => {
    const buttons = canvas.getAllByRole("button")
    await userEvent.click(buttons[2])
    await expect(args.onPickLibrary).toHaveBeenCalled()
    buttons[3].focus()
    await userEvent.keyboard("{Enter}")
    await expect(args.onPickProduct).toHaveBeenCalled()
  },
}

export const WaitingForUpload: Story = {
  args: InitialState.args,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const input =
      canvasElement.querySelector<HTMLInputElement>("input[type=file]")!
    const original = XMLHttpRequest.prototype.send
    try {
      XMLHttpRequest.prototype.send = () => {}
      await userEvent.upload(
        input,
        new File(["image"], "photo.png", { type: "image/png" }),
      )
      await expect(canvas.getByRole("progressbar")).not.toHaveAttribute(
        "aria-valuenow",
      )
    } finally {
      XMLHttpRequest.prototype.send = original
    }
  },
}

export const ReferenceLimit: Story = {
  args: InitialState.args,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const input =
      canvasElement.querySelector<HTMLInputElement>("input[type=file]")!
    await userEvent.upload(
      input,
      Array.from(
        { length: 6 },
        (_, i) => new File(["image"], i + ".png", { type: "image/png" }),
      ),
    )
    await expect(canvas.getByRole("alert")).toHaveTextContent("حداکثر ۵ عکس")
  },
}

export const CompactSource: Story = {
  args: InitialState.args,
  decorators: [
    (Story) => (
      <div className="@container max-w-xs">
        <Story />
      </div>
    ),
  ],
}
