import { LoadingButton } from "./loading-button"

function Example() {
  return <LoadingButton loading>Saving</LoadingButton>
}
export default { component: Example, title: "UI/LoadingButton" }
export const Default = {}
export const Ready = { render: () => <LoadingButton>Save</LoadingButton> }
