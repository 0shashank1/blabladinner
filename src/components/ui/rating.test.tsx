import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Rating } from "./rating";

describe("Rating", () => {
  it("moves the selection with arrow keys", () => {
    const onChange = vi.fn();
    render(<Rating value={1} onChange={onChange} label="Dinner rating" showValueLabel />);

    const group = screen.getByRole("radiogroup", { name: "Dinner rating" });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    fireEvent.keyDown(group, { key: "End" });
    fireEvent.keyDown(group, { key: "Home" });

    expect(onChange.mock.calls.map((call) => call[0])).toEqual([2, 5, 1]);
    expect(screen.getByText("Poor")).toBeInTheDocument();
  });

  it("exposes a read-only summary", () => {
    render(<Rating value={4.5} readOnly label="Host rating" />);
    expect(screen.getByRole("img", { name: "Host rating: 4.5 out of 5" })).toBeInTheDocument();
  });
});
