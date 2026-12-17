import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import AdminSearchBar from "@/components/admin/AdminSearchBar";
import ImageSlotField from "@/components/admin/ImageSlotField";
import { FUEL_STATION_IMAGE_SLOT } from "@/lib/fuelStationImage";
import { Plus, Pencil, Trash2, Download, Upload, FileSpreadsheet, Fuel } from "lucide-react";
import { toast } from "sonner";
import {
  FUEL_DEFAULT_BRAND, FUEL_NUMBER_FIELDS, FUEL_TEXT_FIELDS, downloadFuelStationCsv, fuelBrand, parseFuelNumber, planFuelStationImport, validateFuelStation,
  type FuelStation, type FuelStationImport, type FuelStationPayload,
} from "@/lib/fuelStationCsv";

type TextField = typeof FUEL_TEXT_FIELDS[number];
type NumberField = typeof FUEL_NUMBER_FIELDS[number];
const FORM_FIELDS: { field: TextField | NumberField; label: string; number?: boolean }[] = [
  { field: "title", label: "Title" },
  { field: "brand", label: "Brand" },
  { field: "type", label: "Type" },
  { field: "area", label: "Area" },
  { field: "location", label: "Location" },
  { field: "distance_from_hoedspruit_km", label: "Distance From Hoedspruit (km)", number: true },
  { field: "phone", label: "Phone" },
  { field: "google_rating", label: "Google Rating", number: true },
  { field: "google_reviews_count", label: "Google Reviews Count", number: true },
  { field: "google_place_id", label: "Google Place ID" },
  { field: "google_maps_link", label: "Google Maps Link" },
  { field: "google_status", label: "Google Status" },
];
const SEARCH_FIELDS = ["title", "brand", "type", "area", "location", "phone", "google_status"] as const;
const empty = { id: "", title: "", brand: "", type: "", area: "", location: "", distance_from_hoedspruit_km: "", phone: "", convenience_shop: "unknown", google_rating: "", google_reviews_count: "", google_place_id: "", google_maps_link: "", google_status: "", is_active: false, image_url: "" };
type Form = typeof empty;
const PAGE = 25;

const toForm = (station: FuelStation): Form => ({
  ...empty,
  id: station.id,
  ...Object.fromEntries(FORM_FIELDS.map(({ field }) => [field, station[field] === null || station[field] === undefined ? "" : String(station[field])])),
  convenience_shop: station.convenience_shop === null ? "unknown" : station.convenience_shop ? "yes" : "no",
  is_active: station.is_active,
  image_url: station.image_url ?? "",
});

const ordered = <T extends { order: (column: string, options?: { nullsFirst?: boolean }) => T }>(request: T) =>
  request.order("distance_from_hoedspruit_km", { nullsFirst: false }).order("title").order("id");

async function fetchFuelStations(): Promise<FuelStation[]> {
  const rows: FuelStation[] = [];
  // Read until empty, rather than assuming the project's response cap is 1,000.
  for (let offset = 0; ; ) {
    const { data, error } = await ordered(supabase.from("fuel_stations").select("*")).range(offset, offset + 999);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data); offset += data.length;
  }
}

export default function AdminFuelStations() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [csv, setCsv] = useState<{ name: string; text: string; plan: FuelStationImport[] } | null>(null);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-fuel-stations"] });
    void qc.invalidateQueries({ queryKey: ["active-fuel-stations"] });
    void qc.invalidateQueries({ queryKey: ["active-fuel-station-count"] });
  };
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-fuel-stations", search, page],
    queryFn: async () => {
      let request = supabase.from("fuel_stations").select("*", { count: "exact" });
      const term = search.trim().replace(/[,%()]/g, " ");
      if (term) request = request.or(SEARCH_FIELDS.map(field => `${field}.ilike.%${term}%`).join(","));
      const start = (page - 1) * PAGE;
      const rows: FuelStation[] = [];
      let count = 0;
      while (rows.length < PAGE) {
        const { data, error, count: total } = await ordered(request).range(start + rows.length, start + PAGE - 1);
        if (error) throw error;
        count = total ?? 0;
        if (!data?.length) break;
        rows.push(...data);
        if (start + rows.length >= count) break;
      }
      return { rows, count };
    },
  });
  const save = useMutation({
    mutationFn: async (value: Form) => {
      const payload: FuelStationPayload = { title: value.title.trim(), brand: fuelBrand(value.brand) };
      for (const field of FUEL_TEXT_FIELDS) if (field !== "title" && field !== "brand") payload[field] = value[field].trim() || null;
      for (const field of FUEL_NUMBER_FIELDS) payload[field] = parseFuelNumber(field, value[field]);
      payload.convenience_shop = value.convenience_shop === "unknown" ? null : value.convenience_shop === "yes";
      payload.is_active = value.is_active;
      payload.image_url = value.image_url.trim() || null;
      validateFuelStation(payload);
      const { data: saved, error } = value.id
        ? await supabase.from("fuel_stations").update(payload).eq("id", value.id).select("id").single()
        : await supabase.from("fuel_stations").insert(payload).select("id").single();
      if (error || !saved) throw error || new Error("Fuel station could not be saved.");
    },
    onSuccess: () => { toast.success("Fuel station saved"); setForm(null); refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const toggle = useMutation({
    mutationFn: async (station: FuelStation) => {
      const { error } = await supabase.from("fuel_stations").update({ is_active: !station.is_active }).eq("id", station.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: refresh, onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (station: FuelStation) => {
      const { error } = await supabase.from("fuel_stations").delete().eq("id", station.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Fuel station deleted"); refresh(); }, onError: (error) => toast.error(error.message),
  });
  const importing = useMutation({
    mutationFn: async () => {
      if (!csv) return;
      const plan = planFuelStationImport(csv.text, await fetchFuelStations());
      const outcome = { created: 0, updated: 0, errors: [] as string[] };
      for (const item of plan) {
        const { error } = item.id
          ? await supabase.from("fuel_stations").update(item.payload).eq("id", item.id).select("id").single()
          : await supabase.from("fuel_stations").insert(item.payload).select("id").single();
        if (error) outcome.errors.push(`Row ${item.row}: ${error.message}`);
        else if (item.id) outcome.updated++; else outcome.created++;
      }
      return outcome;
    },
    onSuccess: (outcome) => {
      if (!outcome) return;
      setResult(outcome); setCsv(null); refresh();
      if (outcome.errors.length) toast.error("Some fuel stations could not be imported. See the results below.");
      else toast.success("Fuel station import complete");
    }, onError: (error) => toast.error(error.message),
  });
  const exporting = useMutation({
    mutationFn: fetchFuelStations,
    onSuccess: (rows) => downloadFuelStationCsv(rows, "Fuel_Stations_MASTERSHEET.csv"),
    onError: (error) => toast.error(error.message),
  });
  const selectCsv = async (file?: File) => {
    if (!file) return;
    setReading(true); setResult(null);
    try {
      const text = await file.text();
      setCsv({ name: file.name, text, plan: planFuelStationImport(text, await fetchFuelStations()) });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not read the CSV."); }
    finally { setReading(false); if (fileRef.current) fileRef.current.value = ""; }
  };
  const changePage = (next: number) => setParams(previous => { const value = new URLSearchParams(previous); value.set("page", String(next)); return value; });
  const total = data?.count ?? 0;

  return <div>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h1 className="font-heading text-2xl lg:text-3xl font-[550] text-foreground">Fuel Stations</h1>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="gap-2" onClick={() => downloadFuelStationCsv([], "Fuel_Stations_TEMPLATE.csv")}><FileSpreadsheet className="h-4 w-4" />Download Template</Button>
        <Button className="gap-2" disabled={exporting.isPending || isLoading || isError} onClick={() => exporting.mutate()}><Download className="h-4 w-4" />{exporting.isPending ? "Exporting..." : "Export CSV"}</Button>
        <Button className="gap-2" disabled={reading || importing.isPending} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />{reading ? "Reading CSV..." : "Import CSV"}</Button>
        <Button className="gap-2" onClick={() => setForm({ ...empty })}><Plus className="h-4 w-4" />Add Fuel Station</Button>
      </div>
    </div>
    <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" aria-label="Import Fuel Stations CSV" onChange={e => void selectCsv(e.target.files?.[0])} />
    {result && <div role="status" className="mb-4 rounded-xl border border-border bg-card p-4 text-sm"><p>{result.created} fuel stations created, {result.updated} fuel stations updated.</p>{result.errors.map((error, i) => <p key={i} className="mt-2 text-destructive">{error}</p>)}</div>}
    <AdminSearchBar value={search} onChange={value => setParams(previous => { const next = new URLSearchParams(previous); if (value) next.set("search", value); else next.delete("search"); next.delete("page"); return next; }, { replace: true })} placeholder="Search fuel stations..." />
    {isLoading ? <p className="text-muted-foreground">Loading fuel stations...</p> : isError ? <p className="text-destructive">Fuel stations could not be loaded. Please refresh and try again.</p> : <>
      <p className="mb-3 text-sm text-muted-foreground">{total} {total === 1 ? "Fuel Station" : "Fuel Stations"}</p>
      <div className="bg-card border border-border rounded-xl overflow-x-auto">
        <table className="w-full text-sm min-w-[1100px]">
          <thead className="bg-muted"><tr>{["Image", "Title", "Brand", "Type", "Area", "Location", "Distance", "Phone", "Rating", "Active", "Actions"].map(label => <th key={label} className="text-left p-3 text-[15px] font-bold text-foreground">{label}</th>)}</tr></thead>
          <tbody>{data?.rows.map(station => <tr key={station.id} className="border-t border-border">
            <td className="p-3"><button type="button" aria-label={`Edit image for ${station.title}`} onClick={() => setForm(toForm(station))} className="flex items-center justify-center overflow-hidden rounded-xl border border-border bg-primary-tint" style={{ width: 48, aspectRatio: String(FUEL_STATION_IMAGE_SLOT.aspect) }}>
              {station.image_url ? <img src={station.image_url} alt="" className="h-full w-full object-cover" /> : <Fuel size={20} strokeWidth={1.8} className="text-foreground" />}
            </button></td>
            <td className="p-3 font-medium text-foreground">{station.title}</td><td className="p-3">{station.brand}</td><td className="p-3">{station.type || "—"}</td><td className="p-3">{station.area || "—"}</td><td className="p-3">{station.location || "—"}</td>
            <td className="p-3 whitespace-nowrap">{station.distance_from_hoedspruit_km === null ? "—" : `${station.distance_from_hoedspruit_km} km`}</td>
            <td className="p-3 whitespace-nowrap">{station.phone || "—"}</td>
            <td className="p-3 whitespace-nowrap">{station.google_rating === null ? "—" : `${station.google_rating}${station.google_reviews_count === null ? "" : ` (${station.google_reviews_count})`}`}</td>
            <td className="p-3"><Switch checked={station.is_active} disabled={toggle.isPending || importing.isPending} aria-label={`Active ${station.title}`} onCheckedChange={() => toggle.mutate(station)} /></td>
            <td className="p-3"><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Edit ${station.title}`} onClick={() => setForm(toForm(station))}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" disabled={remove.isPending} aria-label={`Delete ${station.title}`} onClick={() => { if (confirm(`Delete ${station.title}?`)) remove.mutate(station); }}><Trash2 className="h-4 w-4" /></Button></div></td>
          </tr>)}{!data?.rows.length && <tr><td colSpan={11} className="p-8 text-center text-muted-foreground">{search ? "No fuel stations match your search." : "No fuel stations yet."}</td></tr>}</tbody>
        </table>
      </div>
      {total > PAGE && <div className="flex items-center justify-end gap-3 mt-4"><Button variant="outline" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</Button><span className="text-sm">Page {page} of {Math.ceil(total / PAGE)}</span><Button variant="outline" disabled={page * PAGE >= total} onClick={() => changePage(page + 1)}>Next</Button></div>}
    </>}
    <Dialog open={!!form} onOpenChange={open => { if (!open && !save.isPending) setForm(null); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{form?.id ? "Edit Fuel Station" : "Add Fuel Station"}</DialogTitle></DialogHeader>
        {form && <form id="fuel-station-form" onSubmit={e => { e.preventDefault(); save.mutate(form); }} className="space-y-4">
          <ImageSlotField slot={FUEL_STATION_IMAGE_SLOT} value={form.image_url} onChange={url => setForm({ ...form, image_url: url })} asField />
          <p className="text-xs text-muted-foreground">Crop to 12:17 to match the 72 × 102px picture on mobile. Save Fuel Station to apply the image. CSV imports leave this image unchanged.</p>
          {FORM_FIELDS.map(({ field, label, number }) => <div key={field} className="space-y-1.5">
            <Label htmlFor={`fuel-${field}`}>{label}{field === "title" ? " *" : ""}</Label>
            <Input id={`fuel-${field}`} className="h-12 rounded-xl" required={field === "title"} inputMode={number ? "decimal" : undefined} placeholder={field === "brand" ? FUEL_DEFAULT_BRAND : undefined} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} />
            {field === "brand" && <p className="text-xs text-muted-foreground">Leave blank to save as {FUEL_DEFAULT_BRAND}.</p>}
          </div>)}
          <div className="space-y-1.5"><Label htmlFor="fuel-convenience_shop">Convenience Shop</Label>
            <Select value={form.convenience_shop} onValueChange={value => setForm({ ...form, convenience_shop: value })}>
              <SelectTrigger id="fuel-convenience_shop" className="h-12 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="unknown">Unknown</SelectItem><SelectItem value="yes">Yes</SelectItem><SelectItem value="no">No</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between"><Label htmlFor="fuel-active">Active</Label><Switch id="fuel-active" checked={form.is_active} onCheckedChange={value => setForm({ ...form, is_active: value })} /></div>
        </form>}
        <DialogFooter><Button variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Cancel</Button><Button type="submit" form="fuel-station-form" disabled={save.isPending}>{save.isPending ? "Saving..." : "Save Fuel Station"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={!!csv} onOpenChange={open => { if (!open && !importing.isPending) setCsv(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Import Fuel Stations</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm"><p className="break-all font-medium">{csv?.name}</p><p>{csv?.plan.filter(item => !item.id).length ?? 0} new fuel stations. {csv?.plan.filter(item => item.id).length ?? 0} existing fuel stations to update.</p><p className="text-muted-foreground">Matches use the exported ID, or the title when ID is blank. Fuel stations missing from the file will not be deleted. A blank brand is saved as {FUEL_DEFAULT_BRAND}. Other blank cells clear those fields; omitted columns leave them unchanged. New fuel stations default to inactive when is_active is omitted.</p><div className="max-h-64 overflow-y-auto divide-y divide-border">{csv?.plan.map(item => <div key={item.row} className="flex items-center justify-between gap-3 py-2"><span>{item.payload.title}</span><span className="text-muted-foreground">{item.id ? "Update" : "New"}</span></div>)}</div></div>
        <DialogFooter><Button variant="outline" disabled={importing.isPending} onClick={() => setCsv(null)}>Cancel</Button><Button disabled={importing.isPending} onClick={() => importing.mutate()}>{importing.isPending ? "Importing..." : "Confirm Import"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
