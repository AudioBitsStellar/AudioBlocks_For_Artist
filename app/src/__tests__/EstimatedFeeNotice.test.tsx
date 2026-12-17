import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import EstimatedFeeNotice from "@/components/common/wallet/EstimatedFeeNotice";

describe("EstimatedFeeNotice", () => {
  it("shows a loading message while the estimate is pending", () => {
    render(<EstimatedFeeNotice estimate={null} isLoading={true} error={null} refetch={vi.fn()} />);

    expect(screen.getByText("Estimating network fee...")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a loading message when there is no estimate yet, even if isLoading is false", () => {
    render(<EstimatedFeeNotice estimate={null} isLoading={false} error={null} refetch={vi.fn()} />);

    expect(screen.getByText("Estimating network fee...")).toBeInTheDocument();
  });

  it("shows the resolved estimate once loaded", () => {
    render(
      <EstimatedFeeNotice estimate="~0.05 XLM" isLoading={false} error={null} refetch={vi.fn()} />
    );

    expect(screen.getByText("Est. gas: ~0.05 XLM")).toBeInTheDocument();
  });

  it("surfaces an error as an alert with a retry control", () => {
    const refetch = vi.fn();
    render(
      <EstimatedFeeNotice
        estimate={null}
        isLoading={false}
        error={new Error("network error")}
        refetch={refetch}
      />
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Unable to estimate fees. Try again before submitting.");

    const retryButton = screen.getByRole("button", { name: "Retry fee estimate" });
    fireEvent.click(retryButton);
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("prefers the error message over a stale estimate", () => {
    render(
      <EstimatedFeeNotice
        estimate="~0.05 XLM"
        isLoading={false}
        error={new Error("network error")}
        refetch={vi.fn()}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to estimate fees. Try again before submitting."
    );
    expect(screen.queryByText(/Est\. gas/)).not.toBeInTheDocument();
  });

  it("has no axe violations in the loading, loaded and error states", async () => {
    const { container: loading } = render(
      <EstimatedFeeNotice estimate={null} isLoading={true} error={null} refetch={vi.fn()} />
    );
    expect(await axe(loading)).toHaveNoViolations();

    const { container: loaded } = render(
      <EstimatedFeeNotice estimate="~0.05 XLM" isLoading={false} error={null} refetch={vi.fn()} />
    );
    expect(await axe(loaded)).toHaveNoViolations();

    const { container: errored } = render(
      <EstimatedFeeNotice
        estimate={null}
        isLoading={false}
        error={new Error("network error")}
        refetch={vi.fn()}
      />
    );
    expect(await axe(errored)).toHaveNoViolations();
  });
});
