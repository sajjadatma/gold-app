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
export const Default = {}
