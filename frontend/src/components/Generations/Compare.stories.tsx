import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { Compare } from "./Compare"

const meta = preview.meta({
  component: Compare,
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
})
const args = { brandId: "sample", assetId: "example", imageId: "example" }
export const Default = meta.story({ args })
export const Portrait = meta.story({ args: { ...args, ratio: 0.8 } })
export const MultipleViews = meta.story({
  args: {
    ...args,
    additionalImageIds: ["side", "back"],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toBeEnabled()
    await expect(canvas.queryByRole("checkbox")).not.toBeInTheDocument()
  },
})
