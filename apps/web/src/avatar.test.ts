import { describe, expect, it } from "vitest";
import { displayNameFor, initialsFor } from "./avatar";

describe("avatar", () => {
  it("uses the display name when set", () => {
    expect(displayNameFor("Ana Souza", "ana@example.com")).toBe("Ana Souza");
    expect(initialsFor("Ana Souza", "ana@example.com")).toBe("AS");
  });

  it("falls back to the email prefix with a single initial", () => {
    expect(displayNameFor(null, "viniciusfmk36@gmail.com")).toBe("viniciusfmk36");
    expect(initialsFor(null, "viniciusfmk36@gmail.com")).toBe("V");
  });

  it("takes initials from the first two words", () => {
    expect(initialsFor("Mary Jane Watson", "mj@example.com")).toBe("MJ");
    expect(initialsFor("Ana", "ana@example.com")).toBe("A");
    expect(initialsFor(null, "ana.souza@example.com")).toBe("AS");
  });
});
