import { AxiosError } from "axios"

import { fa } from "@/i18n/fa"

function translateDetail(message: string): string {
  // Backend detail strings are authored in English; surface them in the
  // session language the same way the UI does. The i18n provider is React
  // scoped, so read the persisted preference directly. Unknown messages pass
  // through unchanged.
  const saved = localStorage.getItem("app_language")
  if (saved === "en") return message
  return fa[message] ?? message
}

function extractErrorMessage(err: Error): string {
  if (err instanceof AxiosError) {
    const errDetail = (err.response?.data as any)?.detail
    if (Array.isArray(errDetail) && errDetail.length > 0) {
      return translateDetail(
        String(errDetail[0].msg).replace(/^Value error, /, ""),
      )
    }
    if (typeof errDetail === "string") {
      return translateDetail(errDetail)
    }
    return err.message
  }
  return translateDetail("Something went wrong.")
}

export const handleError = function (this: (msg: string) => void, err: Error) {
  const errorMessage = extractErrorMessage(err)
  this(errorMessage)
}

export const getInitials = (name: string): string => {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
}
