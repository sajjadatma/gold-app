import { describe, it, expect } from "vitest"
import { allScenes, modeFor, sceneName, suggestions } from "./scenes"
describe("Studio suggestions", () => {
  it("prioritizes a usable brand default and removes duplicates", () => {
    const list = suggestions("necklace", "classic", "silk", true)
    expect(list[0]).toBe("silk")
    expect(new Set(list).size).toBe(6)
    expect(list).toContain("model")
  })
  it("avoids a model when none is ready", () => {
    expect(suggestions("ring", "luxury", "model", false)).not.toContain("model")
    expect(suggestions("ring", "luxury", "model", true)[0]).toBe("model")
  })
  it("uses the right placement and mode", () => {
    expect(sceneName("model", "earrings")).toBe("روی گوش")
    expect(sceneName("model", "bracelet")).toBe("روی مچ")
    expect(allScenes.filter((s) => modeFor(s) === "studio")).toHaveLength(6)
    expect(modeFor("macro")).toBe("campaign")
    expect(modeFor("model")).toBe("on_model")
  })
})
