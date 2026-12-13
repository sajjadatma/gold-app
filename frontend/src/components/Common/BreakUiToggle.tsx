import { type DataMode, setModeInUrl, useDataMode } from "@/utils/worstCase"

/**
 * break-ui toggle — dev-only chrome, never ships to production.
 * Fixed bottom-center, deliberately plain: it is not part of the design.
 */
export function BreakUiToggle() {
  const mode = useDataMode()
  if (!import.meta.env.DEV) return null

  const options: { key: DataMode; label: string }[] = [
    { key: "demo", label: "Demo" },
    { key: "worst", label: "Worst case" },
    { key: "empty", label: "Empty" },
    { key: "one", label: "One" },
  ]

  return (
    <div
      className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-black/10 bg-black/70 p-1 font-sans text-[12px] text-white backdrop-blur"
      data-testid="break-ui-toggle"
    >
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => setModeInUrl(o.key)}
          className={
            mode === o.key
              ? "rounded-full bg-white px-3 py-1.5 font-semibold text-black"
              : "rounded-full px-3 py-1.5 opacity-70 hover:opacity-100"
          }
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default BreakUiToggle
