import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import MockDataBadge from "./MockDataBadge";

afterEach(cleanup);

describe("MockDataBadge", () => {
  it("renders nothing when the surface uses real data", () => {
    const { container } = render(<MockDataBadge label="Merch inventory" active={false} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("identifies the sample data surface without making its indicator accessible", () => {
    render(<MockDataBadge label="Merch inventory" active />);

    expect(screen.getByText("Sample data")).toHaveAttribute(
      "title",
      "Merch inventory is showing sample data, not your real data"
    );
    expect(
      screen.getByText("Sample data").querySelector('[aria-hidden="true"]')
    ).toBeInTheDocument();
  });
});
