import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminEvents from "./AdminEvents";
import AdminSpecials from "./AdminSpecials";
import AdminOccasions from "./AdminOccasions";

const { mockFrom } = vi.hoisted(() => ({ mockFrom: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mockFrom },
}));

vi.mock("@/components/admin/EventEditDialog", () => ({
  default: ({ event, onOpenChange }: any) => event ? (
    <div data-testid="event-edit-dialog">
      {event.title}
      <button onClick={() => onOpenChange(false)}>Close event</button>
    </div>
  ) : null,
}));

vi.mock("@/components/admin/SpecialEditDialog", () => ({
  default: ({ special, onOpenChange }: any) => special ? (
    <div data-testid="special-edit-dialog">
      {special.title}
      <button onClick={() => onOpenChange(false)}>Close special</button>
    </div>
  ) : null,
  TermsEditor: () => null,
}));

vi.mock("@/components/admin/OccasionEditDialog", () => ({
  default: ({ occasion, open, onOpenChange }: any) => open ? (
    <div data-testid="occasion-edit-dialog">
      {occasion?.title ?? "New occasion"}
      <button onClick={() => onOpenChange(false)}>Close occasion</button>
    </div>
  ) : null,
}));

vi.mock("@/components/admin/OccasionImagesDialog", () => ({ default: () => null }));

const tableQuery = (data: any[]) => {
  const result = { data, error: null };
  const chain: any = {
    select: () => chain,
    order: () => chain,
    then: (onFulfilled: any, onRejected: any) => Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return chain;
};

const LocationSearch = () => {
  const location = useLocation();
  return <div data-testid="location-search">{location.search}</div>;
};

const renderAdmin = (page: React.ReactNode, initialEntry: string) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <QueryClientProvider client={queryClient}>
        {page}
        <LocationSearch />
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

const event = {
  id: "event-1",
  title: "Future Event",
  start_date: "2099-01-01",
  end_date: "2099-01-01",
  date: "1 Jan 2099",
  is_active: true,
  is_featured: false,
  included: [],
  not_included: [],
  schedule_label: [],
  schedule: [],
  price_options_label: [],
  price_options: [],
};

const special = {
  id: "special-1",
  title: "Current Special",
  business_name: "Sample Business",
  valid_from: null,
  valid_until: null,
  is_active: true,
  is_featured: false,
  deal_type: "ongoing",
  day_of_week: [],
  tags: [],
};

const occasion = {
  id: "occasion-1",
  title: "Future Occasion",
  start_date: "2099-01-01",
  end_date: "2099-01-02",
  is_active: true,
  is_featured: false,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("admin edit links", () => {
  it("opens an event from another tab once and keeps the other parameters", async () => {
    mockFrom.mockImplementation((table: string) => tableQuery(table === "events" ? [event] : []));
    renderAdmin(<AdminEvents />, "/admin/events/past?edit=event-1&keep=events");

    expect(await screen.findByTestId("event-edit-dialog")).toHaveTextContent("Future Event");
    expect(screen.getByTestId("location-search")).toHaveTextContent("?keep=events");

    fireEvent.click(screen.getByRole("button", { name: "Close event" }));
    expect(screen.queryByTestId("event-edit-dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("location-search")).toHaveTextContent("?keep=events");
  });

  it("opens a special from another tab once and keeps the other parameters", async () => {
    mockFrom.mockImplementation((table: string) => tableQuery(table === "specials" ? [special] : []));
    renderAdmin(<AdminSpecials />, "/admin/specials/past?edit=special-1&keep=specials");

    expect(await screen.findByTestId("special-edit-dialog")).toHaveTextContent("Current Special");
    expect(screen.getByTestId("location-search")).toHaveTextContent("?keep=specials");

    fireEvent.click(screen.getByRole("button", { name: "Close special" }));
    expect(screen.queryByTestId("special-edit-dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("location-search")).toHaveTextContent("?keep=specials");
  });

  it("opens an occasion from another tab once and keeps the other parameters", async () => {
    mockFrom.mockImplementation((table: string) => tableQuery(table === "occasions" ? [occasion] : []));
    renderAdmin(<AdminOccasions />, "/admin/occasions/past?edit=occasion-1&keep=occasions");

    expect(await screen.findByTestId("occasion-edit-dialog")).toHaveTextContent("Future Occasion");
    expect(screen.getByTestId("location-search")).toHaveTextContent("?keep=occasions");

    fireEvent.click(screen.getByRole("button", { name: "Close occasion" }));
    expect(screen.queryByTestId("occasion-edit-dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("location-search")).toHaveTextContent("?keep=occasions");
  });

  it("leaves the normal events list alone when the edit id does not exist", async () => {
    mockFrom.mockImplementation((table: string) => tableQuery(table === "events" ? [event] : []));
    renderAdmin(<AdminEvents />, "/admin/events/upcoming?edit=missing&keep=events");

    await waitFor(() => expect(screen.getByTestId("location-search")).toHaveTextContent("?keep=events"));
    expect(screen.queryByTestId("event-edit-dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Future Event")).toBeInTheDocument();
  });
});
