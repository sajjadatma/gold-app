import type { StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table"

function Example() {
  return (
    <Table>
      <TableCaption>Products</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>نام</TableHead>
          <TableHead>SKU</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>انگشتر زمرد با نگین‌های ریز</TableCell>
          <TableCell>
            <bdi>R-123</bdi>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}
export default { component: Example, title: "UI/Table" }
export const Default: StoryObj<typeof Example> = {
  play: async ({ canvas }) => {
    const region = canvas.getByRole("table").parentElement
    region?.focus()
    await expect(region).toHaveFocus()
  },
}

export const Compact: StoryObj<typeof Example> = {
  ...Default,
  decorators: [
    (Story) => (
      <div className="max-w-48">
        <Story />
      </div>
    ),
  ],
}
