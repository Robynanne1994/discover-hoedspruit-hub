import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EVENT_PRICE_CURRENCIES, EVENT_PRICE_PREFIX, parseEventPriceAmount } from "@/lib/eventPriceFields";

interface Props {
  prefix: string | null | undefined;
  currency: string | null | undefined;
  amount: string | number | null | undefined;
  onChange: (patch: { price_prefix?: string; price_currency?: string; price_amount?: string }) => void;
  /** The price text the event shows now, and whether it already has a saved amount. */
  currentPrice?: string | null;
  hadAmount?: boolean;
}

const NO_PREFIX = "none";

// From, Currency and Amount, shared by the add and edit event forms. The
// preview asks the backend's own rule, so it always matches what gets saved.
const EventPriceFields = ({ prefix, currency, amount, onChange, currentPrice, hadAmount }: Props) => {
  const amountText = amount == null ? "" : String(amount);
  const parsed = parseEventPriceAmount(amountText);
  const [settled, setSettled] = useState({ prefix: prefix || "", currency: currency || "", amount: parsed });
  useEffect(() => {
    const t = setTimeout(() => setSettled({ prefix: prefix || "", currency: currency || "", amount: parsed }), 300);
    return () => clearTimeout(t);
  }, [prefix, currency, parsed]);

  const canPreview = typeof settled.amount === "number" && !!settled.currency;
  const { data: previewText, isFetching, isError } = useQuery({
    queryKey: ["event-price-preview", settled.prefix, settled.currency, settled.amount],
    enabled: canPreview,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("event_price_text", {
        p_prefix: settled.prefix || null,
        p_currency: settled.currency,
        p_amount: settled.amount,
      });
      if (error) throw error;
      return (data as string | null) ?? null;
    },
  });

  let preview: string;
  if (parsed === "invalid") preview = "Enter numbers only, for example 550.";
  else if (parsed === null) {
    preview = hadAmount
      ? "The app will show no price once saved."
      : currentPrice
        ? `App will show: ${currentPrice}. This stays until an amount is entered.`
        : "The app will show no price.";
  } else if (!currency) preview = "Choose a currency.";
  else if (isError) preview = "The preview could not load.";
  else if (isFetching || !canPreview || settled.amount !== parsed) preview = "App will show: …";
  else if (previewText) preview = `App will show: ${previewText}`;
  else preview = "No exchange rate is saved yet, so the current price stays.";

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2">
          <Label className="block">From</Label>
          <Select value={prefix || NO_PREFIX} onValueChange={(v) => onChange({ price_prefix: v === NO_PREFIX ? "" : v })}>
            <SelectTrigger aria-label="From"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_PREFIX}>(blank)</SelectItem>
              <SelectItem value={EVENT_PRICE_PREFIX}>From</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label className="block">Currency</Label>
          <Select value={currency || ""} onValueChange={(v) => onChange({ price_currency: v })}>
            <SelectTrigger aria-label="Currency"><SelectValue placeholder="Choose" /></SelectTrigger>
            <SelectContent>
              {EVENT_PRICE_CURRENCIES.map((c) => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label className="block" htmlFor="event-price-amount">Amount</Label>
          <Input
            id="event-price-amount"
            inputMode="decimal"
            value={amountText}
            placeholder="e.g. 550"
            onChange={(e) => {
              const next = e.target.value;
              // An amount always carries a currency: rand unless another is chosen.
              onChange(next.trim() && !currency ? { price_amount: next, price_currency: "ZAR" } : { price_amount: next });
            }}
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground" data-testid="event-price-preview" aria-live="polite">{preview}</p>
    </div>
  );
};

export default EventPriceFields;
