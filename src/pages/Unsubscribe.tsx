import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { supabase } from "@/integrations/supabase/client";

type State = "loading" | "valid" | "used" | "invalid" | "done" | "error";

const Unsubscribe = () => {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<State>("loading");
  useEffect(() => {
    if (!token) { setState("invalid"); return; }
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    }).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (j.valid === false && j.reason === "already_unsubscribed") setState("used");
      else setState(r.ok && j.valid !== false ? "valid" : "invalid");
    }).catch(() => setState("error"));
  }, [token]);
  const confirm = async () => {
    const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
    if (error) return setState("error");
    setState((data as { reason?: string })?.reason === "already_unsubscribed" ? "used" : "done");
  };
  const text: Record<State, string> = {
    loading: "Checking your link…",
    valid: "Stop getting emails from Hello Hoedspruit at this address?",
    used: "You're already unsubscribed.",
    invalid: "This link is not valid or has expired.",
    done: "You're unsubscribed. You won't get these emails any more.",
    error: "Something went wrong. Please try again.",
  };
  return (
    <div style={{ minHeight: "100vh", background: "#E6E0CC" }}>
      <PageHeader title="Unsubscribe" />
      <div style={{ padding: 20, maxWidth: 480, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <p style={{ margin: 0, fontSize: 15, color: "#2B2420" }}>{text[state]}</p>
        {state === "valid" && <PrimaryButton type="button" fullWidth onClick={confirm}>Confirm Unsubscribe</PrimaryButton>}
      </div>
    </div>
  );
};
export default Unsubscribe;
