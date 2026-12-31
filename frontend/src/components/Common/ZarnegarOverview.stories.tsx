import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { ZarnegarOverview } from "./ZarnegarOverview"

const meta = preview.meta({
  component: ZarnegarOverview,
  args: { brandId: "sample" },
  decorators: [
    (Story) => (
      <Fixture>
        <div className="mx-auto max-w-md">
          <Story />
        </div>
      </Fixture>
    ),
  ],
})

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    const library = canvas.getByRole("link", { name: /^(Library|کتابخانه)$/ })
    await expect(library).toHaveAttribute(
      "href",
      "/content?tab=images&kind=generated",
    )
    await userEvent.tab()
    await expect(library).toHaveFocus()
    await expect(
      canvas.getByRole("link", { name: /Ready to download|آمادهٔ دانلود/ }),
    ).toHaveAttribute("href", "/content?tab=content")
  },
})
export const FirstRun = meta.story({
  args: { hideMetrics: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).not.toBeInTheDocument()
  },
})
export const Loading = meta.story({
  args: { generations: { isPending: true, isError: false, data: undefined } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toBeVisible()
  },
})
export const ErrorState = meta.story({
  args: { generations: { isPending: false, isError: true, data: undefined } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toBeVisible()
  },
})
