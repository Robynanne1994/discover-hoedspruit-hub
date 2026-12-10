import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AddAnotherButton from "./AddAnotherButton";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("Add Another validation", () => {
  it("does not add an entry when the preceding entry is empty", () => {
    const onAdd = vi.fn();
    render(<AddAnotherButton ready={false} onAdd={onAdd}>Add Another</AddAnotherButton>);
    fireEvent.click(screen.getByRole("button"));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("allows adding once the preceding entry is populated", () => {
    const onAdd = vi.fn();
    const view = render(<AddAnotherButton ready={false} onAdd={onAdd}>Add Another</AddAnotherButton>);
    fireEvent.click(screen.getByRole("button"));
    view.rerender(<AddAnotherButton ready onAdd={onAdd}>Add Another</AddAnotherButton>);
    fireEvent.click(screen.getByRole("button"));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it("allows retrying after the temporary error clears", () => {
    vi.useFakeTimers();
    const onAdd = vi.fn();
    render(<AddAnotherButton ready={false} onAdd={onAdd}>Add Another</AddAnotherButton>);
    fireEvent.click(screen.getByRole("button"));
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByRole("button"));
    expect(onAdd).not.toHaveBeenCalled();
  });
});