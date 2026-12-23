import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SchedulePair } from "@/lib/eventSchedulePairs";

const GRID = "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1.75rem] gap-2 items-start";

export default function EventPriceOptionsFields({ value, onChange }: { value: SchedulePair[]; onChange: (next: SchedulePair[]) => void }) {
  const rows = Array.isArray(value) ? value : [];
  const add = () => onChange([...rows, { label: "", text: "" }]);
  const update = (index: number, patch: Partial<SchedulePair>) => onChange(rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  return (
    <div className="space-y-2" data-testid="event-price-options-fields">
      <Label className="block">Price Options</Label>
      {!rows.length ? (
        <Button type="button" size="sm" className="h-7 px-2.5 text-xs" onClick={add}>Add Price Options</Button>
      ) : (
        <>
          <div className={GRID}><Label>Price Option Label</Label><Label>Price Option</Label><span /></div>
          {rows.map((row, i) => (
            <div key={i} className={GRID} data-testid="event-price-option-row">
              <Input value={row.label} aria-label={`Price option label ${i + 1}`} placeholder="e.g. Children under 12" onChange={(e) => update(i, { label: e.target.value })} />
              <Input value={row.text} aria-label={`Price option ${i + 1}`} placeholder="e.g. R120" onChange={(e) => update(i, { text: e.target.value })} />
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0 mt-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" aria-label={`Remove price option row ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </Button>
            </div>
          ))}
          <div><Button type="button" size="sm" className="h-7 px-2.5 text-xs" onClick={add}>Add</Button></div>
        </>
      )}
    </div>
  );
}