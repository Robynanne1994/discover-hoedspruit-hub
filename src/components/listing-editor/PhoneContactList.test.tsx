import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PhoneContactList from "./PhoneContactList";

afterEach(cleanup);

const props = (state: { value: string; label: string }, set: (v: { value: string; label: string }) => void) => (
  <PhoneContactList
    title="Phone"
    codePlaceholder="+27"
    numberPlaceholder="15 000 0000"
    addLabel="Add Phone"
    primary={state.value}
    primaryLabel={state.label}
    onPrimary={(value, label) => set({ value, label })}
    extras={[]}
    extraLabels={[]}
    onExtras={() => undefined}
  />
);

describe("a phone number as a dialling code, a number and a label", () => {
  it("joins the two boxes into the one stored value", () => {
    let saved = { value: "+27 15 000 0000", label: "Office" };
    function Host() {
      const [state, setState] = useState(saved);
      saved = state;
      return props(state, setState);
    }
    render(<Host />);
    fireEvent.change(screen.getByRole("textbox", { name: "Phone dialling code" }), { target: { value: "+44" } });
    expect(saved).toEqual({ value: "+44 15 000 0000", label: "Office" });
  });

  it("keeps a half-typed code in its own box", () => {
    let saved = { value: "+27 15 000 0000", label: "" };
    function Host() {
      const [state, setState] = useState(saved);
      saved = state;
      return props(state, setState);
    }
    render(<Host />);
    const code = screen.getByRole("textbox", { name: "Phone dialling code" });
    fireEvent.change(code, { target: { value: "+" } });
    expect(code).toHaveValue("+");
    expect(screen.getByRole("textbox", { name: "Phone number" })).toHaveValue("15 000 0000");
  });

  it("writes a number typed without a code back unchanged", () => {
    let saved = { value: "015 000 0000", label: "" };
    function Host() {
      const [state, setState] = useState(saved);
      saved = state;
      return props(state, setState);
    }
    render(<Host />);
    expect(screen.getByRole("textbox", { name: "Phone dialling code" })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Phone number" })).toHaveValue("015 000 0000");
    fireEvent.change(screen.getByRole("textbox", { name: "Phone label" }), { target: { value: "Reception" } });
    expect(saved).toEqual({ value: "015 000 0000", label: "Reception" });
  });

  it("adds a labelled number and removes it again", () => {
    let saved = { values: [] as string[], labels: [] as string[] };
    function Host() {
      const [state, setState] = useState(saved);
      saved = state;
      return (
        <PhoneContactList
          title="WhatsApp"
          codePlaceholder="+27"
          numberPlaceholder="82 000 0000"
          addLabel="Add WhatsApp"
          primary="+27 82 000 0001"
          primaryLabel=""
          onPrimary={() => undefined}
          extras={state.values}
          extraLabels={state.labels}
          onExtras={(values, labels) => setState({ values, labels })}
        />
      );
    }
    render(<Host />);
    fireEvent.click(screen.getByRole("button", { name: "Add WhatsApp" }));
    fireEvent.change(screen.getByRole("textbox", { name: "WhatsApp 2 dialling code" }), { target: { value: "+27" } });
    fireEvent.change(screen.getByRole("textbox", { name: "WhatsApp 2 number" }), { target: { value: "82 123 4567" } });
    fireEvent.change(screen.getByRole("textbox", { name: "WhatsApp 2 label" }), { target: { value: "Bookings" } });
    expect(saved).toEqual({ values: ["+27 82 123 4567"], labels: ["Bookings"] });

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(saved).toEqual({ values: [], labels: [] });
  });
});

describe("adding another number", () => {
  const empty = (
    <PhoneContactList title="Phone" codePlaceholder="+27" numberPlaceholder="15" addLabel="Add Phone"
      primary="" primaryLabel="" onPrimary={() => undefined} extras={[]} extraLabels={[]} onExtras={() => undefined} />
  );

  it("shows the Add button with no message until it is tapped", () => {
    render(empty);
    expect(screen.getByRole("button", { name: "Add Phone" })).toBeEnabled();
    expect(screen.queryByText("Fill in the one above first, then you can add another.")).toBeNull();
  });

  it("explains itself only after the button is tapped with nothing filled in", () => {
    render(empty);
    fireEvent.click(screen.getByRole("button", { name: "Add Phone" }));
    expect(screen.getByText("Fill in the one above first, then you can add another.")).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Phone 2 number" })).toBeNull();
  });

  it("drops the message once the number above is filled in", () => {
    function Host() {
      const [value, setValue] = useState("");
      return (
        <PhoneContactList title="Phone" codePlaceholder="+27" numberPlaceholder="15" addLabel="Add Phone"
          primary={value} primaryLabel="" onPrimary={(v) => setValue(v)} extras={[]} extraLabels={[]} onExtras={() => undefined} />
      );
    }
    render(<Host />);
    fireEvent.click(screen.getByRole("button", { name: "Add Phone" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Phone number" }), { target: { value: "82 000 0000" } });
    expect(screen.queryByText("Fill in the one above first, then you can add another.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add Phone" }));
    expect(screen.getByRole("textbox", { name: "Phone 2 number" })).toBeTruthy();
  });
});
