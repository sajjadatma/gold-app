import type { APIRequestContext } from "@playwright/test"

type EmailSummary = {
  ID: string
}

export async function waitForEmailHtml({
  request,
  query,
  contains,
  timeout = 5000,
}: {
  request: APIRequestContext
  query: string
  /** Only accept an email whose HTML contains this marker, so an older
   * email to the same address cannot satisfy the wait early. */
  contains?: string
  timeout?: number
}) {
  const deadline = Date.now() + timeout

  while (Date.now() < deadline) {
    const response = await request.get(
      `${process.env.MAILPIT_HOST}/api/v1/search`,
      {
        params: { query, limit: 1 },
      },
    )
    const { messages }: { messages: EmailSummary[] } = await response.json()
    const email = messages[0]

    if (email) {
      const htmlResponse = await request.get(
        `${process.env.MAILPIT_HOST}/view/${email.ID}.html`,
      )

      if (!htmlResponse.ok()) {
        throw new Error(
          `Could not get the HTML for email "${email.ID}": ${htmlResponse.status()}`,
        )
      }

      const html = await htmlResponse.text()
      if (!contains || html.includes(contains)) {
        return html
      }
      // Newest match is a different flow's email; keep polling for ours.
      await new Promise((resolve) => setTimeout(resolve, 250))
      continue
    }

    await new Promise((resolve) => setTimeout(resolve, 250))
  }

  throw new Error(`Timed out waiting for an email matching "${query}"`)
}
