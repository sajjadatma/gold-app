import { useState } from "react"
import { expect } from "storybook/test"
import { PriceInput } from "./price-input"

function Example() {
  const [price, setPrice] = useState("")
  return (
    <div>
      <label htmlFor="price">قیمت تومان</label>
      <PriceInput id="price" value={price} onChange={setPrice} />
    </div>
  )
}
export default { component: Example, title: "UI/PriceInput" }

import type { StoryObj } from "@storybook/react-vite"
export const Default: StoryObj<typeof Example> = {
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole("textbox")
    await userEvent.type(field, "۱٢3")
    await expect(field).toHaveValue("123")
  },
}
