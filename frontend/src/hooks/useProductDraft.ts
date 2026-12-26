import { useCallback } from "react"

/**
 * Draft recovery for product forms. Text values only — photo files cannot
 * survive a reload without persistent upload storage, so they are never
 * persisted here. Every draft is scoped to the signed-in user, the brand and
 * the form scope ("new" or the edited product id).
 */

const DRAFT_PREFIX = "zarnegar:products:draft"
const LAST_CATEGORY_PREFIX = "zarnegar:products:last-category"
const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000

export type ProductDraft = {
  values: Record<string, string>
  savedAt: number
}

export type ProductDraftStore = {
  restoreDraft: () => ProductDraft | null
  saveDraft: (values: Record<string, string>) => void
  clearDraft: () => void
  rememberLastCategory: (category: string) => void
  lastCategory: () => string | null
}

function draftKey(userId: string, brandId: string, scope: string): string {
  return `${DRAFT_PREFIX}:${userId}:${brandId}:${scope}`
}

function isSafeDraft(values: unknown): values is Record<string, string> {
  if (typeof values !== "object" || values === null) return false
  return Object.values(values).every(
    (entry) => typeof entry === "string" && entry.length <= 2000,
  )
}

export function useProductDraft(
  userId: string | undefined,
  brandId: string | undefined,
  scope: string,
): ProductDraftStore {
  const restoreDraft = useCallback((): ProductDraft | null => {
    if (!userId || !brandId) return null
    try {
      const raw = window.localStorage.getItem(draftKey(userId, brandId, scope))
      if (!raw) return null
      const parsed: unknown = JSON.parse(raw)
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        !isSafeDraft((parsed as ProductDraft).values)
      ) {
        window.localStorage.removeItem(draftKey(userId, brandId, scope))
        return null
      }
      const draft = parsed as ProductDraft
      if (Date.now() - draft.savedAt > DRAFT_TTL_MS) {
        window.localStorage.removeItem(draftKey(userId, brandId, scope))
        return null
      }
      return draft
    } catch {
      return null
    }
  }, [userId, brandId, scope])

  const saveDraft = useCallback(
    (values: Record<string, string>) => {
      if (!userId || !brandId) return
      try {
        const draft: ProductDraft = { values, savedAt: Date.now() }
        window.localStorage.setItem(
          draftKey(userId, brandId, scope),
          JSON.stringify(draft),
        )
      } catch {
        // Storage may be unavailable (private mode, quota); recovery is a
        // best-effort feature.
      }
    },
    [userId, brandId, scope],
  )

  const clearDraft = useCallback(() => {
    if (!userId || !brandId) return
    window.localStorage.removeItem(draftKey(userId, brandId, scope))
  }, [userId, brandId, scope])

  const rememberLastCategory = useCallback(
    (category: string) => {
      if (!userId || !brandId) return
      try {
        window.localStorage.setItem(
          `${LAST_CATEGORY_PREFIX}:${userId}:${brandId}`,
          category,
        )
      } catch {
        // Best-effort preference.
      }
    },
    [userId, brandId],
  )

  const lastCategory = useCallback((): string | null => {
    if (!userId || !brandId) return null
    const value = window.localStorage.getItem(
      `${LAST_CATEGORY_PREFIX}:${userId}:${brandId}`,
    )
    return value ?? null
  }, [userId, brandId])

  return {
    restoreDraft,
    saveDraft,
    clearDraft,
    rememberLastCategory,
    lastCategory,
  }
}
