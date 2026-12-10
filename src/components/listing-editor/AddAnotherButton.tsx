import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { linkButton } from "./portalStyles";

/** An empty entry briefly replaces Add Another with an error, without adding a row. */
export default function AddAnotherButton({ ready, onAdd, children }: {
  ready: boolean; onAdd: () => void; children: string;
}) {
  const [showError, setShowError] = useState(false);
  useEffect(() => {
    if (!showError) return;
    if (ready) {
      setShowError(false);
      return;
    }
    const timer = window.setTimeout(() => setShowError(false), 3000);
    return () => window.clearTimeout(timer);
  }, [showError, ready]);

  return <div className="min-h-6">
    {showError && !ready ? (
      <p role="alert" className="m-0 text-xs text-destructive">Fill in the one above first, then you can add another.</p>
    ) : (
      <Button type="button" variant="link" style={linkButton}
        className="h-auto whitespace-normal text-left no-underline hover:no-underline"
        onClick={() => { if (ready) onAdd(); else setShowError(true); }}>{children}</Button>
    )}
  </div>;
}