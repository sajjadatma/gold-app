import { Fixture } from "../../../.storybook/Fixture"
import { PhotoQueueList } from "./usePhotoUploadQueue"

export default { component: PhotoQueueList }
export const Default = {
  render: () => (
    <Fixture>
      <PhotoQueueList
        items={(
          ["pending", "uploading", "uploaded", "duplicate", "failed"] as const
        ).map((status) => ({
          status,
          key: status,
          file: new File([], `${status}.jpg`),
          progress: status === "uploaded" ? 1 : 0.5,
        }))}
        previewUrls={{}}
        onRetry={() => {}}
        onRemove={() => {}}
      />
    </Fixture>
  ),
}
