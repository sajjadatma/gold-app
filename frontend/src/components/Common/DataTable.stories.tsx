import { Fixture, sampleUser } from "../../../.storybook/Fixture"
import { getColumns } from "../Admin/columns"
import { DataTable } from "./DataTable"
export default { component: DataTable }
export const Default = {
  render: () => (
    <Fixture>
      <DataTable
        columns={getColumns((key) => key)}
        data={Array.from({ length: 12 }, (_, i) => ({
          ...sampleUser,
          id: String(i),
          isCurrentUser: false,
        }))}
      />
    </Fixture>
  ),
}

export const NarrowTable = {
  ...Default,
  decorators: [
    (Story: () => React.ReactNode) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
}
