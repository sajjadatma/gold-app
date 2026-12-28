import { toast } from "sonner"
import { Button } from "./button"
import { Toaster } from "./sonner"

function Example() {
  return (
    <>
      <Toaster />
      <Button onClick={() => toast.success("Saved")}>Save</Button>
    </>
  )
}
export default { component: Example, title: "UI/Toaster" }
export const Default = {}
