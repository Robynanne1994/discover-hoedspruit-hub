import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ADMIN_EDITOR_DIALOG } from "@/lib/adminEditorLayout";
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
  { title: "Basics", cols: ["occasion", "tags", "description", "linked_listing", "business_names"] },
  { title: "Dates and Times", cols: ["date", "start_date", "end_date", "start_time", "end_time", "time_slot_labels", "time_slots"] },
  { title: "Location", cols: ["location", "google_maps_link"] },
  { title: "Pricing and Menu", cols: ["price", "price_child", "included", "price_notes", "dietary_options", "menu_link", "menu_text"] },
  { title: "Booking", cols: ["booking_required", "booking_deadline", "booking_links", "booking_link_types", "booking_link_labels"] },
  { title: "Contact and Social", cols: ["contact_email", "email_label", "contact_phone", "phone_label", "contact_whatsapp", "whatsapp_label", "social_media_link", "social_media_label"] },
  { title: "Notes and Visibility", cols: ["notes", "show_from", "show_until"] },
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

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("occasions").delete().eq("id", occasion!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-occasions"] });
      toast.success("Occasion deleted");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const field = (db: string) => {
    const c = byDb.get(db)!;
    const id = `occ-${db}`;
    const label = c.csv === "tag" ? "Tags" : nice(c.csv);
    if (c.kind === "bool") return (
      <div key={db} className="flex items-center gap-2 pt-6">
        <Switch id={id} checked={!!form[db]} onCheckedChange={(v) => set(db, v)} />
        <Label htmlFor={id} className="cursor-pointer font-normal">{label}</Label>
      </div>
    );
    const wide = c.kind === "list" || LONG.has(db);
    return (
      <div key={db} className={`space-y-2 ${LONG.has(db) ? "lg:col-span-2" : ""}`}>
        <Label htmlFor={id} className="block">{label}</Label>
        {wide
          ? <Textarea id={id} rows={LONG.has(db) ? 5 : 3} value={form[db] ?? ""} onChange={(e) => set(db, e.target.value)} placeholder={c.kind === "list" ? "One per line" : undefined} />
          : <Input id={id} type={c.kind === "date" ? "date" : "text"} value={form[db] ?? ""} onChange={(e) => set(db, e.target.value)} />}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={ADMIN_EDITOR_DIALOG}>
        <DialogHeader><DialogTitle>{occasion ? "Edit Occasion" : "Add Occasion"}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-1 gap-3 items-end sm:grid-cols-4">
            <div className="space-y-2 sm:col-span-3">
              <Label htmlFor="occ-title">Title</Label>
              <Input id="occ-title" value={form.title ?? ""} onChange={(e) => set("title", e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-2 sm:col-span-1">
              {(["is_featured", "is_active"] as const).map((k) => (
                <div key={k} className="flex items-center gap-2">
                  <Switch id={`occ-dlg-${k}`} className="h-7 w-12 origin-left scale-110" checked={!!form[k]} onCheckedChange={(v) => set(k, v)} />
                  <Label htmlFor={`occ-dlg-${k}`} className="cursor-pointer font-normal">{k === "is_featured" ? "Featured" : "Active"}</Label>
                </div>
              ))}
            </div>
          </div>
          {GROUPS.map((g) => (
            <div key={g.title} className="grid gap-3 lg:grid-cols-2 items-start">
              {g.cols.map(field)}
            </div>
          ))}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {occasion ? (
            <Button variant="destructive" onClick={() => { if (confirm("Delete this occasion? This cannot be undone.")) del.mutate(); }} disabled={del.isPending || save.isPending}>
              {del.isPending ? "Deleting..." : "Delete"}
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving..." : "Save"}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
