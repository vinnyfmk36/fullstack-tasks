import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductivityChart } from "./ProductivityChart";
import type { ProductivityStats } from "../types";

function stats(overrides: Partial<ProductivityStats> = {}): ProductivityStats {
  return {
    days: Array.from({ length: 14 }, (_, i) => ({
      date: `2026-11-${String(27 + i).padStart(2, "0")}`,
      completed: i === 13 ? 2 : i === 12 ? 1 : 0,
    })),
    streak: 2,
    totalCompleted: 3,
    ...overrides,
  };
}

describe("ProductivityChart", () => {
  it("shows the streak and the 14-day total", () => {
    render(<ProductivityChart stats={stats()} />);
    expect(screen.getByText("Last 14 days")).toBeInTheDocument();
    expect(screen.getByText("2-day streak")).toBeInTheDocument();
    expect(screen.getByText(/3 completed in the last 14 days/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Completed tasks per day/)).toBeInTheDocument();
  });

  it("shows an empty state until the first task is completed", () => {
    render(
      <ProductivityChart
        stats={stats({ days: Array.from({ length: 14 }, (_, i) => ({ date: `2026-11-${27 + i}`, completed: 0 })), streak: 0, totalCompleted: 0 })}
      />,
    );
    expect(screen.getByText(/Complete a task to start your chart/)).toBeInTheDocument();
    expect(screen.queryByText(/-day streak/)).not.toBeInTheDocument();
  });

  it("renders nothing when there are no stats yet", () => {
    const { container } = render(<ProductivityChart stats={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
