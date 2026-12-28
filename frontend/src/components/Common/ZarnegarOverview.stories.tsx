import { Fixture } from "../../../.storybook/Fixture"
import { ZarnegarOverview } from "./ZarnegarOverview"

export default { component: ZarnegarOverview }
export const Default = {
  render: () => (
    <Fixture>
      <ZarnegarOverview brandId="sample" />
    </Fixture>
  ),
}
export const FirstRun = {
  render: () => (
    <Fixture>
      <ZarnegarOverview brandId="sample" hideMetrics />
    </Fixture>
  ),
}
