import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PORTAL_DAYS, type HoursSetForm } from "@/lib/managedListing";
import HoursEditor from "./HoursEditor";

afterEach(cleanup);
const week = (value: string) => Object.fromEntries(PORTAL_DAYS.map((day) => [day, value]));
const initial = { label: "Office", hours: week("08:00 - 17:00"), extraSets: [{ label: "Kitchen", hours: week("09:00 - 14:00") }] as HoursSetForm[] };

function setup(start = initial) {
  let saved = start;
  function Host() {
    const [state, setState] = useState(start);
    saved = state;
    return <HoursEditor {...state} onChange={setState} />;
  }
  render(<Host />);
  return () => saved;
}

describe("Always Open hours", () => {
  it("sets all seven days and additional schedules to Always Open", () => {
    const saved = setup();
    fireEvent.click(screen.getByRole("checkbox", { name: "Always Open" }));
    expect(saved().hours).toEqual(week("Always Open"));
    expect(saved().extraSets[0].hours).toEqual(week("Always Open"));
  });

  it("prevents changing hours or adding another schedule while checked", () => {
    setup();
    fireEvent.click(screen.getByRole("checkbox", { name: "Always Open" }));
    for (const picker of screen.getAllByRole("combobox")) expect(picker).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add Another Set of Hours" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Extra hours 1 title" })).toBeDisabled();
  });

  it("restores the previous hours when unticked", () => {
    const saved = setup();
    fireEvent.click(screen.getByRole("checkbox", { name: "Always Open" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Always Open" }));
    expect(saved()).toEqual(initial);
    expect(screen.getByRole("combobox", { name: "Hours Monday Opens hour" })).toBeEnabled();
  });

  it("recognises a saved Always Open week and allows setting hours again", () => {
    const saved = setup({ ...initial, hours: week("Always Open"), extraSets: [] });
    expect(screen.getByRole("checkbox", { name: "Always Open" })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "Always Open" }));
    expect(saved().hours).toEqual(week(""));
    expect(screen.getByRole("combobox", { name: "Hours Monday Opens hour" })).toBeEnabled();
  });
});