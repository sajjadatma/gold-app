const baseUrl = import.meta.env.VITE_API_URL ?? ""

export type UploadOutcome = {
  ok: boolean
  duplicate: boolean
  error?: string
}

/**
 * Product photo upload with progress reporting. Same-origin XHR so the
 * HttpOnly session cookie rides along; response statuses are classified
 * (409 = duplicate image) so the queue can mark files accordingly.
 */
export function uploadProductPhoto(
  brandId: string,
  productId: string,
  file: File,
  onProgress: (fraction: number) => void,
): Promise<UploadOutcome> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest()
    xhr.open(
      "POST",
      `${baseUrl}/api/v1/brands/${brandId}/products/${productId}/images`,
    )
    xhr.responseType = "json"
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded / event.total)
      }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ ok: true, duplicate: false })
        return
      }
      if (xhr.status === 409) {
        resolve({ ok: false, duplicate: true })
        return
      }
      let detail = "Upload failed"
      const body: unknown = xhr.response
      if (
        body &&
        typeof body === "object" &&
        "detail" in (body as Record<string, unknown>)
      ) {
        const detailValue = (body as Record<string, unknown>).detail
        if (typeof detailValue === "string") detail = detailValue
      }
      resolve({ ok: false, duplicate: false, error: detail })
    }
    xhr.onerror = () => {
      resolve({ ok: false, duplicate: false, error: "network" })
    }
    const formData = new FormData()
    formData.append("file", file)
    xhr.send(formData)
  })
}
