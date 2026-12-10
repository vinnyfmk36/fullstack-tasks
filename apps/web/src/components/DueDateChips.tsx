import { CalendarCheck, CalendarClock, CalendarRange, type LucideIcon } from "lucide-react";
import { dateAfter, todayString } from "../dueDates";

const QUICK_DATES: { label: string; days: number; icon: LucideIcon }[] = [
  { label: "Today", days: 0, icon: CalendarCheck },
  { label: "Tomorrow", days: 1, icon: CalendarClock },
  { label: "Next week", days: 7, icon: CalendarRange },
];

interface DueDateChipsProps {
  /** Current due date value ("YYYY-MM-DD" or ""). */
  value: string;
  onChange: (dueDate: string) => void;
}

/** One-tap due dates — Today / Tomorrow / Next week — next to a date input. */
export function DueDateChips({ value, onChange }: DueDateChipsProps) {
  const today = todayString();
  return (
    <div className="due-chips" role="group" aria-label="Quick due dates">
      {QUICK_DATES.map((chip) => {
        const date = dateAfter(chip.days, today);
        return (
          <button
            key={chip.label}
            type="button"
            className="due-chip"
            aria-pressed={value === date}
            onClick={() => onChange(date)}
          >
            <chip.icon size={13} />
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
