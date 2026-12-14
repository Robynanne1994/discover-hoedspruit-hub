import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { claimStatusLabel, listingHasEmail } from "@/lib/businessAccess";

const TABS = ["pending", "changes_requested", "approved", "rejected", "testers"] as const;
type Tab = (typeof TABS)[number];

type ClaimRow = {
  id: string;
  user_id: string;
  listing_id: string;
  status: string;
  claimant_name: string | null;
  claimant_role: string | null;
  note: string | null;
  admin_note: string | null;
  email_verified: boolean;
  proof_files: string[];
  proof_deleted_at: string | null;
  created_at: string;
  listings: { title: string; email: string | null; additional_emails: string[] | null } | null;
};

type Person = { id: string; display_name: string | null; email: string | null; username: string | null };

const personLabel = (p?: Person) =>
  p ? [p.display_name, p.username ? `@${p.username}` : null, p.email].filter(Boolean).join(" · ") : "Unknown user";

const AdminClaims = () => {
  const [params, setParams] = useSearchParams();
  const tab = (TABS as readonly string[]).includes(params.get("tab") ?? "") ? (params.get("tab") as Tab) : "pending";
  const qc = useQueryClient();

  const claims = useQuery({
    queryKey: ["admin-claims", tab],
    enabled: tab !== "testers",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("claim_requests")
        .select("id, user_id, listing_id, status, claimant_name, claimant_role, note, admin_note, email_verified, proof_files, proof_deleted_at, created_at, listings(title, email, additional_emails)")
        .eq("status", tab)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as unknown as ClaimRow[];
      const listingIds = [...new Set(rows.map((r) => r.listing_id))];
      const { data: managers } = listingIds.length
        ? await supabase.from("listing_managers").select("id, listing_id, user_id").in("listing_id", listingIds)
        : { data: [] as { id: string; listing_id: string; user_id: string }[] };
      const userIds = [...new Set([...rows.map((r) => r.user_id), ...(managers ?? []).map((m) => m.user_id)])];
      const { data: people } = userIds.length
        ? await supabase.from("profiles").select("id, display_name, email, username").in("id", userIds)
        : { data: [] as Person[] };
      const byId = new Map((people ?? []).map((p) => [p.id, p as Person]));
      return { rows, managers: managers ?? [], byId };
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-claims"] });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl lg:text-3xl font-bold text-foreground">Claims</h1>
        <p className="text-sm text-muted-foreground mt-1">Business listing claims waiting for a decision.</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <Button
            key={t}
            role="tab"
            aria-selected={tab === t}
            variant={tab === t ? "default" : "outline"}
            className={
              tab === t
                ? undefined
                : "bg-card text-foreground border-border hover:border-primary hover:bg-card"
            }
            size="sm"
            onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.set("tab", t); return n; })}
          >
            {t === "testers" ? "Testers" : claimStatusLabel(t)}
          </Button>
        ))}
      </div>

      {tab === "testers" ? <Testers /> : <>
        {claims.isLoading && <p className="text-sm text-muted-foreground">Loading claims…</p>}
        {claims.isError && <p className="text-sm text-destructive">Something went wrong. Please try again.</p>}

        <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full table-fixed text-sm min-w-[760px]">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-3 align-middle text-[15px] font-bold text-foreground w-[30%]">Listing</th>
                <th className="text-left p-3 align-middle text-[15px] font-bold text-foreground w-[30%]">Claimant</th>
                <th className="text-left p-3 align-middle text-[15px] font-bold text-foreground w-[16%]">Email Code</th>
                <th className="text-left p-3 align-middle text-[15px] font-bold text-foreground w-[12%]">Date</th>
                <th className="p-3 align-middle w-[12%]"></th>
              </tr>
            </thead>
            <tbody>
              {claims.data?.rows.map((c) => (
                <ClaimRow
                  key={c.id}
                  claim={c}
                  claimant={claims.data?.byId.get(c.user_id)}
                  managers={(claims.data?.managers ?? [])
                    .filter((m) => m.listing_id === c.listing_id)
                    .map((m) => ({ ...m, person: claims.data?.byId.get(m.user_id) }))}
                  onChanged={refresh}
                />
              ))}
              {claims.data?.rows.length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No claims here.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </>}
    </div>
  );
};

type ClaimAction = "approve" | "reject" | "changes" | "edit";

function ClaimRow({
  claim,
  claimant,
  managers,
  onChanged,
}: {
  claim: ClaimRow;
  claimant?: Person;
  managers: { id: string; user_id: string; person?: Person }[];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<ClaimAction | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [managerToRemove, setManagerToRemove] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  const openFile = async (path: string) => {
    const { data, error } = await supabase.storage.from("claim-proof").createSignedUrl(path, 120);
    if (error || !data) return toast.error("That file could not be opened.");
    window.open(data.signedUrl, "_blank", "noopener");
  };

  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  /** Same step for the automatic path and the Delete Documents button. */
  const deleteDocuments = async (): Promise<boolean> => {
    setDeleting(true);
    const files = claim.proof_files;
    const { error: storageError } = files.length
      ? await supabase.storage.from("claim-proof").remove(files)
      : { error: null };
    const { error } = storageError ? { error: storageError } : await supabase.rpc("mark_claim_proof_deleted", { _claim_id: claim.id });
    setDeleting(false);
    setDeleteFailed(!!error);
    return !error;
  };

  const openAction = (kind: ClaimAction) => {
    setNote(kind === "edit" ? claim.admin_note ?? "" : "");
    setAction(kind);
  };

  const act = async (kind: Exclude<ClaimAction, "edit">) => {
    setBusy(true);
    const adminNote = note.trim() || null;
    const { error } =
      kind === "approve"
        ? await supabase.rpc("approve_listing_claim", { _claim_id: claim.id, _admin_note: adminNote })
        : await supabase
            .from("claim_requests")
            .update(
              kind === "reject"
                ? { status: "rejected", admin_note: adminNote, resolved_at: new Date().toISOString() }
                : { status: "changes_requested", admin_note: adminNote },
            )
            .eq("id", claim.id);
    setBusy(false);
    if (error) return toast.error(error.message || "That did not save.");
    if (kind === "approve") await supabase.functions.invoke("paystack-billing", { body: { action: "claim_approved", claim_id: claim.id } });
    toast.success(kind === "approve" ? "Claim approved. The business has been emailed to choose a plan." : kind === "reject" ? "Claim rejected." : "Changes requested.");
    setAction(null);
    setNote("");
    if (kind !== "changes" && !(await deleteDocuments())) toast.error("Documents not deleted. Use Retry on the claim.");
    onChanged();
  };

  const saveNote = async () => {
    setBusy(true);
    const { error } = await supabase
      .from("claim_requests")
      .update({ admin_note: note.trim() })
      .eq("id", claim.id);
    setBusy(false);
    if (error) return toast.error(error.message || "That note could not be saved.");
    toast.success("Note saved.");
    setAction(null);
    onChanged();
  };

  const removeManager = async (id: string) => {
    setRemoving(true);
    const { error } = await supabase.from("listing_managers").delete().eq("id", id);
    setRemoving(false);
    if (error) return toast.error("That person could not be removed.");
    toast.success("Removed from listing.");
    setManagerToRemove(null);
    onChanged();
  };

  const actionTitle = action === "approve"
    ? "Approve this claim?"
    : action === "reject"
      ? "Why is this claim rejected?"
      : "What needs to change?";
  const actionButton = action === "approve"
    ? "Approve Claim"
    : action === "reject"
      ? "Reject Claim"
      : action === "edit"
        ? "Save Note"
        : "Send Request";

  return (
    <>
      <tr
        className="border-t border-border align-middle cursor-pointer hover:bg-muted/50"
        onClick={() => setOpen(true)}
      >
        <td className="p-3 font-medium text-foreground break-words">{claim.listings?.title ?? "Listing"}</td>
        <td className="p-3 break-words">
          {claim.claimant_name ?? "No name"}
          {claim.claimant_role ? ` (${claim.claimant_role === "owner" ? "Owner" : "Manager"})` : ""}
        </td>
        <td className="p-3 break-words">
          {claim.email_verified ? "Verified" : !listingHasEmail(claim.listings) ? "No email on listing" : "Not verified"}
        </td>
        <td className="p-3 whitespace-nowrap text-muted-foreground">{new Date(claim.created_at).toLocaleDateString("en-GB")}</td>
        <td className="p-3 text-right">
          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setOpen(true); }}>View</Button>
        </td>
      </tr>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{claim.listings?.title ?? "Listing"}</DialogTitle>
            <DialogDescription>{claimStatusLabel(claim.status)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm">
        <DetailSection label="Claimant">
          <div className="text-foreground">
            {claim.claimant_name ?? "No name"}
            {claim.claimant_role ? ` (${claim.claimant_role === "owner" ? "Owner" : "Manager"})` : ""}
          </div>
          <div className="text-muted-foreground">{personLabel(claimant)}</div>
        </DetailSection>

        <DetailSection label="Email Code">
          {claim.email_verified ? "Verified" : !listingHasEmail(claim.listings) ? "No email on listing" : "Not verified"}
        </DetailSection>

        <DetailSection label="Files">
          {claim.proof_deleted_at ? (
            <span className="text-muted-foreground">Documents deleted</span>
          ) : claim.proof_files.length === 0 ? (
            <span className="text-muted-foreground">None</span>
          ) : (
            <div className="space-y-1">
              {claim.proof_files.map((p) => (
                <div key={p}>
                  <button type="button" className="text-primary underline break-all text-left" onClick={() => openFile(p)}>
                    {p.split("/").pop()?.replace(/^\d+-/, "")}
                  </button>
                </div>
              ))}
            </div>
          )}
          {!claim.proof_deleted_at && claim.proof_files.length > 0 && (claim.status === "approved" || claim.status === "rejected") && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {deleteFailed && <span className="text-destructive">Documents not deleted</span>}
              <Button
                size="sm"
                variant="outline"
                disabled={deleting}
                onClick={async () => { if (await deleteDocuments()) { toast.success("Documents deleted."); onChanged(); } }}
              >
                {deleteFailed ? "Retry" : "Delete Documents"}
              </Button>
            </div>
          )}
        </DetailSection>

        <DetailSection label="Managing this Listing">
          {managers.length === 0 ? (
            <span className="text-muted-foreground">Nobody yet</span>
          ) : (
            <div className="space-y-2">
              {managers.map((m) => (
                <div key={m.id} className="flex flex-col items-start gap-1">
                  <span className="break-words">{personLabel(m.person)}</span>
                  <Button size="sm" variant="outline" onClick={() => setManagerToRemove(m.id)}>Remove</Button>
                </div>
              ))}
            </div>
          )}
        </DetailSection>

        <DetailSection label="Note">
          <div className="space-y-1">
            {claim.note && <p className="break-words text-foreground">{claim.note}</p>}
            {claim.status === "changes_requested" ? (
              <p className="break-words text-muted-foreground">
                {claim.admin_note ? `Admin note: ${claim.admin_note}` : "No message sent yet"}
              </p>
            ) : claim.admin_note ? (
              <p className="break-words text-muted-foreground">Admin note: {claim.admin_note}</p>
            ) : null}
            {!claim.note && !claim.admin_note && <span className="text-muted-foreground">—</span>}
          </div>
        </DetailSection>

        <DetailSection label="Date">
          {new Date(claim.created_at).toLocaleDateString("en-GB")}
        </DetailSection>

        <div className="pt-2">
          {claim.status === "pending" ? (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={busy} onClick={() => openAction("approve")}>Approve</Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => openAction("changes")}>Ask for Changes</Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => openAction("reject")}>Reject</Button>
            </div>
          ) : claim.status === "changes_requested" ? (
            <Button size="sm" variant="outline" onClick={() => openAction("edit")}>
              {claim.admin_note ? "Edit Note" : "Add Note"}
            </Button>
          ) : null}
        </div>
          </div>
        </DialogContent>
      </Dialog>

      {action && (
        <Dialog open onOpenChange={(open) => { if (!open && !busy) setAction(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{actionTitle}</DialogTitle>
              <DialogDescription>
                {action === "approve"
                  ? "This gives the person access to manage the listing."
                  : "The business will see this message."}
              </DialogDescription>
            </DialogHeader>
            <Textarea
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={action === "approve" ? "Note (optional)" : "Message to the business"}
              aria-label={action === "approve" ? "Approval note (optional)" : "Message to the business"}
            />
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Cancel</Button>
              <Button
                disabled={busy || (action !== "approve" && !note.trim())}
                onClick={() => action === "edit" ? saveNote() : act(action)}
              >
                {actionButton}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog
        open={managerToRemove !== null}
        onOpenChange={(open) => { if (!open && !removing) setManagerToRemove(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this person from the listing?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={removing}
              onClick={(e) => {
                e.preventDefault();
                if (managerToRemove) removeManager(managerToRemove);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Testers() {
  const qc = useQueryClient();
  const [lookup, setLookup] = useState("");

  const testers = useQuery({
    queryKey: ["business-testers"],
    queryFn: async () => {
      const { data } = await supabase.from("business_testers").select("user_id, created_at").order("created_at");
      const ids = (data ?? []).map((t) => t.user_id);
      const { data: people } = ids.length
        ? await supabase.from("profiles").select("id, display_name, email, username").in("id", ids)
        : { data: [] as Person[] };
      const byId = new Map((people ?? []).map((p) => [p.id, p as Person]));
      return (data ?? []).map((t) => ({ ...t, person: byId.get(t.user_id) }));
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const raw = lookup.trim().replace(/^@/, "");
      if (!raw) throw new Error("Enter an email address or username.");
      const col = raw.includes("@") ? "email" : "username";
      const { data } = await supabase.from("profiles").select("id").ilike(col, raw).limit(2);
      if (!data || data.length === 0) throw new Error("No account matches that.");
      if (data.length > 1) throw new Error("More than one account matches. Please be more specific.");
      const { error } = await supabase.from("business_testers").insert({ user_id: data[0].id });
      if (error) throw new Error(error.code === "23505" ? "That person is already a tester." : "Could not add tester.");
    },
    onSuccess: () => {
      setLookup("");
      toast.success("Tester added.");
      qc.invalidateQueries({ queryKey: ["business-testers"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = async (userId: string) => {
    const { error } = await supabase.from("business_testers").delete().eq("user_id", userId);
    if (error) return toast.error("Could not remove tester.");
    qc.invalidateQueries({ queryKey: ["business-testers"] });
  };

  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-heading text-lg font-bold text-foreground">Testers</h2>
        <p className="text-sm text-muted-foreground">Testers can open the business pages while they are switched off.</p>
      </div>
      <div className="flex max-w-md gap-2">
        <Input value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="Email address or username" aria-label="Tester email address or username" />
        <Button disabled={add.isPending} onClick={() => add.mutate()}>Add</Button>
      </div>
      <div className="bg-card border border-border rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full table-fixed text-sm min-w-[640px]">
          <thead className="bg-muted">
            <tr>
              <th className="text-left p-3 align-middle text-[15px] font-bold text-foreground w-[60%]">Person</th>
              <th className="text-left p-3 align-middle text-[15px] font-bold text-foreground w-[20%]">Added</th>
              <th className="p-3 align-middle w-[20%]"></th>
            </tr>
          </thead>
          <tbody>
            {testers.data?.map((t) => (
              <tr key={t.user_id} className="border-t border-border align-middle">
                <td className="p-3 text-foreground break-words">{personLabel(t.person)}</td>
                <td className="p-3 text-muted-foreground whitespace-nowrap">{new Date(t.created_at).toLocaleDateString("en-GB")}</td>
                <td className="p-3 flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => remove(t.user_id)}>Remove</Button>
                </td>
              </tr>
            ))}
            {testers.data?.length === 0 && (
              <tr><td colSpan={3} className="p-8 text-center text-muted-foreground">No testers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminClaims;

function DetailSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-[13px] font-bold text-foreground">{label}</div>
      <div>{children}</div>
    </div>
  );
}
