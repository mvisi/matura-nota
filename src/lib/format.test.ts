import { describe, expect, it } from "vitest";
import { esc, sentenceCase, signed } from "./format";

describe("format", () => {
  it("sentence-cases subject names but keeps codes and proper names", () => {
    expect(sentenceCase("GJUHË SHQIPE DHE LETËRSI PËR GJIMNAZIN")).toBe("Gjuhë shqipe dhe letërsi për gjimnazin");
    expect(sentenceCase("ANGLISHT (B2)")).toBe("Anglisht (B2)");
    expect(sentenceCase("ELEKTRONIKË (HARRY FULTZ)")).toBe("Elektronikë (Harry Fultz)");
    expect(sentenceCase("RRJETE TË DHËNASH (PILOT-GIZ)")).toBe("Rrjete të dhënash (Pilot-GIZ)");
  });

  it("signs deltas", () => {
    expect(signed(0.01)).toMatch(/^±/);
    expect(signed(2.04).startsWith("+")).toBe(true);
    expect(signed(-1).startsWith("−")).toBe(true);
  });

  it("escapes tooltip text", () => {
    expect(esc('<b>"x"</b>')).not.toContain("<");
  });
});
