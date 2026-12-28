import { useState } from "react"
import { emptyProductForm, ProductFormFields } from "./ProductForm"

function Example() {
  const [data, setData] = useState({
    ...emptyProductForm,
    name: "انگشتر طلای زرد با نگین زمرد طبیعی و برلیان",
  })
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <ProductFormFields
        values={data}
        onChange={(patch) => setData({ ...data, ...patch })}
      />
    </div>
  )
}
export default { component: Example, title: "Products/ProductFormFields" }
export const Default = {}
export const Invalid = {
  render: () => (
    <ProductFormFields
      values={emptyProductForm}
      nameError="نام محصول الزامی است"
      onChange={() => {}}
    />
  ),
}
