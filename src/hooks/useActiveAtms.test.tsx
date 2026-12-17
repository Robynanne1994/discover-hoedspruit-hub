import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useActiveAtms } from "./useActiveAtms";
import { atmPageGroups } from "@/lib/atms";

const { select, eq, range } = vi.hoisted(() => ({ select: vi.fn(), eq: vi.fn(), range: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: () => {
    const chain = { select, eq, order: () => chain, range };
    select.mockReturnValue(chain);
    eq.mockReturnValue(chain);
    return chain;
  },
} }));

describe("public ATM name cache", () => {
  it("reads ATM names instead of reusing cached bank-only records", async () => {
    const legacy = { id: "atm-1", bank: "Absa", address: "Spar Centre", area: "Hoedspruit", google_maps_link: null, google_place_id: null };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnMount: false, staleTime: 300_000 } } });
    client.setQueryData(["tourists-corner-active-atms"], [legacy]);
    range.mockResolvedValue({ data: [{ ...legacy, atm_name: "Absa ATM Leadwood Corner" }], error: null });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result, unmount } = renderHook(() => useActiveAtms(), { wrapper });
    await waitFor(() => expect(result.current.data?.[0].atm_name).toBe("Absa ATM Leadwood Corner"));
    expect(select).toHaveBeenCalledWith(expect.stringContaining("atm_name"));
    expect(eq).toHaveBeenCalledWith("is_active", true);
    expect(atmPageGroups(result.current.data!, [])[0].rows[0].title).toBe("Absa ATM Leadwood Corner");
    unmount();
    client.clear();
  });
});