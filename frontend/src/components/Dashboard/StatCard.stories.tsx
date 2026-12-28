import { StatCard } from "./StatCard"
export default { component: StatCard }
export const Tones = {
  render: () => (
    <div className="grid gap-4">
      {(["card", "honey", "sage", "terracotta"] as const).map((tone) => (
        <StatCard
          key={tone}
          tone={tone}
          kicker="اعتبار باقیمانده"
          value="۱۲۳"
          caption="Available credits"
        />
      ))}
    </div>
  ),
}
