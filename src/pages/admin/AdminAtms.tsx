import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import AdminSearchBar from "@/components/admin/AdminSearchBar";
import { Plus, Pencil, Trash2, Download, Upload, FileSpreadsheet, Image as ImageIcon, X } from "lucide-react";
import { toast } from "sonner";
import { ATM_FIELDS, downloadAtmCsv, planAtmImport, validateAtm, type Atm, type AtmPayload, type AtmImport } from "@/lib/atmCsv";
import { atmBankImageStoragePath, bankImageKey, findBankImage, uniqueBankNames, type AtmBankImage } from "@/lib/atmBankImages";

const labels: Record<typeof ATM_FIELDS[number], string> = { bank: "Bank", atm_name: "ATM Name", host_listing: "Host Listing", address: "Address", area: "Area", google_place_id: "Google Place ID", google_maps_link: "Google Maps Link" };
const empty = { id: "", bank: "", atm_name: "", host_listing: "", address: "", area: "", google_place_id: "", google_maps_link: "", is_active: false };
type Form = typeof empty;

async function fetchAtms(): Promise<Atm[]> {
  const rows: Atm[] = [];
  // Read until empty, rather than assuming the project's response cap is 1,000.
  for (let offset = 0; ; ) {
    const { data, error } = await supabase.from("atms").select("*").order("is_active").order("atm_name").order("id").range(offset, offset + 999);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data); offset += data.length;
  }
}

async function fetchAtmBanks() {
  const rows: { bank: string }[] = [];
  for (let offset = 0; ; ) {
    const { data, error } = await supabase.from("atms").select("bank").order("bank").order("id").range(offset, offset + 999);
    if (error) throw error;
    if (!data?.length) break;
    rows.push(...data);
    offset += data.length;
  }
  return uniqueBankNames(rows);
}

export default function AdminAtms() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const fileRef = useRef<HTMLInputElement>(null);
  const bankFileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [bankBusy, setBankBusy] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [csv, setCsv] = useState<{ name: string; text: string; plan: AtmImport[] } | null>(null);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-atms"] });
    void qc.invalidateQueries({ queryKey: ["admin-atm-banks"] });
    void qc.invalidateQueries({ queryKey: ["admin-atm-bank-images"] });
  };
  const banksQuery = useQuery({ queryKey: ["admin-atm-banks"], queryFn: fetchAtmBanks });
  const bankImagesQuery = useQuery({
    queryKey: ["admin-atm-bank-images"],
    queryFn: async (): Promise<AtmBankImage[]> => {
      const { data, error } = await supabase.from("atm_bank_images").select("*").order("bank");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-atms", search, page],
    queryFn: async () => {
      let request = supabase.from("atms").select("*", { count: "exact" });
      const term = search.trim().replace(/[,%()]/g, " ");
      if (term) request = request.or(ATM_FIELDS.map(field => `${field}.ilike.%${term}%`).join(","));
      const start = (page - 1) * 25;
      const rows: Atm[] = [];
      let count = 0;
      while (rows.length < 25) {
        const { data, error, count: total } = await request.order("is_active").order("atm_name").order("id").range(start + rows.length, start + 24);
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
      const payload: AtmPayload = { bank: value.bank.trim(), atm_name: value.atm_name.trim() };
      for (const field of ATM_FIELDS) {
        if (field !== "bank" && field !== "atm_name") payload[field] = value[field].trim() || null;
      }
      payload.is_active = value.is_active;
      validateAtm(payload);
      const { data: saved, error } = value.id
        ? await supabase.from("atms").update(payload).eq("id", value.id).select("id").single()
        : await supabase.from("atms").insert(payload).select("id").single();
      if (error || !saved) throw error || new Error("ATM could not be saved.");
    },
    onSuccess: () => { toast.success("ATM saved"); setForm(null); void refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const toggle = useMutation({
    mutationFn: async (atm: Atm) => {
      const { error } = await supabase.from("atms").update({ is_active: !atm.is_active }).eq("id", atm.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { void refresh(); }, onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (atm: Atm) => {
      const { error } = await supabase.from("atms").delete().eq("id", atm.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => { toast.success("ATM deleted"); void refresh(); }, onError: (error) => toast.error(error.message),
  });
  const importing = useMutation({
    mutationFn: async () => {
      if (!csv) return;
      const plan = planAtmImport(csv.text, await fetchAtms());
      const outcome = { created: 0, updated: 0, errors: [] as string[] };
      for (const item of plan) {
        const { error } = item.id
          ? await supabase.from("atms").update(item.payload).eq("id", item.id).select("id").single()
          : await supabase.from("atms").insert(item.payload).select("id").single();
        if (error) outcome.errors.push(`Row ${item.row}: ${error.message}`);
        else if (item.id) outcome.updated++; else outcome.created++;
      }
      return outcome;
    },
    onSuccess: (outcome) => {
      if (!outcome) return;
      setResult(outcome); setCsv(null); void refresh();
      if (outcome.errors.length) toast.error("Some ATMs could not be imported. See the results below.");
      else toast.success("ATM import complete");
    }, onError: (error) => toast.error(error.message),
  });
  const exporting = useMutation({
    mutationFn: fetchAtms,
    onSuccess: (rows) => downloadAtmCsv(rows, "ATMs_MASTERSHEET.csv"),
    onError: (error) => toast.error(error.message),
  });
  const selectCsv = async (file?: File) => {
    if (!file) return;
    setReading(true); setResult(null);
    try {
      const text = await file.text();
      setCsv({ name: file.name, text, plan: planAtmImport(text, await fetchAtms()) });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not read the CSV."); }
    finally { setReading(false); if (fileRef.current) fileRef.current.value = ""; }
  };
  const uploadBankImage = async (bank: string, file?: File) => {
    if (!file) return;
    const key = bankImageKey(bank);
    const previous = findBankImage(bank, bankImagesQuery.data ?? []);
    let path: string | null = null;
    let saved = false;
    setBankBusy(key);
    try {
      if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
      const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const slug = key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "bank";
      path = `atm-bank-images/${slug}-${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("listing-images").upload(path, file, { contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: url } = supabase.storage.from("listing-images").getPublicUrl(path);
      const { error: saveError } = await supabase.from("atm_bank_images").upsert({ bank: previous?.bank ?? bank, image_url: url.publicUrl }, { onConflict: "bank" }).select("bank").single();
      if (saveError) throw saveError;
      saved = true;
      toast.success(`${bank} image saved`);
      await qc.invalidateQueries({ queryKey: ["admin-atm-bank-images"] });
      const previousPath = atmBankImageStoragePath(previous?.image_url);
      if (previousPath && previousPath !== path) await supabase.storage.from("listing-images").remove([previousPath]);
    } catch (error) {
      if (path && !saved) await supabase.storage.from("listing-images").remove([path]);
      toast.error(error instanceof Error ? error.message : "The bank image could not be saved.");
    } finally {
      setBankBusy(null);
      const input = bankFileRefs.current[key];
      if (input) input.value = "";
    }
  };
  const removeBankImage = async (bank: string) => {
    const image = findBankImage(bank, bankImagesQuery.data ?? []);
    if (!image) return;
    const key = bankImageKey(bank);
    setBankBusy(key);
    try {
      const { error } = await supabase.from("atm_bank_images").delete().eq("bank", image.bank).select("bank").single();
      if (error) throw error;
      toast.success(`${bank} image removed`);
      await qc.invalidateQueries({ queryKey: ["admin-atm-bank-images"] });
      const path = atmBankImageStoragePath(image.image_url);
      if (path) await supabase.storage.from("listing-images").remove([path]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The bank image could not be removed.");
    } finally { setBankBusy(null); }
  };
  const changePage = (next: number) => setParams(previous => { const value = new URLSearchParams(previous); value.set("page", String(next)); return value; });

  return <div>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h1 className="font-heading text-2xl lg:text-3xl font-[550] text-foreground">ATMs</h1>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="gap-2" onClick={() => downloadAtmCsv([], "ATMs_TEMPLATE.csv")}><FileSpreadsheet className="h-4 w-4" />Download Template</Button>
        <Button className="gap-2" disabled={exporting.isPending || isLoading || isError} onClick={() => exporting.mutate()}><Download className="h-4 w-4" />{exporting.isPending ? "Exporting..." : "Export CSV"}</Button>
        <Button className="gap-2" disabled={reading || importing.isPending} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />{reading ? "Reading CSV..." : "Import CSV"}</Button>
        <Button className="gap-2" onClick={() => setForm({ ...empty })}><Plus className="h-4 w-4" />Add ATM</Button>
      </div>
    </div>
    <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" aria-label="Import ATMs CSV" onChange={e => void selectCsv(e.target.files?.[0])} />
    {result && <div role="status" className="mb-4 rounded-xl border border-border bg-card p-4 text-sm"><p>{result.created} ATMs created, {result.updated} ATMs updated.</p>{result.errors.map((error, i) => <p key={i} className="mt-2 text-destructive">{error}</p>)}</div>}
    <section aria-labelledby="atm-bank-images-heading" className="mb-5 overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-primary-tint px-5 py-4">
        <h2 id="atm-bank-images-heading" className="font-heading text-lg font-bold text-foreground">Bank Images</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">Upload one image per bank. Every ATM below uses the image for its bank.</p>
      </div>
      <div className="p-4">
        {banksQuery.isLoading || bankImagesQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading bank images...</p> : banksQuery.isError || bankImagesQuery.isError ? <p className="text-sm text-destructive">Bank images could not be loaded. Please refresh and try again.</p> : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(banksQuery.data ?? []).map(bank => {
            const key = bankImageKey(bank);
            const image = findBankImage(bank, bankImagesQuery.data ?? []);
            const working = bankBusy === key;
            return <div key={key} data-testid={`bank-image-${key}`} className="flex items-center gap-3 rounded-xl border border-border p-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-white">
                {image ? <img src={image.image_url} alt={`${bank} bank image`} className="h-full w-full object-contain p-1" /> : <ImageIcon className="h-5 w-5 text-muted-foreground" aria-label={`No image for ${bank}`} />}
              </div>
              <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{bank}</p>
              <input ref={element => { bankFileRefs.current[key] = element; }} type="file" accept="image/*" className="hidden" aria-label={`Image file for ${bank}`} onChange={event => void uploadBankImage(bank, event.target.files?.[0])} />
              <Button type="button" className="h-7 gap-1 px-2.5 text-xs" disabled={bankBusy !== null} aria-label={`${image ? "Replace" : "Upload"} image for ${bank}`} onClick={() => bankFileRefs.current[key]?.click()}><Upload className="h-3 w-3" />{working ? "Saving" : image ? "Replace" : "Upload"}</Button>
              {image && <button type="button" aria-label={`Remove image for ${bank}`} disabled={bankBusy !== null} onClick={() => void removeBankImage(bank)} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50"><X size={14} strokeWidth={2.5} /></button>}
            </div>;
          })}
          {!banksQuery.data?.length && <p className="text-sm text-muted-foreground">Add an ATM first to create its bank image slot.</p>}
        </div>}
      </div>
    </section>
    <AdminSearchBar value={search} onChange={value => setParams(previous => { const next = new URLSearchParams(previous); if (value) next.set("search", value); else next.delete("search"); next.delete("page"); return next; }, { replace: true })} placeholder="Search ATMs..." />
    {isLoading ? <p className="text-muted-foreground">Loading ATMs...</p> : isError ? <p className="text-destructive">ATMs could not be loaded. Please refresh and try again.</p> : <>
      <p className="mb-3 text-sm text-muted-foreground">{data?.count ?? 0} ATMs</p>
      <div className="bg-card border border-border rounded-xl overflow-x-auto">
        <table className="w-full text-sm min-w-[960px]">
          <thead className="bg-muted"><tr>{["Image", "ATM Name", "Bank", "Host Listing", "Address", "Area", "Active", "Actions"].map(label => <th key={label} className="text-left p-3 text-[15px] font-bold text-foreground">{label}</th>)}</tr></thead>
          <tbody>{data?.rows.map(atm => {
            const image = findBankImage(atm.bank, bankImagesQuery.data ?? []);
            return <tr key={atm.id} className="border-t border-border">
              <td className="p-3"><div className="grid h-11 w-11 place-items-center overflow-hidden rounded-lg border border-border bg-white">{image ? <img data-testid={`atm-image-${atm.id}`} src={image.image_url} alt={`${atm.bank} bank image`} className="h-full w-full object-contain p-1" /> : <ImageIcon className="h-4 w-4 text-muted-foreground" aria-label={`No image for ${atm.bank}`} />}</div></td>
              <td className="p-3 font-medium text-foreground">{atm.atm_name}</td><td className="p-3">{atm.bank}</td><td className="p-3">{atm.host_listing || "—"}</td><td className="p-3">{atm.address || "—"}</td><td className="p-3">{atm.area || "—"}</td>
              <td className="p-3"><Switch checked={atm.is_active} disabled={toggle.isPending || importing.isPending} aria-label={`Active ${atm.atm_name}`} onCheckedChange={() => toggle.mutate(atm)} /></td>
              <td className="p-3"><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Edit ${atm.atm_name}`} onClick={() => setForm({ ...empty, ...atm, ...Object.fromEntries(ATM_FIELDS.map(field => [field, atm[field] || ""])) } as Form)}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" disabled={remove.isPending} aria-label={`Delete ${atm.atm_name}`} onClick={() => { if (confirm(`Delete ${atm.atm_name}?`)) remove.mutate(atm); }}><Trash2 className="h-4 w-4" /></Button></div></td>
            </tr>;
          })}{!data?.rows.length && <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">{search ? "No ATMs match your search." : "No ATMs yet."}</td></tr>}</tbody>
        </table>
      </div>
      {(data?.count ?? 0) > 25 && <div className="flex items-center justify-end gap-3 mt-4"><Button variant="outline" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</Button><span className="text-sm">Page {page} of {Math.ceil((data?.count ?? 0) / 25)}</span><Button variant="outline" disabled={page * 25 >= (data?.count ?? 0)} onClick={() => changePage(page + 1)}>Next</Button></div>}
    </>}
    <Dialog open={!!form} onOpenChange={open => { if (!open && !save.isPending) setForm(null); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{form?.id ? "Edit ATM" : "Add ATM"}</DialogTitle></DialogHeader>
        {form && <form id="atm-form" onSubmit={e => { e.preventDefault(); save.mutate(form); }} className="space-y-4">
          {ATM_FIELDS.map(field => <div key={field} className="space-y-1.5"><Label htmlFor={`atm-${field}`}>{labels[field]}{field === "bank" || field === "atm_name" ? " *" : ""}</Label><Input id={`atm-${field}`} className="h-12 rounded-xl" required={field === "bank" || field === "atm_name"} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} /></div>)}
          <div className="flex items-center justify-between"><Label htmlFor="atm-active">Active</Label><Switch id="atm-active" checked={form.is_active} onCheckedChange={value => setForm({ ...form, is_active: value })} /></div>
        </form>}
        <DialogFooter><Button variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Cancel</Button><Button type="submit" form="atm-form" disabled={save.isPending}>{save.isPending ? "Saving..." : "Save ATM"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={!!csv} onOpenChange={open => { if (!open && !importing.isPending) setCsv(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Import ATMs</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm"><p className="break-all font-medium">{csv?.name}</p><p>{csv?.plan.filter(item => !item.id).length ?? 0} new ATMs. {csv?.plan.filter(item => item.id).length ?? 0} existing ATMs to update.</p><p className="text-muted-foreground">Matches use the exported ID, or ATM name when ID is blank. ATMs missing from the file will not be deleted. Blank optional cells clear those fields; omitted columns leave them unchanged. New ATMs default to inactive when is_active is omitted.</p><div className="max-h-64 overflow-y-auto divide-y divide-border">{csv?.plan.map(item => <div key={item.row} className="flex items-center justify-between gap-3 py-2"><span>{item.payload.atm_name}</span><span className="text-muted-foreground">{item.id ? "Update" : "New"}</span></div>)}</div></div>
        <DialogFooter><Button variant="outline" disabled={importing.isPending} onClick={() => setCsv(null)}>Cancel</Button><Button disabled={importing.isPending} onClick={() => importing.mutate()}>{importing.isPending ? "Importing..." : "Confirm Import"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}