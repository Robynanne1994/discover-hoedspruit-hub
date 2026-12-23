import { useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import NotFound from "@/pages/NotFound";
import { supabase } from "@/integrations/supabase/client";
import HoursEditor from "@/components/listing-editor/HoursEditor";
import SpecialHoursEditor from "@/components/listing-editor/SpecialHoursEditor";
import PublicHolidayHoursEditor from "@/components/listing-editor/PublicHolidayHoursEditor";
import { removeHolidayValueAt } from "@/lib/publicHolidayHours";
import LabelledContactList from "@/components/listing-editor/LabelledContactList";
import PhoneContactList from "@/components/listing-editor/PhoneContactList";
import { cardStyle, fieldLabel, INK, inputStyle, LINE, MUTED, textareaStyle } from "@/components/listing-editor/portalStyles";
import {
  APPROVAL_FIELD_LABELS, LONG_DESCRIPTION_MAX,
  changedFields, detailsFromListing, detailsRequest, formFromListing, validateChanges,
  type DetailsForm, type ManagedForm,
} from "@/lib/managedListing";

type ListingRow = Record<string, unknown> & { id: string; title: string; updated_at: string };
type EditRow = { id: string; field_set: string; status: string; payload: Record<string, unknown>; admin_note: string | null };

const H2 = ({ children }: { children: string }) => (
  <h2 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 20, fontWeight: 700, color: INK, margin: "24px 0 8px" }}>{children}</h2>
);
/** A card's title: a cream band across the top of the card. */
const CardBar = ({ children, htmlFor, action }: { children: string; htmlFor?: string; action?: ReactNode }) => {
  const style = { ...fieldLabel, fontSize: 17, fontWeight: 700, color: INK, letterSpacing: "-0.01em", margin: "-16px -16px 0", padding: "13px 16px", background: "#F5F0E8", borderBottom: `1px solid ${LINE}`, borderRadius: "15px 15px 0 0" };
  return htmlFor ? <label htmlFor={htmlFor} style={style}>{children}</label> : <div style={{ ...style, display: "flex", alignItems: "center", justifyContent: "space-between" }} className="gap-3"><span>{children}</span>{action}</div>;
};
const showValue = (v: unknown) =>
  Array.isArray(v) ? (v.length ? v.join(", ") : "None") : v == null || v === "" ? "None" : String(v);

const BusinessListing = () => {
  const { id } = useParams();
  const listing = useQuery({
    queryKey: ["managed-listing", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_managed_listing", { _listing_id: id! });
      if (error) throw error;
      return ((data ?? []) as unknown as ListingRow[])[0] ?? null;
    },
  });
  const requests = useQuery({
    queryKey: ["managed-listing-requests", id],
    enabled: !!listing.data,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_listing_edit_requests", { _listing_id: id! });
      if (error) throw error;
      return (data ?? []) as unknown as EditRow[];
    },
  });

  if (listing.isLoading) return <div style={{ minHeight: "100vh", background: "#E6E0CC" }} />;
  if (listing.isError) return <div style={{ minHeight: "100vh", background: "#E6E0CC", padding: 20, color: MUTED }}>Something went wrong. Please try again.</div>;
  if (!listing.data) return <NotFound />;

  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC", paddingBottom: "var(--nav-clearance)" }}>
      <PageHeader title={listing.data.title} />
      <div style={{ padding: 20, maxWidth: 560, margin: "0 auto" }}>
        <InstantSection key={`i-${listing.data.updated_at}`} listing={listing.data} />
        <DetailsSection key={`d-${listing.data.updated_at}`} listing={listing.data} open={requests.data?.find((r) => r.field_set === "details")} />
        <RequestSection listingId={listing.data.id} open={requests.data?.find((r) => r.field_set === "request")} />
      </div>
    </div>
  );
};

function InstantSection({ listing }: { listing: ListingRow }) {
  const qc = useQueryClient();
  const [initial] = useState<ManagedForm>(() => formFromListing(listing));
  const [form, setForm] = useState<ManagedForm>(initial);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const set = (patch: Partial<ManagedForm>) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    const changes = changedFields(initial, form);
    if (Object.keys(changes).length === 0) return toast("Nothing to save.");
    const problems = validateChanges(changes);
    setErrors(problems);
    if (problems.length) return;
    setSaving(true);
    const { error } = await supabase.rpc("save_managed_listing", { _listing_id: listing.id, _changes: changes as never });
    setSaving(false);
    if (error) return setErrors([error.message || "That did not save. Please try again."]);
    toast.success("Saved. Your listing is updated.");
    qc.invalidateQueries({ queryKey: ["managed-listing", listing.id] });
  };

  return (
    <>
      <H2>Live Straight Away</H2>
      <p style={{ fontSize: 13, color: MUTED, margin: "0 0 8px" }}>{"\n"}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={cardStyle}>
          <CardBar htmlFor="bl-long">Business Description</CardBar>
          <div>
            <textarea id="bl-long" style={{ ...textareaStyle, minHeight: 180 }} value={form.long_description} onChange={(e) => set({ long_description: e.target.value })} />
            <span style={{ fontSize: 12, color: form.long_description.length > LONG_DESCRIPTION_MAX ? "#B42318" : MUTED }}>{form.long_description.length} / {LONG_DESCRIPTION_MAX}</span>
          </div>
        </div>
        <div style={cardStyle}>
          <HoursEditor label={form.opening_hours_label} hours={form.opening_hours} extraSets={form.additional_hours}
            renderHeader={(control) => <CardBar action={control}>Open Hours</CardBar>}
            onChange={(n) => {
              // A removed extra set takes its public holiday value with it, so the rest stay on their own sets.
              const removed = n.extraSets.length === form.additional_hours.length - 1
                ? form.additional_hours.findIndex((s, j) => s !== n.extraSets[j])
                : -1;
              set({
                opening_hours_label: n.label, opening_hours: n.hours, additional_hours: n.extraSets,
                ...(removed >= 0 ? { public_holiday_hours: removeHolidayValueAt(form.public_holiday_hours, removed) } : {}),
              });
            }} />
        </div>
        <div style={cardStyle}>
          <CardBar>Public Holiday Hours</CardBar>
          <PublicHolidayHoursEditor key={form.additional_hours.length}
            values={form.public_holiday_hours}
            labels={[form.opening_hours_label, ...form.additional_hours.map((s) => s.label)]}
            onChange={(v) => set({ public_holiday_hours: v })} />
        </div>
        <div style={cardStyle}>
          <span style={{ ...fieldLabel, fontSize: 15 }}>Special Hours</span>
          <SpecialHoursEditor sets={form.special_sets} onChange={(s) => set({ special_sets: s })} />
        </div>
        <div style={cardStyle}>
          <CardBar>Contacts</CardBar>
          <LabelledContactList title="Email Address" placeholder="Email Address" inputMode="email" addLabel="Add Another Email"
            stacked labelPlaceholder="Email Address Label ie: Bookings"
            primary={form.contact_emails[0] ?? ""} primaryLabel={form.contact_email_labels[0] ?? ""}
            onPrimary={(v, l) => set({ contact_emails: [v, ...form.contact_emails.slice(1)], contact_email_labels: [l, ...form.contact_email_labels.slice(1)] })}
            extras={form.contact_emails.slice(1)} extraLabels={form.contact_email_labels.slice(1)}
            onExtras={(v, l) => set({ contact_emails: [form.contact_emails[0] ?? "", ...v], contact_email_labels: [form.contact_email_labels[0] ?? "", ...l] })} />
          <PhoneContactList title="Phone Number" codePlaceholder="+27" numberPlaceholder="15 000 0000" labelPlaceholder="Phone Number Label" addLabel="Add Another Phone Number"
            primary={form.phone} primaryLabel={form.phone_label} onPrimary={(v, l) => set({ phone: v, phone_label: l })}
            extras={form.additional_phones} extraLabels={form.additional_phone_labels}
            onExtras={(v, l) => set({ additional_phones: v, additional_phone_labels: l })} />
          <PhoneContactList title="WhatsApp Number" codePlaceholder="+27" numberPlaceholder="82 000 0000" labelPlaceholder="WhatsApp Number Label" addLabel="Add Another WhatsApp Number"
            primary={form.whatsapp} primaryLabel={form.whatsapp_label} onPrimary={(v, l) => set({ whatsapp: v, whatsapp_label: l })}
            extras={form.additional_whatsapps} extraLabels={form.additional_whatsapp_labels}
            onExtras={(v, l) => set({ additional_whatsapps: v, additional_whatsapp_labels: l })} />
        </div>
        <div style={cardStyle}>
          <CardBar>Website & Socials</CardBar>
          <div>
            <label style={fieldLabel} htmlFor="bl-website">Website</label>
            <input id="bl-website" style={inputStyle} inputMode="url" placeholder="Website Link" value={form.website} onChange={(e) => set({ website: e.target.value })} />
          </div>
          <div>
            <label style={fieldLabel} htmlFor="bl-facebook">Facebook</label>
            <input id="bl-facebook" style={inputStyle} inputMode="url" placeholder="Facebook Link" value={form.facebook} onChange={(e) => set({ facebook: e.target.value })} />
          </div>
          <div>
            <label style={fieldLabel} htmlFor="bl-instagram">Instagram</label>
            <input id="bl-instagram" style={inputStyle} inputMode="url" placeholder="Instagram Link" value={form.instagram} onChange={(e) => set({ instagram: e.target.value })} />
          </div>
          <LabelledContactList title="Other Socials" placeholder="Social Media Link" inputMode="url" addLabel="Add Another Social Link"
            stacked labelPlaceholder="Name of Social Platform ie: TikTok"
            primary={form.other_socials[0] ?? ""} primaryLabel={form.other_socials_labels[0] ?? ""}
            onPrimary={(v, l) => set({ other_socials: [v, ...form.other_socials.slice(1)], other_socials_labels: [l, ...form.other_socials_labels.slice(1)] })}
            extras={form.other_socials.slice(1)} extraLabels={form.other_socials_labels.slice(1)}
            onExtras={(v, l) => set({ other_socials: [form.other_socials[0] ?? "", ...v], other_socials_labels: [form.other_socials_labels[0] ?? "", ...l] })} />
        </div>
        {errors.length > 0 && (
          <div role="alert" style={{ background: "#FDECEC", border: "1px solid #E5484D", borderRadius: 12, padding: 12, color: "#B42318", fontSize: 14 }}>
            {errors.map((e) => <div key={e}>{e}</div>)}
          </div>
        )}
        <PrimaryButton type="button" fullWidth disabled={saving} onClick={save} style={{ marginTop: 8 }}>Save Changes</PrimaryButton>
      </div>
    </>
  );
}

function DetailsSection({ listing, open }: { listing: ListingRow; open?: EditRow }) {
  const qc = useQueryClient();
  const [initial] = useState<DetailsForm>(() => detailsFromListing(listing));
  const [form, setForm] = useState<DetailsForm>(() => {
    if (open?.status !== "changes_requested") return initial;
    return { ...initial, ...(open.payload as Partial<DetailsForm>) } as DetailsForm;
  });
  const [sending, setSending] = useState(false);
  const set = (patch: Partial<DetailsForm>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async () => {
    const payload = detailsRequest(initial, form);
    if (!Object.keys(payload).length) return toast("Nothing has changed yet.");
    if ("title" in payload && !String(payload.title ?? "").trim()) return toast.error("Your business needs a name.");
    setSending(true);
    const { error } = await supabase.rpc("request_listing_edit", { _listing_id: listing.id, _field_set: "details", _payload: payload as never });
    setSending(false);
    if (error) return toast.error(error.message || "That did not send. Please try again.");
    toast.success("Sent for approval.");
    qc.invalidateQueries({ queryKey: ["managed-listing-requests", listing.id] });
  };

  return (
    <>
      <H2>Changes that Need Approval</H2>
      <p style={{ fontSize: 13, color: MUTED, margin: "0 0 8px" }}>We check these before they go live. Your listing stays as it is until then.</p>
      {open?.status === "pending" ? (
        <div style={cardStyle}>
          <div style={{ fontWeight: 700, color: INK }}>Waiting for Approval</div>
          {Object.entries(open.payload).map(([k, v]) => (
            <div key={k} style={{ fontSize: 14, color: "#2B2420" }}>
              <span style={{ fontWeight: 600 }}>{APPROVAL_FIELD_LABELS[k] ?? k}: </span>{showValue(v)}
            </div>
          ))}
        </div>
      ) : (
        <div style={cardStyle}>
          {open?.status === "changes_requested" && (
            <div style={{ background: "#F5F0E8", borderRadius: 12, padding: 12, fontSize: 14, color: INK }}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>Changes Requested</div>
              {open.admin_note}
            </div>
          )}
          <div>
            <label style={fieldLabel} htmlFor="bl-title">Business Name</label>
            <input id="bl-title" style={inputStyle} value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </div>
          <LabelledContactList title="Business Admin Email" placeholder="name@business.co.za" inputMode="email" addLabel="Add Another Email"
            stacked labelPlaceholder="Email Address Label ie: Bookings"
            primary={form.email} primaryLabel={form.email_label} onPrimary={(v, l) => set({ email: v, email_label: l })}
            extras={form.additional_emails} extraLabels={form.additional_email_labels}
            onExtras={(v, l) => set({ additional_emails: v, additional_email_labels: l })} />
          <div>
            <label style={fieldLabel} htmlFor="bl-location">Location</label>
            <input id="bl-location" style={inputStyle} value={form.location} onChange={(e) => set({ location: e.target.value })} />
          </div>
          <div>
            <label style={fieldLabel} htmlFor="bl-maps">Google Maps Link</label>
            <input id="bl-maps" style={inputStyle} inputMode="url" placeholder="https://maps.google.com/..." value={form.google_maps_link} onChange={(e) => set({ google_maps_link: e.target.value })} />
          </div>
          <PrimaryButton type="button" fullWidth disabled={sending} onClick={submit}>Send for Approval</PrimaryButton>
        </div>
      )}
    </>
  );
}

function RequestSection({ listingId, open }: { listingId: string; open?: EditRow }) {
  const qc = useQueryClient();
  const [message, setMessage] = useState(open?.status === "changes_requested" ? String(open.payload.message ?? "") : "");
  const [sending, setSending] = useState(false);
  const send = async () => {
    setSending(true);
    const { error } = await supabase.rpc("request_listing_edit", { _listing_id: listingId, _field_set: "request", _payload: { message: message.trim() } as never });
    setSending(false);
    if (error) return toast.error(error.message || "That did not send. Please try again.");
    toast.success("Request sent.");
    setMessage("");
    qc.invalidateQueries({ queryKey: ["managed-listing-requests", listingId] });
  };
  return (
    <>
      <H2>Ask for Another Change</H2>
      <div style={cardStyle}>
        {open?.status === "pending" ? (
          <>
            <div style={{ fontWeight: 700, color: INK }}>Waiting for Approval</div>
            <p style={{ margin: 0, fontSize: 14, color: "#2B2420", whiteSpace: "pre-wrap" }}>{String(open.payload.message ?? "")}</p>
          </>
        ) : (
          <>
            {open?.status === "changes_requested" && (
              <div style={{ background: "#F5F0E8", borderRadius: 12, padding: 12, fontSize: 14, color: INK }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Changes Requested</div>
                {open.admin_note}
              </div>
            )}
            <label style={fieldLabel} htmlFor="bl-request">Category, photos or anything else</label>
            <textarea id="bl-request" style={textareaStyle} value={message} onChange={(e) => setMessage(e.target.value)} />
            <PrimaryButton type="button" fullWidth disabled={sending || !message.trim()} onClick={send}>Send Request</PrimaryButton>
          </>
        )}
      </div>
    </>
  );
}

export default BusinessListing;
