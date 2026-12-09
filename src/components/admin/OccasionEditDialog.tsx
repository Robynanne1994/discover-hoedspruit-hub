import { Fragment, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ImageSlotField from "@/components/admin/ImageSlotField";
import GalleryUpload from "@/components/admin/GalleryUpload";
import { ADMIN_IMAGE_GRID } from "@/lib/adminEditorLayout";
import { eventImageSlot } from "@/lib/eventImageSlots";
import IncludedChipsInput from "@/components/admin/IncludedChipsInput";
import { BookingRows } from "./SpecialEditDialog";
import { isLateEndTime, LATE_END_TIME } from "@/lib/eventEndTime";
import type { Tables } from "@/integrations/supabase/types";

type Occasion = Tables<"occasions">;
const LONG = new Set(["description", "menu_text"]);
const ARR = new Set(["tags", "time_slots", "time_slot_labels", "booking_links", "booking_link_labels", "booking_link_types"]);
const SINGLE_PAIRS: Record<string, string> = {};
// Contacts hold several values pipe-joined in one text column, labels likewise.
const PIPE_PAIRS: Record<string, { labels: string; title: string }> = {
  contact_email: { labels: "email_label", title: "Contact Email" },
  contact_phone: { labels: "phone_label", title: "Contact Phone" },
  contact_whatsapp: { labels: "whatsapp_label", title: "Contact WhatsApp" },
  social_media_link: { labels: "social_media_label", title: "Social Media Link" },
  menu_link: { labels: "menu_link_label", title: "Menu Link" },
};
const splitPipe = (v: any) => (v == null || v === "" ? [] : String(v).split("|").map((x) => x.trim()));
const IMAGE_SLOT_KEYS = ["card", "poster", "detail", "homepage", "saved", "search"] as const;
const IMAGE_FIELDS = ["image_url", "poster_image_url", "detail_image_url", "homepage_image_url", "saved_image_url", "search_image_url"];
const heading = "mt-6 mb-3 text-xl font-bold border-2 border-primary-hover text-center bg-primary text-primary-foreground";
const LIST_PAIRS: Record<string, { labels: string; also?: string[] }> = {
  time_slots: { labels: "time_slot_labels" },
  booking_links: { labels: "booking_link_labels", also: ["booking_link_types"] },
};
const HIDDEN = new Set([...Object.values(SINGLE_PAIRS), ...Object.values(PIPE_PAIRS).map((p) => p.labels), "time_slot_labels", "booking_link_labels"]);
const HIDDEN_PIPE = new Set(Object.values(PIPE_PAIRS).map((p) => p.labels));
const removeBtn = "h-7 w-7 shrink-0 self-center rounded-full bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground";
const addLabelBtn = "h-auto p-0 text-xs font-semibold text-foreground hover:text-primary no-underline hover:no-underline inline-flex items-center gap-1";
const nice = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const GROUPS: { title: string | null; cols: string[] }[] = [
  { title: "Business", cols: ["business_names", "linked_listing"] },
  { title: "Tags & Occasion", cols: ["tags", "occasion"] },
  { title: "Description", cols: ["description"] },
  { title: "Images", cols: [] },
  { title: "Contacts", cols: ["contact_email", "contact_phone", "contact_whatsapp", "social_media_link"] },
  { title: "Booking", cols: ["booking_required", "booking_deadline", "booking_links"] },
  { title: "Date & Time", cols: ["date", "start_date", "end_date", "start_time", "end_time", "time_slots"] },
  { title: "Pricing", cols: ["price", "price_child", "price_notes", "included"] },
  { title: "Location", cols: ["location", "google_maps_link"] },
  { title: "Menu", cols: ["dietary_options", "menu_link", "menu_text"] },
  { title: "Visibility", cols: ["show_from", "show_until"] },
  { title: "Occasion Notes", cols: ["notes"] },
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
      f[c.db] = PIPE_PAIRS[c.db] || HIDDEN_PIPE.has(c.db) ? splitPipe(v) : ARR.has(c.db) ? (Array.isArray(v) ? [...v] : []) : c.kind === "list" ? (Array.isArray(v) ? v.join("\n") : "") : c.kind === "bool" ? !!v : v ?? "";
    }
    for (const k of IMAGE_FIELDS) f[k] = (occasion as any)?.[k] ?? "";
    f.gallery_images = occasion?.gallery_images ?? [];
    f.linked_listing_id = occasion?.linked_listing_id ?? "";
    setForm(f);
  }, [open, occasion]);

  const { data: listings } = useQuery({
    queryKey: ["occasion-editor-listings"],
    enabled: open,
    queryFn: async () => {
      const out: { id: string; title: string }[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from("listings").select("id,title").order("title").range(from, from + 999);
        if (error) throw error;
        out.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return out;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload: Record<string, any> = {};
      for (const c of OCCASION_COLUMNS) {
        const v = form[c.db];
        if (ARR.has(c.db) || PIPE_PAIRS[c.db] || HIDDEN_PIPE.has(c.db)) continue;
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
      for (const [key, pr] of Object.entries(PIPE_PAIRS)) {
        const vals: string[] = form[key] ?? [];
        const keep = vals.map((_, i) => i).filter((i) => String(vals[i] ?? "").trim());
        payload[key] = keep.map((i) => String(vals[i]).trim().replace(/\|/g, "")).join("|") || null;
        const ls = keep.map((i) => String((form[pr.labels] ?? [])[i] ?? "").trim());
        while (ls.length && !ls[ls.length - 1]) ls.pop();
        payload[pr.labels] = ls.join("|") || null;
      }
      for (const k of IMAGE_FIELDS) payload[k] = String(form[k] ?? "").trim() || null;
      payload.gallery_images = form.gallery_images ?? [];
      if (!payload.title) throw new Error("Title is required");
      const linked: string | null = form.linked_listing_id || null;
      payload.linked_listing_id = linked;
      payload.linked_listing = linked ? listings?.find((l) => l.id === linked)?.title ?? payload.linked_listing : null;
      const { error } = occasion
        ? await supabase.from("occasions").update(payload as any).eq("id", occasion.id)
        : await supabase.from("occasions").insert(payload as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-occasions"] });
      qc.invalidateQueries({ queryKey: ["occasion-detail"] });
      toast.success(occasion ? "Occasion saved" : "Occasion added");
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
    if (db === "linked_listing") {
      const sel = (listings ?? []).find((l) => l.id === form.linked_listing_id);
      const q = String(form._linkQuery ?? "").trim().toLowerCase();
      const matches = q ? (listings ?? []).filter((l) => l.title.toLowerCase().includes(q)).slice(0, 20) : [];
      return (
        <div key={db} className="space-y-2">
          <Label className="block">Linked Business Listing</Label>
          {sel ? (
            <div className="flex items-center gap-2">
              <Input readOnly value={sel.title} />
              <Button type="button" variant="ghost" size="icon" aria-label="Remove linked listing" className={removeBtn} onClick={() => set("linked_listing_id", "")}>
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </Button>
            </div>
          ) : (
            <>
              <Input placeholder="Search listings to link..." value={form._linkQuery ?? ""} onChange={(e) => set("_linkQuery", e.target.value)} />
              {matches.length > 0 && (
                <div className="mt-1 border rounded-md max-h-48 overflow-y-auto">
                  {matches.map((l) => (
                    <button key={l.id} type="button" className="block w-full text-left px-3 py-2 text-sm hover:bg-muted"
                      onClick={() => setForm((f) => ({ ...f, linked_listing_id: l.id, _linkQuery: "", business_names: String(f.business_names ?? "").trim() ? f.business_names : l.title }))}>
                      {l.title}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      );
    }
    if (PIPE_PAIRS[db]) {
      const pr = PIPE_PAIRS[db];
      const rows: string[] = form[db]?.length ? form[db] : [""];
      const removeRow = (idx: number) => setForm((f) => ({
        ...f, [db]: (f[db] ?? []).filter((_: any, i: number) => i !== idx), [pr.labels]: (f[pr.labels] ?? []).filter((_: any, i: number) => i !== idx),
      }));
      return (
        <div key={db} className="space-y-1.5">
          <Label className="block">{pr.title}</Label>
          {rows.map((v, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex gap-2 items-center">
                <Input aria-label={`${pr.title} ${idx + 1}`} value={v} onChange={(e) => setAt(db, idx, e.target.value.replace(/\|/g, ""))} />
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
    if (db === "booking_links") {
      const links: string[] = form.booking_links ?? [];
      const entries = links.map((l, i) => ({ link: l ?? "", type: (form.booking_link_types ?? [])[i] ?? "", label: (form.booking_link_labels ?? [])[i] ?? "" }));
      return (
        <div key={db} className="lg:col-span-2">
          <BookingRows
            entries={entries}
            onChange={(es) => setForm((f) => ({
              ...f,
              booking_links: es.map((e) => e.link),
              booking_link_types: es.map((e) => e.type),
              booking_link_labels: es.map((e) => e.label),
            }))}
          />
        </div>
      );
    }
    if (db === "end_date") return null;
    if (db === "start_date") {
      return (
        <div key={db} className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label className="block">Start Date</Label><Input type="date" value={form.start_date ?? ""} onChange={(e) => set("start_date", e.target.value)} /></div>
          <div className="space-y-2"><Label className="block">End Date</Label><Input type="date" value={form.end_date ?? ""} onChange={(e) => set("end_date", e.target.value)} /></div>
        </div>
      );
    }
    if (db === "end_time") return null;
    if (db === "start_time") {
      const late = isLateEndTime(form.end_time);
      return (
        <div key={db} className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label className="block">Start Time</Label><Input type="time" value={form.start_time ?? ""} onChange={(e) => set("start_time", e.target.value)} /></div>
          <div className="space-y-2">
            <Label className="block">End Time</Label>
            <Input type="time" disabled={late} value={late ? "" : (form.end_time ?? "")} onChange={(e) => set("end_time", e.target.value)} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={late} onChange={(e) => set("end_time", e.target.checked ? LATE_END_TIME : "")} /> Late</label>
          </div>
        </div>
      );
    }
    if (db === "business_names") return (
      <div key={db} className="space-y-2"><Label className="block">Business Name</Label><Input value={String(form.business_names ?? "").split("\n")[0] ?? ""} onChange={(e) => set("business_names", e.target.value)} /></div>
    );
    if (db === "included" || db === "notes" || db === "price_notes" || db === "dietary_options") {
      const arr = String(form[db] ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
      return (
        <div key={db} className={`space-y-2 ${db === "notes" ? "lg:col-span-2" : ""}`}>
          <Label className="block">{({ included: "What's Included", notes: "Notes", price_notes: "Price Notes", dietary_options: "Dietary Options" } as Record<string, string>)[db]}</Label>
          <IncludedChipsInput value={arr} onChange={(v) => set(db, v.join("\n"))} {...(db === "notes" ? { placeholder: "e.g. Bring your own chair, then press Enter" } : db === "price_notes" ? { placeholder: "e.g. Per person, then press Enter" } : db === "dietary_options" ? { placeholder: "e.g. Vegetarian, then press Enter" } : {})} />
        </div>
      );
    }
    if (db === "time_slots") {
      const rows: string[] = form.time_slots?.length ? form.time_slots : [""];
      const removeRow = (idx: number) => setForm((f) => ({
        ...f,
        time_slots: (f.time_slots ?? []).filter((_: any, i: number) => i !== idx),
        time_slot_labels: (f.time_slot_labels ?? []).filter((_: any, i: number) => i !== idx),
      }));
      return (
        <div key={db} className="space-y-1.5">
          <Label className="block">Time Slots</Label>
          {rows.map((v, idx) => (
            <div key={idx} className={`grid gap-2 items-center ${rows.length > 1 ? "grid-cols-[1fr_1fr_auto]" : "grid-cols-2"}`}>
              <Input aria-label={`Time slot title ${idx + 1}`} placeholder="Title" value={(form.time_slot_labels ?? [])[idx] ?? ""} onChange={(e) => setAt("time_slot_labels", idx, e.target.value)} />
              <Input aria-label={`Time slot time ${idx + 1}`} placeholder="e.g. 18:00" value={v} onChange={(e) => setAt("time_slots", idx, e.target.value)} />
              {rows.length > 1 && (
                <Button type="button" variant="ghost" size="icon" aria-label="Remove" className={removeBtn} onClick={() => removeRow(idx)}>
                  <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                </Button>
              )}
            </div>
          ))}
          <Button type="button" size="sm" className="h-7 px-2.5 text-xs" onClick={() => set("time_slots", [...rows, ""])}><Plus className="h-3 w-3" /> Add</Button>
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
    const label = c.csv === "tag" ? "Tags" : db === "date" ? "Date Text" : nice(c.csv);
    if (c.kind === "bool") return (
      <div key={db} className="flex items-center gap-2 pt-6">
        <Switch id={id} checked={!!form[db]} onCheckedChange={(v) => set(db, v)} />
        <Label htmlFor={id} className="cursor-pointer font-normal">{label}</Label>
      </div>
    );
    const wide = c.kind === "list" || LONG.has(db);
    return (
      <div key={db} className={`space-y-2 ${LONG.has(db) ? "lg:col-span-2" : ""}`}>
        {db !== "description" && <Label htmlFor={id} className="block">{label}</Label>}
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
          {GROUPS.map((g, gi) => (
            <Fragment key={gi}>
              {g.title && <p className={heading}>{g.title}</p>}
              {g.title === "Images" && (<>
          <div className={ADMIN_IMAGE_GRID}>
            {IMAGE_SLOT_KEYS.map((key) => {
              const slot = eventImageSlot(key);
              return <ImageSlotField key={key} slot={slot} value={form[slot.field] ?? ""} onChange={(url) => set(slot.field, url)} />;
            })}
          </div>
          <GalleryUpload
            folder="occasions"
            value={(form.gallery_images ?? []).join("\n")}
            onChange={(value) => set("gallery_images", value.split("\n").map((u) => u.trim()).filter(Boolean))}
          />
              </>)}
              <div className="grid gap-3 lg:grid-cols-2 items-start">
                {g.cols.map(field)}
              </div>
            </Fragment>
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
