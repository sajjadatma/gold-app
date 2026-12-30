import type { StudioChange } from "@/client"
export type Scene = StudioChange["scene"]
export const labels: Record<Scene, string> = {
  white: "فروشگاهی",
  black: "مشکی لوکس",
  beige: "مینیمال گرم",
  marble: "مرمر",
  silk: "ابریشم",
  stone: "سنگ طبیعی",
  model: "روی مدل",
  macro: "نمای نزدیک",
  campaign: "تبلیغاتی",
}
export const allScenes = Object.keys(labels) as Scene[]
export function isScene(value: unknown): value is Scene {
  return allScenes.includes(value as Scene)
}
export function modeFor(scene: Scene) {
  return scene === "model"
    ? "on_model"
    : scene === "campaign" || scene === "macro"
      ? "campaign"
      : "studio"
}
const worn: Partial<Record<string, string>> = {
  ring: "روی دست",
  earrings: "روی گوش",
  bracelet: "روی مچ",
  pendant: "روی گردن",
  necklace: "روی گردن",
}
export function sceneName(scene: Scene, category?: string) {
  return scene === "model" && category
    ? (worn[category] ?? labels.model)
    : labels[scene]
}
const byCategory: Partial<Record<string, Scene[]>> = {
  ring: ["macro", "black", "model"],
  necklace: ["silk", "beige", "model"],
  earrings: ["macro", "marble", "model"],
  bracelet: ["stone", "beige", "model"],
  set: ["campaign", "black", "silk"],
  pendant: ["silk", "macro", "model"],
}
const moods: Record<string, Scene> = {
  minimal: "beige",
  luxury: "black",
  modern: "marble",
  dramatic: "campaign",
  classic: "silk",
  natural: "stone",
}
export function suggestions(
  category?: string,
  mood?: string,
  preferred?: Scene | null,
  ready = false,
) {
  const order = [
    preferred,
    mood ? moods[mood] : null,
    ...(category ? (byCategory[category] ?? []) : []),
    "white",
    "black",
    "beige",
    "silk",
    "marble",
    "stone",
  ]
  return [...new Set(order.filter(isScene))]
    .filter((s) => ready || s !== "model")
    .slice(0, 6)
}
