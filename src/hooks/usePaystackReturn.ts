import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { callPortal } from "@/lib/payments";

/** When Paystack sends the business back, confirm the payment on the server and tidy the address. */
export function usePaystackReturn(onDone: () => void) {
  const [params, setParams] = useSearchParams();
  const ref = params.get("reference") ?? params.get("trxref");
  const ran = useRef<string | null>(null);
  useEffect(() => {
    if (!ref || ran.current === ref) return;
    ran.current = ref;
    callPortal<{ paid: boolean }>({ action: "confirm", reference: ref })
      .then((r) => r.paid ? toast.success("Payment received. Thank you.") : toast.error("The payment did not go through."))
      .catch(() => toast.error("We could not check your payment. Please refresh in a moment."))
      .finally(() => {
        setParams((p) => { const n = new URLSearchParams(p); n.delete("reference"); n.delete("trxref"); return n; }, { replace: true });
        onDone();
      });
  }, [ref, onDone, setParams]);
}
