import { expect, fn } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { SmartResult } from "./SmartResult"

const meta = preview.meta({
  component: SmartResult,
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
})
export const FailedPreview = meta.story({
  args: {
    retry: fn(),
    retrying: false,
    data: {
      id: "example",
      brand_id: "sample",
      product_id: null,
      brand_profile_id: null,
      brand_model_id: null,
      mode: "studio",
      aspect_ratio: "1:1",
      status: "failed",
      provider: "fake",
      model: null,
      prompt_version: "example",
      parameters_json: {
        kind: "grid",
        session_id: "demo",
        smart_style: "luxury",
        retry_zar: 10,
      },
      error_message: null,
      created_at: "2026-12-20T10:00:00Z",
      updated_at: "2026-12-20T10:00:00Z",
      assets: [],
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("alert")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: /تلاش دوباره/ }))
    await expect(args.retry).toHaveBeenCalledTimes(1)
  },
})
