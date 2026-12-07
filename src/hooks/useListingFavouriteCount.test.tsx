import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useListingFavouriteCount, useToggleFavourite } from "./useFavourites";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "test-user" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc,
  from: () => ({
    insert: async () => ({ error: null }),
    delete: () => { const chain = { eq: () => chain, then: (resolve: (value: unknown) => void) => resolve({ error: null }) }; return chain; },
  }),
} }));

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnMount: false, staleTime: 300_000 } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => ({ count: useListingFavouriteCount("listing-1"), toggle: useToggleFavourite() }), { wrapper });
}

describe("listing favourite totals", () => {
  beforeEach(() => rpc.mockReset());
  it("reads the total app-user count from the aggregate, not the current user's saved list", async () => {
    rpc.mockResolvedValue({ data: 12, error: null });
    const { result } = setup();
    await waitFor(() => expect(result.current.count.data).toBe(12));
    expect(rpc).toHaveBeenCalledWith("get_listing_favourite_count", { _listing_id: "listing-1" });
  });
  it.each([false, true])("refreshes the total after saving or removing a favourite (currently saved: %s)", async (currentlyFavourited) => {
    rpc.mockResolvedValueOnce({ data: 12, error: null }).mockResolvedValue({ data: currentlyFavourited ? 11 : 13, error: null });
    const { result } = setup();
    await waitFor(() => expect(result.current.count.data).toBe(12));
    await act(async () => { await result.current.toggle.mutateAsync({ itemId: "listing-1", itemType: "listing", currentlyFavourited }); });
    await waitFor(() => expect(result.current.count.data).toBe(currentlyFavourited ? 11 : 13));
  });
  it("fetches a fresh total when a cached listing is reopened after another user saves it", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnMount: false, staleTime: 300_000 } } });
    client.setQueryData(["listing-favourite-count", "listing-1"], 12);
    rpc.mockResolvedValue({ data: 13, error: null });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useListingFavouriteCount("listing-1"), { wrapper });
    await waitFor(() => expect(result.current.data).toBe(13));
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});