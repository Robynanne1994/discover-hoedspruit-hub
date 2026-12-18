import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import BottomNav from "./BottomNav";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null }) }));

const activeTabAt = (path: string): string | null => {
  const { unmount } = render(
    <MemoryRouter initialEntries={[path]}>
      <BottomNav />
    </MemoryRouter>,
  );
  const active = screen.getAllByRole("link").find((link) => link.getAttribute("aria-current") === "page");
  const label = active?.textContent ?? null;
  unmount();
  return label;
};

describe("BottomNav active tab", () => {
  it.each([
    ["/tourists-corner", "Home"],
    ["/tourists-corner/getting-here", "Home"],
    ["/search", "Home"],
    ["/local-channels/wildhire", "Home"],
    ["/categories", "Explore"],
    ["/specials", "Specials"],
    ["/events", "Events"],
    ["/my-profile-guest", "Profile"],
    ["/account-settings", "Profile"],
  ])("maps %s to %s", (path, expected) => {
    expect(activeTabAt(path)).toBe(expected);
  });
});
