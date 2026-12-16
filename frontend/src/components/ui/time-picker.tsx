import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toPersianDigits } from "@/lib/persianNumber"
import { useI18n } from "@/i18n"

type TimePickerProps = {
  /** The time as "HH:mm" in 24-hour notation (Tehran local time). */
  value: string
  onChange: (time: string) => void
  id?: string
}

const HOURS = Array.from({ length: 24 }, (_, index) =>
  String(index).padStart(2, "0"),
)
const MINUTES = Array.from({ length: 12 }, (_, index) =>
  String(index * 5).padStart(2, "0"),
)

const parse = (value: string) => {
  const [hour = "00", minute = "00"] = value.split(":")
  return { hour, minute }
}

/**
 * 24-hour time picker with hour and 5-minute-step selects. The value is
 * always "HH:mm" Latin digits — the API contract — while labels follow the
 * user's digits preference.
 */
export function TimePicker({ value, onChange, id }: TimePickerProps) {
  const { t, digits } = useI18n()
  const { hour, minute } = parse(value)
  const label = (text: string) => (digits === "persian" ? toPersianDigits(text) : text)

  return (
    <div className="flex gap-2" id={id}>
      <div className="flex flex-col gap-2">
        <Label htmlFor={id ? `${id}-hour` : "time-hour"}>
          {t("Hour")}
        </Label>
        <Select
          value={hour}
          onValueChange={(next) => onChange(`${next}:${minute}`)}
        >
          <SelectTrigger
            id={id ? `${id}-hour` : "time-hour"}
            aria-label={t("Hour")}
          >
            <SelectValue>{label(hour)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {HOURS.map((option) => (
              <SelectItem key={option} value={option}>
                {label(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={id ? `${id}-minute` : "time-minute"}>
          {t("Minute")}
        </Label>
        <Select
          value={minute}
          onValueChange={(next) => onChange(`${hour}:${next}`)}
        >
          <SelectTrigger
            id={id ? `${id}-minute` : "time-minute"}
            aria-label={t("Minute")}
          >
            <SelectValue>{label(minute)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {MINUTES.map((option) => (
              <SelectItem key={option} value={option}>
                {label(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
