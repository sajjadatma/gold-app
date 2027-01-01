import { describe, expect, it } from "vitest"
import { allScenes, modeFor, sceneName, suggestions } from "./scenes"

describe("Studio suggestions", () => {
  it("prioritizes a usable Studio default and removes duplicates", () => {
    const list = suggestions("necklace", "silk", true)
    expect(list[0]).toBe("silk")
    expect(new Set(list).size).toBe(6)
    expect(list).toContain("model")
  })
  it("avoids a model when none is ready", () => {
    expect(suggestions("ring", "model", false)).not.toContain("model")
    expect(suggestions("ring", "model", true)[0]).toBe("model")
  })
  it("uses the product category when Studio has no preference", () => {
    expect(suggestions("ring")[0]).toBe("macro")
    expect(suggestions("necklace")[0]).toBe("silk")
  })
  it("uses the right placement and mode", () => {
    expect(sceneName("model", "earrings")).toBe("روی گوش")
    expect(sceneName("model", "bracelet")).toBe("روی مچ")
    expect(allScenes.filter((s) => modeFor(s) === "studio")).toHaveLength(6)
    expect(modeFor("macro")).toBe("campaign")
    expect(modeFor("model")).toBe("on_model")
  })
})
