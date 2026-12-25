import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Download, Image as ImageIcon, Pencil, Plus, Trash2, Upload } from "lucide-react";
import AdminSearchBar, { matchesSearch } from "@/components/admin/AdminSearchBar";
import OccasionImagesDialog from "@/components/admin/OccasionImagesDialog";
import OccasionEditDialog from "@/components/admin/OccasionEditDialog";
import { occasionFromCsvRow, occasionsToCsv, parseCsvText } from "@/lib/occasionsCsv";
import { isOccasionActive, isPastOccasion } from "@/lib/occasionVisibility";
import { matchListingIdByTitle } from "@/lib/occasionDetail";
import type { Tables } from "@/integrations/supabase/types";

type Occasion = Tables<"occasions">;
type OccasionTab = "upcoming" | "past";

const AdminOccasions = () => {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null);
  const [imagesOccasion, setImagesOccasion] = useState<Occasion | null>(null);
  const [editing, setEditing] = useState<Occasion | "new" | null>(null);
  const tab: OccasionTab = location.pathname.endsWith("/past") ? "past" : "upcoming";
  const setTab = (next: OccasionTab) =>
    navigate(next === "past" ? "/admin/occasions/past" : "/admin/occasions/upcoming");

  const { data: occasions = [], isLoading, error } = useQuery({
    queryKey: ["admin-occasions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("occasions").select("*").order("start_date", { ascending: true, nullsFirst: false }).order("title");
      if (error) throw error;
      return data as Occasion[];
    },
  });

  // Open an exact occasion from ?edit= once the full admin list has loaded.
  useEffect(() => {
    const editId = searchParams.get("edit");
    if (!editId || isLoading) return;
    const occasion = occasions.find((item) => item.id === editId);
    if (occasion) setEditing(occasion);
    const next = new URLSearchParams(searchParams);
    next.delete("edit");
    setSearchParams(next, { replace: true });
  }, [occasions, isLoading, searchParams, setSearchParams]);

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Occasion> }) => {
      const { error } = await supabase.from("occasions").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-occasions"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("occasions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-occasions"] }); toast.success("Occasion deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const importCsv = useMutation({
    mutationFn: async (text: string) => {
      const rows = parseCsvText(text);
      const byTitle = new Map(occasions.map((o) => [o.title.trim().toLowerCase(), o.id]));
      const listingByTitle = new Map<string, string>();
      for (let from = 0; ; from += 1000) {
        const { data: batch, error: listErr } = await supabase
          .from("listings")
          .select("id, title")
          .order("id")
          .range(from, from + 999);
        if (listErr) throw listErr;
        (batch ?? []).forEach((l) => {
          if (l.title) listingByTitle.set(l.title.trim().toLowerCase(), l.id);
        });
        if (!batch || batch.length < 1000) break;
      }
      let created = 0, updated = 0;
      const errors: string[] = [];
      for (const [i, row] of rows.entries()) {
        const line = i + 2;
        const { payload, errors: rowErrors } = occasionFromCsvRow(row);
        const title = String(payload.title ?? "").trim();
        if (!title) { errors.push(`Row ${line}: missing title`); continue; }
        rowErrors.forEach((e) => errors.push(`Row ${line} (${title}): ${e}`));
        if (isPastOccasion(payload)) payload.is_active = false;
        payload.linked_listing_id = matchListingIdByTitle(
          typeof payload.linked_listing === "string" ? payload.linked_listing : null,
          listingByTitle,
        );
        const id = byTitle.get(title.toLowerCase());
        const { error } = id
          ? await supabase.from("occasions").update(payload as any).eq("id", id)
          : await supabase.from("occasions").insert(payload as any);
        if (error) { errors.push(`Row ${line} (${title}): ${error.message}`); continue; }
        if (id) updated++; else created++;
      }
      return { created, updated, errors };
    },
    onSuccess: (r) => {
      setResult(r);
      qc.invalidateQueries({ queryKey: ["admin-occasions"] });
      toast.success(`Import done: ${r.created} added, ${r.updated} updated`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    importCsv.mutate(await file.text());
    e.target.value = "";
  };

  const exportCsv = () => {
    const records = occasions.map((occasion) => ({
      ...occasion,
      is_active: isOccasionActive(occasion),
    }));
    const blob = new Blob([occasionsToCsv(records)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `occasions_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const upcomingCount = occasions.filter((occasion) => !isPastOccasion(occasion)).length;
  const pastCount = occasions.length - upcomingCount;
  const inTab = occasions.filter((occasion) =>
    tab === "past" ? isPastOccasion(occasion) : !isPastOccasion(occasion),
  );
  const visible = inTab.filter((o) => matchesSearch(search, o.title, o.occasion, o.location, o.linked_listing));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">Occasions</h1>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
          <Button className="gap-2" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add Occasion
          </Button>
          <Button className="gap-2" onClick={exportCsv} disabled={!occasions.length}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button className="gap-2" onClick={() => fileRef.current?.click()} disabled={importCsv.isPending}>
            <Upload className="h-4 w-4" /> {importCsv.isPending ? "Importing..." : "Import CSV"}
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{"\n"}</p>

      {result && result.errors.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4 text-sm">
          <p className="font-semibold mb-2">{result.errors.length} issue(s) in the last import</p>
          <ul className="list-disc pl-5 space-y-1">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(["upcoming", "past"] as const).map((option) => (
          <button
            key={option}
            onClick={() => setTab(option)}
            className={`px-4 h-9 rounded-full text-sm font-medium border transition-colors ${
              tab === option
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border hover:border-primary"
            }`}
          >
            {option === "upcoming" ? `Active Occasions (${upcomingCount})` : `Past Occasions (${pastCount})`}
          </button>
        ))}
      </div>

      <AdminSearchBar
        value={search}
        onChange={setSearch}
        placeholder={tab === "upcoming" ? "Search upcoming occasions..." : "Search past occasions..."}
      />

      <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full table-fixed text-sm min-w-[1000px]">
          <thead className="bg-muted">
            <tr>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[23%]">Title</th>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[13%]">Occasion</th>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[14%]">Date</th>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[15%]">Location</th>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[9%]">Price</th>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[8%]">Featured</th>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[8%]">Active</th>
              <th className="text-left p-3 text-[15px] font-bold text-foreground w-[10%]"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr className="border-t border-border"><td colSpan={8} className="p-6 text-center text-muted-foreground">Loading...</td></tr>
            ) : error ? (
              <tr className="border-t border-border"><td colSpan={8} className="p-6 text-center text-destructive">Could not load occasions.</td></tr>
            ) : visible.length === 0 ? (
              <tr className="border-t border-border"><td colSpan={8} className="p-6 text-center text-muted-foreground">
                {tab === "upcoming" ? "No upcoming occasions." : "No past occasions."}
              </td></tr>
            ) : visible.map((o) => {
              const past = isPastOccasion(o);
              return (
                <tr key={o.id} className="border-t border-border align-middle">
                  <td className="p-3 font-medium text-foreground break-words">{o.title}</td>
                  <td className="p-3 text-muted-foreground">{o.occasion || "-"}</td>
                  <td className="p-3 text-muted-foreground">{o.date || o.start_date || "-"}</td>
                  <td className="p-3 text-muted-foreground break-words">{o.location || "-"}</td>
                  <td className="p-3 text-muted-foreground">{o.price || "-"}</td>
                  <td className="p-3"><Switch aria-label={`Featured ${o.title}`} checked={o.is_featured} onCheckedChange={(v) => update.mutate({ id: o.id, patch: { is_featured: v } })} /></td>
                  <td className="p-3"><Switch aria-label={`Active ${o.title}`} checked={isOccasionActive(o)} disabled={past} title={past ? "Past occasions cannot be active" : undefined} onCheckedChange={(v) => update.mutate({ id: o.id, patch: { is_active: v } })} /></td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Edit ${o.title}`} title="Edit" onClick={() => setEditing(o)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Images ${o.title}`} title="Images" onClick={() => setImagesOccasion(o)}>
                        <ImageIcon className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${o.title}`} onClick={() => { if (confirm(`Delete "${o.title}"?`)) remove.mutate(o.id); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <OccasionEditDialog
        occasion={editing === "new" ? null : editing}
        open={!!editing}
        onOpenChange={(open) => { if (!open) setEditing(null); }}
      />
      <OccasionImagesDialog
        occasion={imagesOccasion}
        open={!!imagesOccasion}
        onOpenChange={(open) => { if (!open) setImagesOccasion(null); }}
      />
    </div>
  );
};

export default AdminOccasions;
