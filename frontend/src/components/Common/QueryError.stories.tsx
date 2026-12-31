import { Fixture } from "../../../.storybook/Fixture"
import { QueryError } from "./QueryError"

export default { component: QueryError }
export const Default = {
  render: () => (
    <Fixture>
      <QueryError onRetry={() => {}} />
    </Fixture>
  ),
}

export const WithoutRetry = {
  render: () => (
    <Fixture>
      <QueryError />
    </Fixture>
  ),
}
