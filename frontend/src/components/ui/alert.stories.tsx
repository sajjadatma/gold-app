import { Alert, AlertDescription, AlertTitle } from "./alert"

function Example() {
  return (
    <Alert>
      <AlertTitle>Upload complete</AlertTitle>
      <AlertDescription>تصویر محصول با موفقیت ذخیره شد</AlertDescription>
    </Alert>
  )
}
export default { component: Example, title: "UI/Alert" }
export const Default = {}
export const Failure = {
  render: () => (
    <Alert variant="destructive">
      <AlertTitle>Upload failed</AlertTitle>
      <AlertDescription>Check your connection and try again.</AlertDescription>
    </Alert>
  ),
}
