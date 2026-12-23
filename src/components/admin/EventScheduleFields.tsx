import { useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SchedulePair } from "@/lib/eventSchedulePairs";

interface Props {
  value: SchedulePair[];
  onChange: (next: SchedulePair[]) => void;
}

// Label 25%, schedule text 75%, then the remove button. Kept on small screens too.
const ROW_GRID = "grid grid-cols-[minmax(0,1fr)_minmax(0,3fr)_1.75rem] gap-2 items-start";

/** A textarea that starts two lines tall and grows with its text. */
const GrowingTextarea = ({ value, onChange, ariaLabel }: { value: string; onChange: (v: string) => void; ariaLabel: string }) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <Textarea
      ref={ref}
      rows={2}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-[60px] resize-none overflow-hidden"
    />
  );
};

/** The Schedule section shared by the add and edit event forms. */
const EventScheduleFields = ({ value, onChange }: Props) => {
  const rows = Array.isArray(value) ? value : [];
  const update = (i: number, patch: Partial<SchedulePair>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const add = () => onChange([...rows, { label: "", text: "" }]);

  return (
    <div data-testid="event-schedule-fields">
      <p className="mt-6 mb-3 text-xl font-bold border-2 border-primary-hover text-center bg-primary text-primary-foreground">Schedule</p>
      {rows.length === 0 ? (
        <Button type="button" size="sm" className="h-7 px-2.5 text-xs" onClick={add}>Add Schedule</Button>
      ) : (
        <div className="space-y-2">
          <div className={ROW_GRID}>
            <Label className="block">Schedule Label</Label>
            <Label className="block">Schedule</Label>
            <span />
          </div>
          {rows.map((row, i) => (
            <div key={i} className={ROW_GRID} data-testid="event-schedule-row">
              <Input
                value={row.label}
                aria-label={`Schedule label ${i + 1}`}
                placeholder="e.g. Day 1"
                onChange={(e) => update(i, { label: e.target.value })}
              />
              <GrowingTextarea value={row.text} ariaLabel={`Schedule ${i + 1}`} onChange={(v) => update(i, { text: v })} />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 mt-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                aria-label={`Remove schedule row ${i + 1}`}
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </Button>
            </div>
          ))}
          <div><Button type="button" size="sm" className="h-7 px-2.5 text-xs" onClick={add}>Add</Button></div>
        </div>
      )}
    </div>
  );
};

export default EventScheduleFields;
