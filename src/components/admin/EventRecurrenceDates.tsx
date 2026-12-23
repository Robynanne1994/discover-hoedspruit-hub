import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { getUpcomingRecurringDates, type EventScheduleLike } from "@/lib/eventSchedule";
import { isUndatedRecurringEvent, johannesburgCalendarDate } from "@/lib/eventRefinements";

interface Props {
  event: EventScheduleLike;
  value: string[] | null | undefined;
  onChange: (dates: string[]) => void;
}

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const dateLabel = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(date);

const EventRecurrenceDates = ({ event, value, onChange }: Props) => {
  if (!isUndatedRecurringEvent(event)) return null;
  const excluded = new Set(Array.isArray(value) ? value : []);
  const dates = getUpcomingRecurringDates(
    { ...event, recurrence_exclusions: Array.from(excluded) },
    5,
    johannesburgCalendarDate(),
  );
  if (dates.length === 0) return null;

  const setHappening = (key: string, happening: boolean) => {
    const next = new Set(excluded);
    if (happening) next.delete(key);
    else next.add(key);
    onChange(Array.from(next).sort());
  };

  return (
    <div data-testid="event-recurrence-dates" className="rounded-xl border border-border bg-card p-3">
      <Label className="text-sm font-semibold">Next 5 Upcoming Dates</Label>
      <p className="mt-1 text-xs text-muted-foreground">Untick a date if this event is not happening. The next happening date will replace it.</p>
      <div className="mt-2 divide-y divide-border">
        {dates.map((date) => {
          const key = dateKey(date);
          const label = dateLabel(date);
          const happening = !excluded.has(key);
          return (
            <label key={key} className="flex cursor-pointer items-center gap-3 py-2.5">
              <Checkbox
                checked={happening}
                onCheckedChange={(checked) => setHappening(key, checked === true)}
                aria-label={`${label}: happening`}
              />
              <span className="flex-1 text-sm text-foreground">{label}</span>
              <span className="text-xs text-muted-foreground">{happening ? "Happening" : "Not happening"}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default EventRecurrenceDates;
