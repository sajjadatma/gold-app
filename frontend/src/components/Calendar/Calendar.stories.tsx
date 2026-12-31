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
