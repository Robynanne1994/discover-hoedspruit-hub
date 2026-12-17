import { useState, type CSSProperties } from "react";
import { X as XIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HN, MUTED, type } from "@/lib/type";

/** The one Suggest an Edit form: listings and fuel stations both save to the same inbox. */
const suggestInputStyle: CSSProperties = {
  ...type.input,
  background: "#fff", border: `2px solid #C5C0BA`, borderRadius: 12,
  padding: "13px 14px", outline: "none", width: "100%", boxSizing: "border-box",
  lineHeight: 1.4,
};

const suggestLabelStyle: CSSProperties = {
  ...type.eyebrow, color: "#423324", marginBottom: 6, display: "block",
};

const SuggestEditSheet = ({
  open, onClose, listingTitle, currentUser, subject = "Listing",
}: {
  open: boolean; onClose: () => void; listingTitle: string;
  /** Names what is being corrected in the saved message. */
  subject?: string;
  currentUser: { email?: string | null; user_metadata?: Record<string, any> } | null;
}) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editType, setEditType] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isSignedIn = !!currentUser;
  const signedInName =
    (currentUser?.user_metadata?.display_name as string | undefined)?.trim() ||
    (currentUser?.user_metadata?.first_name as string | undefined)?.trim() ||
    (currentUser?.email ? currentUser.email.split("@")[0] : "");
  const signedInEmail = currentUser?.email ?? "";

  if (!open) return null;

  const submit = async () => {
    const finalName = isSignedIn ? signedInName : name.trim();
    const finalEmail = isSignedIn ? signedInEmail : email.trim();
    if (!finalName || !finalEmail || !editType.trim() || !details.trim()) {
      toast.error("Please fill in all the fields.");
      return;
    }
    setSubmitting(true);
    const composed = `[Suggest an edit]\n${subject}: ${listingTitle}\nWhat needs updating: ${editType.trim()}\n\nDetails:\n${details.trim()}`;
    const { error } = await supabase.from("contact_submissions").insert({
      name: finalName, email: finalEmail, message: composed,
    });
    setSubmitting(false);
    if (error) { toast.error("Couldn't send right now. Try again shortly."); return; }
    toast.success("Thanks — we'll take a look.");
    setName(""); setEmail(""); setEditType(""); setDetails("");
    onClose();
  };

  return (
    <div role="dialog" aria-modal="true"
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(10,10,10,0.4)", display: "flex", alignItems: "flex-end" }}
      onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        fontFamily: HN, width: "100%", background: "#ffffff",
        borderRadius: "20px 20px 0 0", padding: "20px 20px 32px",
        animation: "ld-slide-up 250ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        maxHeight: "90vh", overflowY: "auto",
      }}>
        <style>{`@keyframes ld-slide-up { from { transform: translateY(100%);} to { transform: translateY(0);} }`}</style>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", color: MUTED, textTransform: "uppercase" }}>{"\n"}</div>
          <button onClick={onClose} aria-label="Close" style={{ border: "none", background: "transparent", cursor: "pointer", padding: 4 }}>
            <XIcon size={20} color={"#1A1A1A"} strokeWidth={1.75} />
          </button>
        </div>
        <h2 style={{ ...type.sectionTitle, margin: "0 0 8px" }}>Suggest an Edit</h2>
        <p style={{ fontSize: 14, lineHeight: 1.55, color: "#2b2420", margin: "0 0 20px" }}>
          Spotted something out of date or inaccurate on <strong style={{ color: "#1A1A1A", fontWeight: 700 }}>{listingTitle}</strong>? Please let us know and we will get it updated.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {!isSignedIn && (
            <>
              <div>
                <label style={suggestLabelStyle}>Your name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Smith" style={suggestInputStyle} />
              </div>
              <div>
                <label style={suggestLabelStyle}>Your email</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" style={suggestInputStyle} />
              </div>
            </>
          )}
          <div>
            <label style={suggestLabelStyle}>What needs updating?</label>
            <input value={editType} onChange={(e) => setEditType(e.target.value)} placeholder="e.g. Opening hours, phone number, address" style={suggestInputStyle} />
          </div>
          <div>
            <label style={suggestLabelStyle}>Details</label>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Please share the correct details." rows={5} style={{ ...suggestInputStyle, resize: "none" }} />
          </div>
        </div>
        <button onClick={submit} disabled={submitting} style={{
          fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
          marginTop: 20, width: "100%", height: 48, borderRadius: 9999,
          background: "#423324", color: "#FFFFFF", border: "none",
          fontSize: 14, fontWeight: 500, lineHeight: "20px",
          padding: "8px 16px",
          display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
          cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.6 : 1,
        }}>
          {submitting ? "Sending..." : "Send Suggestion"}
        </button>
      </div>
    </div>
  );
};

export default SuggestEditSheet;
