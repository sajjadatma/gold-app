import { useQuery } from "@tanstack/react-query"
import { Fixture } from "../../../.storybook/Fixture"
import { GlobalRequestIndicator } from "./GlobalRequestIndicator"

function Pending() {
  useQuery({
    queryKey: ["pending"],
    enabled: true,
    queryFn: () => new Promise(() => {}),
  })
  return <GlobalRequestIndicator />
}
export default { component: GlobalRequestIndicator }
export const Default = {
  render: () => (
    <Fixture>
      <Pending />
    </Fixture>
  ),
}
