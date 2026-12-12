import { cn } from "@/lib/utils"

/**
 * Material Symbols Rounded glyph (self-hosted variable font).
 * Outline at rest; `fill` renders the filled axis for active/selected states.
 */
export function MaterialSymbol({
  name,
  fill = false,
  className,
  size = 20,
}: {
  name: string
  fill?: boolean
  className?: string
  size?: number
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("ms", fill && "ms-fill", className)}
      style={{ fontSize: size }}
    >
      {name}
    </span>
  )
}

export default MaterialSymbol
