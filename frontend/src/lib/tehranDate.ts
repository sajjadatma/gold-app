import { addIsoDays, tehranIsoToday } from "./persianDate"

export function tehranToday() {
  return tehranIsoToday()
}

export function addCalendarDays(day: string, amount: number) {
  return addIsoDays(day, amount)
}
