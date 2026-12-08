import { useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  claimCanSubmit,
  claimEditable,
  claimProofFileError,
  claimProofPath,
  claimStatusLabel,
  listingHasEmail,
} from "@/lib/businessAccess";

const CANVAS = "#E6E0CC";
const INK = "#1A1A1A";
const MUTED = "#6B6A5E";
const QUIET = "#2B2420";
const TAN = "#715A3D";
const LINE = "rgba(26,26,26,0.10)";
const card = {
  background: "#FFFFFF",
  borderRadius: 16,
  border: `1px solid ${LINE}`,
  boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
  padding: 16,
} as const;
const label = { fontSize: 13, fontWeight: 600, color: INK, marginBottom: 6, display: "block" } as const;
const StepLabel = ({ n }: { n: 1 | 2 | 3 }) => <p style={{ fontSize: 14, fontWeight: 600, color: QUIET }}>Step {n} of 3</p>;
const outline = {
  height: 48, borderRadius: 9999, border: `1.5px solid ${TAN}`, color: TAN, background: "transparent",
  fontSize: 15, fontWeight: 600, padding: "0 20px",
} as const;

type FnResult = { ok: boolean; error?: { message: string }; [k: string]: unknown };
async function callClaimCode(body: Record<string, unknown>): Promise<FnResult> {
  const { data, error } = await supabase.functions.invoke("listing-claim-code", { body });
  if (error) return { ok: false, error: { message: "Something went wrong. Please try again." } };
  return data as FnResult;
}

const BusinessClaim = () => {
  const { user, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const claimId = params.get("claim");

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div style={{ minHeight: "100vh", background: CANVAS, paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title="Claim a Listing" />
      <div style={{ padding: "20px", maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {claimId ? (
          <ClaimProof claimId={claimId} userId={user.id} />
        ) : (
          <NewClaim userId={user.id} onCreated={(id) => setParams({ claim: id })} />
        )}
      </div>
    </div>
  );
};

function NewClaim({ userId, onCreated }: { userId: string; onCreated: (id: string) => void }) {
  const [term, setTerm] = useState("");
  const [picked, setPicked] = useState<{ id: string; title: string; location: string | null } | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"owner" | "manager">("owner");
  const [note, setNote] = useState("");

  const search = useQuery({
    queryKey: ["claim-listing-search", term.trim()],
    enabled: term.trim().length >= 2 && !picked,
    queryFn: async () => {
      const { data } = await supabase.rpc("search_claimable_listings", { _term: term.trim() });
      return (data ?? []) as { id: string; title: string; is_active: boolean; location: string | null }[];
    },
  });

  const findOpenClaim = async (listingId: string) => {
    const { data, error } = await supabase
      .from("claim_requests")
      .select("id")
      .eq("user_id", userId)
      .eq("listing_id", listingId)
      .in("status", ["draft", "pending", "changes_requested"])
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return (data?.id as string | undefined) ?? null;
  };

  const pick = async (l: { id: string; title: string; location: string | null }) => {
    try {
      const existing = await findOpenClaim(l.id);
      if (existing) return onCreated(existing);
      setPicked(l);
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("claim_requests")
        .insert({
          user_id: userId,
          listing_id: picked!.id,
          claimant_name: name.trim(),
          claimant_role: role,
          note: note.trim() || null,
        })
        .select("id")
        .single();
      if (error) {
        if (error.code === "23505") {
          const existing = await findOpenClaim(picked!.id).catch(() => null);
          if (existing) return existing;
        }
        throw new Error("We couldn't start your claim. Please try again.");
      }
      return data.id as string;
    },
    onSuccess: onCreated,
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      <StepLabel n={1} />
      <div style={card}>
        <span style={label}>Listing</span>
        {picked ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div>
              <div style={{ fontWeight: 700, color: INK }}>{picked.title}</div>
              {picked.location && <div style={{ fontSize: 13, color: MUTED }}>{picked.location}</div>}
            </div>
            <button type="button" onClick={() => setPicked(null)} style={{ color: TAN, fontWeight: 600, fontSize: 14 }}>
              Change
            </button>
          </div>
        ) : (
          <>
            <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by business name" aria-label="Search by business name" />
            <div style={{ marginTop: 8 }}>
              {(search.data ?? []).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => pick(l)}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 4px", borderBottom: `1px solid ${LINE}` }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 600, color: INK }}>{l.title}</span>
                    {!l.is_active && (
                      <span
                        style={{
                          fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
                          color: TAN, background: "#F5F0E8", borderRadius: 9999, padding: "2px 8px",
                        }}
                      >
                        Hidden
                      </span>
                    )}
                  </div>
                  {l.location && <div style={{ fontSize: 13, color: MUTED }}>{l.location}</div>}
                </button>
              ))}
              {search.data && search.data.length === 0 && (
                <p style={{ fontSize: 14, color: MUTED, padding: "8px 4px" }}>No listings match that name.</p>
              )}
            </div>
          </>
        )}
      </div>

      <div style={{ ...card, display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <label style={label} htmlFor="claim-name">Your Name</label>
          <Input id="claim-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <span style={label}>Your Role</span>
          <div style={{ display: "flex", gap: 8 }}>
            {(["owner", "manager"] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={role === r}
                onClick={() => setRole(r)}
                style={{
                  height: 40, padding: "0 18px", borderRadius: 9999, fontSize: 14, fontWeight: 600,
                  background: role === r ? "#423324" : "#F5F0E8", color: role === r ? "#FFFFFF" : INK,
                }}
              >
                {r === "owner" ? "Owner" : "Manager"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label style={label} htmlFor="claim-note">Note</label>
          <Textarea id="claim-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything that helps us confirm your claim" />
        </div>
      </div>

      <PrimaryButton
        fullWidth
        disabled={!picked || !name.trim() || create.isPending}
        onClick={() => create.mutate()}
      >
        Continue
      </PrimaryButton>
    </>
  );
}

function ClaimProof({ claimId, userId }: { claimId: string; userId: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [emailIndex, setEmailIndex] = useState<number | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<2 | 3 | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const claim = useQuery({
    queryKey: ["my-claim", claimId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("claim_requests")
        .select("id, status, email_verified, proof_files, admin_note, listings(title, email, additional_emails)")
        .eq("id", claimId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const options = useQuery({
    queryKey: ["claim-email-options", claimId],
    enabled: !!claim.data && claimEditable(claim.data.status),
    queryFn: async () => {
      const r = await callClaimCode({ action: "options", claim_id: claimId });
      return r.ok ? ((r.emails as string[]) ?? []) : [];
    },
  });

  if (claim.isLoading || (claim.data && claimEditable(claim.data.status) && options.isLoading)) return null;
  if (claim.isError) return <p style={{ color: MUTED }}>Something went wrong. Please try again.</p>;
  const c = claim.data;
  if (!c) return <p style={{ color: MUTED }}>We couldn't find that claim.</p>;
  const listingTitle = (c.listings as { title?: string } | null)?.title ?? "Listing";
  const refresh = () => qc.invalidateQueries({ queryKey: ["my-claim", claimId] });

  if (!claimEditable(c.status)) {
    return (
      <div style={card}>
        <div style={{ fontWeight: 700, color: INK }}>{listingTitle}</div>
        <p style={{ fontSize: 14, color: MUTED, marginTop: 4 }}>Status: {claimStatusLabel(c.status)}</p>
        <button type="button" onClick={() => navigate("/business/claims")} style={{ ...outline, marginTop: 16 }}>
          View My Claims
        </button>
      </div>
    );
  }

  const send = async () => {
    if (emailIndex === null) return;
    setBusy(true);
    const r = await callClaimCode({ action: "send", claim_id: claimId, email_index: emailIndex });
    setBusy(false);
    if (!r.ok) return toast.error(r.error?.message ?? "We couldn't send a code.");
    setSentTo(r.email as string);
    toast.success(`Code sent to ${r.email}.`);
  };

  const verify = async () => {
    setBusy(true);
    const r = await callClaimCode({ action: "verify", claim_id: claimId, code });
    setBusy(false);
    if (!r.ok) return toast.error(r.error?.message ?? "That code didn't work.");
    toast.success("Email confirmed.");
    setCode("");
    refresh();
  };

  const upload = async (file: File) => {
    const err = claimProofFileError(file);
    if (err) return toast.error(err);
    setBusy(true);
    const path = claimProofPath(userId, claimId, file.name);
    const { error: upErr } = await supabase.storage.from("claim-proof").upload(path, file, { contentType: file.type });
    if (upErr) {
      setBusy(false);
      return toast.error("We couldn't upload that file. Please try again.");
    }
    const { error } = await supabase.rpc("add_claim_proof_file", { _claim_id: claimId, _path: path });
    setBusy(false);
    if (error) return toast.error("We couldn't attach that file. Please try again.");
    toast.success("File added.");
    refresh();
  };

  const submit = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("submit_listing_claim", { _claim_id: claimId });
    setBusy(false);
    if (error) return toast.error(error.message || "We couldn't submit your claim.");
    toast.success("Claim submitted for review.");
    qc.invalidateQueries({ queryKey: ["my-claims"] });
    navigate("/business/claims");
  };

  const emails = options.data ?? [];
  const hasEmail = listingHasEmail(c.listings as { email?: string | null; additional_emails?: string[] | null } | null);
  const stepTwoDone = c.email_verified || !hasEmail;
  const current: 2 | 3 = step === 2 ? 2 : step === 3 && stepTwoDone ? 3 : stepTwoDone ? 3 : 2;
  const files = c.proof_files ?? [];

  return (
    <>
      <div style={card}>
        <div style={{ fontWeight: 700, color: INK }}>{listingTitle}</div>
        <p style={{ fontSize: 14, color: MUTED, marginTop: 4 }}>
          We need to check that you own or manage this business. Verify the listing's email, then upload a document. Both are needed.
        </p>
        {c.status === "changes_requested" && c.admin_note && (
          <p style={{ fontSize: 14, color: INK, marginTop: 12, background: "#F5F0E8", borderRadius: 12, padding: 12 }}>
            {c.admin_note}
          </p>
        )}
      </div>

      <StepLabel n={current} />

      {current === 2 && (
      <div style={card}>
        <span style={label}>Confirm by Email</span>
        {c.email_verified ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: 14, color: INK }}>Email confirmed.</p>
            <PrimaryButton fullWidth onClick={() => setStep(3)}>Continue</PrimaryButton>
          </div>
        ) : !hasEmail ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: 14, color: MUTED }}>This listing has no email address, so we'll check your document instead.</p>
            <PrimaryButton fullWidth onClick={() => setStep(3)}>Continue</PrimaryButton>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <p style={{ fontSize: 14, color: INK }}>
              We'll send a 6-digit code to the email address on this listing.
            </p>
            {emails.map((m, i) => (
              <label key={m} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, color: INK }}>
                <input type="radio" name="claim-email" checked={emailIndex === i} onChange={() => setEmailIndex(i)} />
                {m}
              </label>
            ))}
            <button type="button" disabled={emailIndex === null || busy} onClick={send} style={outline}>
              {sentTo ? "Send a New Code" : "Send Code"}
            </button>
            {sentTo && (
              <div style={{ display: "flex", gap: 8 }}>
                <Input
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit code"
                  aria-label="6-digit code"
                />
                <PrimaryButton disabled={code.length !== 6 || busy} onClick={verify}>Confirm</PrimaryButton>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {current === 3 && (
      <>
      <div style={card}>
        <span style={label}>Upload a Document</span>
        <p style={{ fontSize: 14, color: INK }}>Upload one of these:</p>
        <ul style={{ fontSize: 14, color: INK, listStyle: "disc", paddingLeft: 20, margin: "6px 0 8px" }}>
          <li>A screenshot or image showing you manage this business's Google Business Profile, Facebook Page, Instagram Account or website.</li>
          <li>A business registration document with the business name on it</li>
          <li>A recent bill or bank letter in the business's name</li>
        </ul>
        <p style={{ fontSize: 13, color: MUTED, marginBottom: 10 }}>
          PDF, JPG or PNG, up to 10 MB. Only Hello Hoedspruit can see what you upload, and it is deleted once your claim is decided.
        </p>
        {files.map((p: string) => (
          <div key={p} style={{ fontSize: 14, color: INK, padding: "4px 0" }}>{p.split("/").pop()?.replace(/^\d+-/, "")}</div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8 }}>
          <PrimaryButton type="button" disabled={busy} onClick={() => fileRef.current?.click()} aria-label="Upload a document">
            Choose File
          </PrimaryButton>
          <span style={{ fontSize: 13, color: MUTED }}>
            {files.length ? files[files.length - 1].split("/").pop()?.replace(/^\d+-/, "") : "No file chosen"}
          </span>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          tabIndex={-1}
          aria-hidden
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) upload(f);
          }}
          style={{ display: "none" }}
        />
      </div>

      <PrimaryButton fullWidth disabled={!claimCanSubmit(c, hasEmail) || busy} onClick={submit}>
        {c.status === "changes_requested" ? "Resubmit Claim" : "Submit Claim"}
      </PrimaryButton>
      <button type="button" onClick={() => setStep(2)} style={{ color: TAN, fontWeight: 600, fontSize: 14, alignSelf: "center" }}>
        Back
      </button>
      </>
      )}
    </>
  );
}

export default BusinessClaim;
