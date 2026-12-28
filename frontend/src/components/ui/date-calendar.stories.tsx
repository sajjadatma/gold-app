import { useState } from "react"
import { DateCalendar } from "./date-calendar"

function Example() {
  const [day, setDay] = useState("2026-03-21")
  return (
    <DateCalendar
      calendar="jalali"
      language="fa"
      value={day}
      onChange={setDay}
    />
  )
}
export default { component: Example, title: "UI/DateCalendar" }
export const Default = {}
export const Gregorian = {
  render: () => (
    <DateCalendar calendar="gregorian" language="en" value="2026-03-21" />
  ),
}
