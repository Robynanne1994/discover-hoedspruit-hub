import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { OCCASION_COLUMNS } from "@/lib/occasionsCsv";
import type { Tables } from "@/integrations/supabase/types";

type Occasion = Tables<"occasions">;
const LONG = new Set(["description", "menu_text"]);
const nice = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const GROUPS: { title: string; cols: string[] }[] = [
  { title: "Basics", cols: ["title", "occasion", "tags", "description", "linked_listing", "business_names"] },
  { title: "Dates and Times", cols: ["date", "start_date", "end_date", "start_time", "end_time", "time_slot_labels", "time_slots"] },
  { title: "Location", cols: ["location", "google_maps_link"] },
  { title: "Pricing and Menu", cols: ["price", "price_child", "included", "price_notes", "dietary_options", "menu_link", "menu_text"] },
  { title: "Booking", cols: ["booking_required", "booking_deadline", "booking_links", "booking_link_types", "booking_link_labels"] },
  { title: "Contact and Social", cols: ["contact_email", "email_label", "contact_phone", "phone_label", "contact_whatsapp", "whatsapp_label", "social_media_link", "social_media_label"] },
  { title: "Notes and Visibility", cols: ["notes", "show_from", "show_until", "is_featured", "is_active"] },
];

export default function OccasionEditDialog({ occasion, open, onOpenChange }: {
  occasion: Occasion | null; open: boolean; onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!open) return;
    const f: Record<string, any> = {};
    for (const c of OCCASION_COLUMNS) {
      const v = (occasion as any)?.[c.db];
      f[c.db] = c.kind === "list" ? (Array.isArray(v) ? v.join("\n") : "") : c.kind === "bool" ? !!v : v ?? "";
    }
    setForm(f);
  }, [open, occasion]);

  const save = useMutation({
    mutationFn: async () => {
      const payload: Record<string, any> = {};
      for (const c of OCCASION_COLUMNS) {
        const v = form[c.db];
        if (c.kind === "list") payload[c.db] = String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
        else if (c.kind === "bool") payload[c.db] = !!v;
        else payload[c.db] = String(v ?? "").trim() || null;
      }
      if (!payload.title) throw new Error("Title is required");
      let linked: string | null = null;
      if (payload.linked_listing) {
        const { data } = await supabase.from("listings").select("id").ilike("title", payload.linked_listing).limit(1);
        linked = data?.[0]?.id ?? null;
      }
      payload.linked_listing_id = linked;
      const { error } = occasion
        ? await supabase.from("occasions").update(payload as any).eq("id", occasion.id)
        : await supabase.from("occasions").insert(payload as any);
      if (error) throw error;
      return linked || !payload.linked_listing;
    },
    onSuccess: (matched) => {
      qc.invalidateQueries({ queryKey: ["admin-occasions"] });
      qc.invalidateQueries({ queryKey: ["occasion-detail"] });
      toast.success(occasion ? "Occasion saved" : "Occasion added");
      if (!matched) toast.warning("Linked listing title did not match any listing");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const byDb = new Map(OCCASION_COLUMNS.map((c) => [c.db, c]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{occasion ? "Edit Occasion" : "Add Occasion"}</DialogTitle></DialogHeader>
        <div className="space-y-6">
          {GROUPS.map((g) => (
            <section key={g.title} className="space-y-3">
              <h3 className="text-sm font-bold text-foreground border-b border-border pb-1">{g.title}</h3>
              {g.cols.map((db) => {
                const c = byDb.get(db)!;
                const id = `occ-${db}`;
                const label = c.csv === "tag" ? "Tags" : nice(c.csv);
                if (c.kind === "bool") return (
                  <div key={db} className="flex items-center justify-between">
                    <label htmlFor={id} className="text-sm font-medium">{label}</label>
                    <Switch id={id} checked={!!form[db]} onCheckedChange={(v) => set(db, v)} />
                  </div>
                );
                return (
                  <div key={db} className="space-y-1">
                    <label htmlFor={id} className="text-sm font-medium">{label}{c.kind === "list" && <span className="text-muted-foreground font-normal"> (one per line)</span>}</label>
                    {c.kind === "list" || LONG.has(db)
                      ? <Textarea id={id} rows={LONG.has(db) ? 5 : 3} value={form[db] ?? ""} onChange={(e) => set(db, e.target.value)} />
                      : <Input id={id} type={c.kind === "date" ? "date" : "text"} value={form[db] ?? ""} onChange={(e) => set(db, e.target.value)} />}
                  </div>
                );
              })}
            </section>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving..." : "Save"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
