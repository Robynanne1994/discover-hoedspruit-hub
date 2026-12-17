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
