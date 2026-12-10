import { describe, expect, it } from "vitest";
import { advanceDueDate } from "./repeat.js";

describe("advanceDueDate", () => {
  it("advances one day for daily", () => {
    expect(advanceDueDate("2026-12-10", "daily")).toBe("2026-12-11");
    expect(advanceDueDate("2026-12-31", "daily")).toBe("2027-01-01");
  });

  it("advances seven days for weekly", () => {
    expect(advanceDueDate("2026-12-10", "weekly")).toBe("2026-12-17");
  });

  it("advances one month for monthly, clamping to the last day", () => {
    expect(advanceDueDate("2026-12-10", "monthly")).toBe("2027-01-10");
    expect(advanceDueDate("2026-01-31", "monthly")).toBe("2026-02-28");
    expect(advanceDueDate("2026-12-31", "monthly")).toBe("2027-01-31");
  });

  it("returns null when the task does not repeat", () => {
    expect(advanceDueDate("2026-12-10", "none")).toBeNull();
  });
});
