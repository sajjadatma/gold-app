import { useState } from "react"
import { TimePicker } from "./time-picker"

function Example() {
  const [time, setTime] = useState("09:30")
  return <TimePicker id="time" value={time} onChange={setTime} />
}
export default { component: Example, title: "UI/TimePicker" }
export const Default = {}
