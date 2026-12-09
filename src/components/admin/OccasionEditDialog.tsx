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
import { Plus, Tag, X } from "lucide-react";
import { OCCASION_COLUMNS } from "@/lib/occasionsCsv";
import type { Tables } from "@/integrations/supabase/types";

type Occasion = Tables<"occasions">;
const LONG = new Set(["description", "menu_text"]);
const ARR = new Set(["tags", "time_slots", "time_slot_labels", "booking_links", "booking_link_labels", "booking_link_types"]);
const SINGLE_PAIRS: Record<string, string> = { contact_email: "email_label", contact_phone: "phone_label", contact_whatsapp: "whatsapp_label", social_media_link: "social_media_label" };
const LIST_PAIRS: Record<string, { labels: string; also?: string[] }> = {
  time_slots: { labels: "time_slot_labels" },
  booking_links: { labels: "booking_link_labels", also: ["booking_link_types"] },
};
const HIDDEN = new Set([...Object.values(SINGLE_PAIRS), "time_slot_labels", "booking_link_labels"]);
const removeBtn = "h-7 w-7 shrink-0 self-center rounded-full bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground";
const addLabelBtn = "h-auto p-0 text-xs font-semibold text-foreground hover:text-primary no-underline hover:no-underline inline-flex items-center gap-1";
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
      f[c.db] = ARR.has(c.db) ? (Array.isArray(v) ? [...v] : []) : c.kind === "list" ? (Array.isArray(v) ? v.join("\n") : "") : c.kind === "bool" ? !!v : v ?? "";
    }
    setForm(f);
  }, [open, occasion]);

  const save = useMutation({
    mutationFn: async () => {
      const payload: Record<string, any> = {};
      for (const c of OCCASION_COLUMNS) {
        const v = form[c.db];
        if (ARR.has(c.db)) continue;
        if (c.kind === "list") payload[c.db] = String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
        else if (c.kind === "bool") payload[c.db] = !!v;
        else payload[c.db] = String(v ?? "").trim() || null;
      }
      payload.tags = (form.tags ?? []).map((t: string) => t.trim()).filter(Boolean);
      for (const [key, pr] of Object.entries(LIST_PAIRS)) {
        const cols = [key, pr.labels, ...(pr.also ?? [])];
        const vals: string[] = form[key] ?? [];
        const keep = vals.map((v, i) => i).filter((i) => String(vals[i] ?? "").trim());
        for (const col of cols) {
          const arr = keep.map((i) => String((form[col] ?? [])[i] ?? "").trim());
          while (col !== key && arr.length && !arr[arr.length - 1]) arr.pop();
          payload[col] = arr;
        }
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

  const [labelOpen, setLabelOpen] = useState<Record<string, boolean>>({});
  const openLabel = (k: string, v: boolean) => setLabelOpen((o) => ({ ...o, [k]: v }));
  const labelEditor = (key: string, value: string, onChange: (v: string) => void) =>
    value || labelOpen[key] ? (
      <div className="flex gap-2 items-center">
        <Input value={value} placeholder="Custom label" onChange={(e) => onChange(e.target.value.replace(/\|/g, ""))} className="h-8 text-xs" />
        <Button type="button" variant="ghost" size="icon" className={removeBtn} aria-label="Remove label" onClick={() => { onChange(""); openLabel(key, false); }}>
          <X className="h-3.5 w-3.5" strokeWidth={2.5} />
        </Button>
      </div>
    ) : (
      <Button variant="link" type="button" onClick={() => openLabel(key, true)} className={addLabelBtn}>
        <Tag className="h-3 w-3" /> Add Custom Label
      </Button>
    );
  const setAt = (col: string, i: number, v: string) => setForm((f) => {
    const arr = [...(f[col] ?? [])]; while (arr.length <= i) arr.push(""); arr[i] = v; return { ...f, [col]: arr };
  });

  const field = (db: string) => {
    if (HIDDEN.has(db)) return null;
    const c = byDb.get(db)!;
    if (db === "tags") {
      const rows: string[] = form.tags?.length ? form.tags : [""];
      return (
        <div key={db} className="space-y-1.5">
          <Label>Tags / Categories</Label>
          {rows.map((tag, idx) => (
            <div key={idx} className="flex gap-2">
              <Input aria-label={`Tag ${idx + 1}`} value={tag} onChange={(e) => set("tags", rows.map((v, i) => (i === idx ? e.target.value : v)))} />
              {rows.length > 1 && (
                <Button type="button" variant="ghost" size="icon" aria-label="Remove tag" className={removeBtn} onClick={() => set("tags", rows.filter((_, i) => i !== idx))}>
                  <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                </Button>
              )}
            </div>
          ))}
          <Button type="button" size="sm" className="h-7 px-2.5 text-xs" onClick={() => set("tags", [...rows, ""])}><Plus className="h-3 w-3" /> Add</Button>
        </div>
      );
    }
    if (SINGLE_PAIRS[db]) {
      const lc = SINGLE_PAIRS[db];
      return (
        <div key={db} className="space-y-1.5">
          <Label htmlFor={`occ-${db}`} className="block">{nice(c.csv)}</Label>
          <Input id={`occ-${db}`} value={form[db] ?? ""} onChange={(e) => set(db, e.target.value)} />
          {labelEditor(db, form[lc] ?? "", (v) => set(lc, v))}
        </div>
      );
    }
    if (LIST_PAIRS[db]) {
      const pr = LIST_PAIRS[db];
      const cols = [db, pr.labels, ...(pr.also ?? [])];
      const rows: string[] = form[db]?.length ? form[db] : [""];
      const removeRow = (idx: number) => setForm((f) => {
        const n = { ...f }; for (const col of cols) n[col] = (f[col] ?? []).filter((_: any, i: number) => i !== idx); return n;
      });
      return (
        <div key={db} className="space-y-1.5">
          <Label className="block">{db === "time_slots" ? "Time Slots" : "Booking Links"}</Label>
          {rows.map((v, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex gap-2 items-center">
                <Input aria-label={`${nice(c.csv)} ${idx + 1}`} value={v} onChange={(e) => setAt(db, idx, e.target.value)} />
                {rows.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove" className={removeBtn} onClick={() => removeRow(idx)}>
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </Button>
                )}
              </div>
              {labelEditor(`${db}-${idx}`, (form[pr.labels] ?? [])[idx] ?? "", (val) => setAt(pr.labels, idx, val))}
            </div>
          ))}
          <Button type="button" size="sm" className="h-7 px-2.5 text-xs" onClick={() => set(db, [...rows, ""])}><Plus className="h-3 w-3" /> Add</Button>
        </div>
      );
    }
    if (db === "booking_link_types") {
      const rows: string[] = form.booking_links?.length ? form.booking_links : [""];
      return (
        <div key={db} className="space-y-1.5">
          <Label className="block">Booking Link Types</Label>
          {rows.map((_, idx) => (
            <Input key={idx} aria-label={`Booking link type ${idx + 1}`} placeholder="e.g. Website, WhatsApp" value={(form.booking_link_types ?? [])[idx] ?? ""} onChange={(e) => setAt("booking_link_types", idx, e.target.value)} />
          ))}
        </div>
      );
    }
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
