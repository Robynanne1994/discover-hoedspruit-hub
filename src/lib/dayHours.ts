// One day's hours cell as it is stored ("08:00 - 17:00", "Closed", "Always
// Open") shown as an Opens box and a Closes box. Anything that is not a plain
// time range keeps its exact wording in the Opens box, so a day that says
// "Closed" or "Always Open" round-trips untouched and the stored shape the CSV
// and the listing pages already read never changes.

const RANGE = /^(\d{1,2}[:.]?\d{0,2})\s*[-–]\s*(\d{1,2}[:.]?\d{0,2})$/;

export type DayHours = { open: string; close: string };

export function splitDayHours(raw: string): DayHours {
  const t = (raw ?? "").trim();
  const m = t.match(RANGE);
  return m ? { open: m[1], close: m[2] } : { open: t, close: "" };
}

export function joinDayHours(open: string, close: string): string {
  const o = (open ?? "").trim();
  const c = (close ?? "").trim();
  if (!o) return c;
  if (!c) return o;
  return `${o} - ${c}`;
}
