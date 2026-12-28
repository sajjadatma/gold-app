import { Button } from "./button"
import { ButtonGroup } from "./button-group"

function Example() {
  return (
    <ButtonGroup aria-label="View">
      <Button>Grid</Button>
      <Button variant="outline">List</Button>
    </ButtonGroup>
  )
}
export default { component: Example, title: "UI/ButtonGroup" }
export const Default = {}
