import { expect, fn, screen, waitFor } from "storybook/test"
import { tehranToday } from "@/lib/tehranDate"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { DayProgress, Week } from "./Calendar"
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

export const OpenInbox = meta.story({
  render: () => (
    <Fixture>
      <Inbox />
    </Fixture>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"))
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible())
  },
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

export const Today = meta.story({
  render: () => <DayProgress published={1} total={3} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("progressbar")).toHaveAttribute("value", "1")
  },
})
export const Complete = meta.story({
  render: () => <DayProgress published={3} total={3} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      /انجام شد|complete/,
    )
  },
})
export const EmptyDay = meta.story({
  render: () => <DayProgress published={0} total={0} />,
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("progressbar")).toBeNull()
  },
})
const closePlan = fn()
export const StoryFromProduct = meta.story({
  render: () => (
    <Fixture>
      <QuickPlan
        day={tehranToday()}
        initialKind="story"
        title="انگشتر طلا"
        source={{ product_id: "ring" }}
        close={closePlan}
      />
    </Fixture>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const dialog = canvasElement.ownerDocument.querySelector('[role="dialog"]')!
    await expect(
      dialog.querySelector('[aria-pressed="true"]'),
    ).toHaveTextContent(/استوری|Story/)
    await userEvent.keyboard("{Escape}")
    await expect(closePlan).toHaveBeenCalled()
  },
})
