import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type VerifiedInput = {
  /** The business features switch itself, never the admin/tester allowance. */
  featuresEnabled: boolean;
  /** The listing has an approved claim whose manager owns the plan. */
  hasManager: boolean;
  status: string | null | undefined;
  /** Last paid day, YYYY-MM-DD. */
  periodEnd: string | null | undefined;
  /** Johannesburg date, YYYY-MM-DD. */
  today: string;
};

const PAID_UP_STATUSES = ["active", "cancelling"];

/**
 * The Verified rule. Mirrors the database's listing_is_verified(), which is
 * the one the badge actually asks; this copy keeps the rule testable.
 */
export function isListingVerified({ featuresEnabled, hasManager, status, periodEnd, today }: VerifiedInput): boolean {
  if (!featuresEnabled || !hasManager) return false;
  if (!status || !PAID_UP_STATUSES.includes(status)) return false;
  return !!periodEnd && periodEnd >= today;
}

/** Only an explicit yes from the backend shows the badge. */
export const verifiedAnswer = (data: unknown, error: unknown): boolean => !error && data === true;

/** True only once the backend has answered yes; loading and errors stay false. */
export function useListingVerified(listingId: string | undefined): boolean {
  const { data } = useQuery({
    queryKey: ["listing-verified", listingId],
    enabled: !!listingId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("listing_is_verified", { _listing: listingId! });
      return verifiedAnswer(data, error);
    },
  });
  return data === true;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NONE: ReadonlySet<string> = new Set<string>();

/** The ids worth asking about: real listing ids, once each, in a stable order. */
export const verifiedAskIds = (ids: readonly unknown[] | null | undefined): string[] =>
  Array.from(new Set((ids ?? []).filter((id): id is string => typeof id === "string" && UUID.test(id)))).sort();

/**
 * The batched answer. Only ids the backend explicitly returned, and that were
 * asked about, count; an error or anything that is not a list means none.
 */
export function verifiedIdSet(data: unknown, error: unknown, asked: readonly string[]): Set<string> {
  if (error || !Array.isArray(data)) return new Set();
  const allowed = new Set(asked);
  return new Set(data.filter((id): id is string => typeof id === "string" && allowed.has(id)));
}

/**
 * Which of a list's listings are Verified: one request for the whole list,
 * never one per card. Empty while loading, on error and with nothing to ask.
 */
export function useVerifiedListingIds(ids: readonly unknown[] | null | undefined): ReadonlySet<string> {
  const key = verifiedAskIds(ids).join(",");
  const asked = useMemo(() => (key ? key.split(",") : []), [key]);
  const { data } = useQuery({
    queryKey: ["verified-listing-ids", key],
    enabled: asked.length > 0,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("verified_listing_ids", { _listings: asked });
      return verifiedIdSet(data, error, asked);
    },
  });
  return data ?? NONE;
}
