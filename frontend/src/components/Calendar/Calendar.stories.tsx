import { expect, fn } from "storybook/test"
import { tehranToday } from "@/lib/tehranDate"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { Week } from "./Calendar"
import { Inbox, Preferences } from "./Inbox"
import { AddPlan, QuickPlan } from "./QuickPlan"

const meta = preview.meta({ title: "Calendar/Daily workflow" })
export const EmptyWeek = meta.story({
  render: () => <Week day={tehranToday()} select={() => {}} entries={[]} />,
})
export const NewIdea = meta.story({
  render: () => (
    <Fixture>
      <QuickPlan day={tehranToday()} close={() => {}} />
    </Fixture>
  ),
})
export const Product = meta.story({
  render: () => (
    <Fixture>
      <AddPlan title="Ring" source={{ product_id: "sample" }} />
    </Fixture>
  ),
})
export const Notifications = meta.story({
  render: () => (
    <Fixture>
      <Inbox />
      <Preferences />
    </Fixture>
  ),
})

const selectDay = fn()
export const BusyWeek = meta.story({
  render: () => (
    <div className="@container max-w-sm">
      <Week
        day={tehranToday()}
        select={selectDay}
        entries={Array.from({ length: 5 }, (_, i) => ({
          id: String(i),
          day: tehranToday(),
          title: "Post",
          version: 1,
          draft_status: null,
          generation_id: null,
          selected_cell: null,
          published_at: null,
          thumbnail_id: null,
          original_id: null,
          integrity: null,
          generation_status: null,
          overdue: false,
          ready: false,
        }))}
      />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole("button", { pressed: true }),
    ).toHaveTextContent(/[۵5]$/)
    await userEvent.click(canvas.getAllByRole("button", { pressed: false })[0])
    await expect(selectDay).toHaveBeenCalled()
  },
})

export const PreferencesPanel = meta.story({
  render: () => (
    <Fixture>
      <div className="@container">
        <Preferences />
      </div>
    </Fixture>
  ),
  play: async ({ canvas }) => {
    const controls = await canvas.findAllByRole("checkbox")
    await expect(controls).toHaveLength(3)
    await expect(controls[0]).toBeChecked()
    await expect(controls[2]).not.toBeChecked()
  },
})
