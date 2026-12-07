import { describe, it, expect } from "vitest";
import { validateInput } from "@/lib/validate";

const valid = {
  usableSpots: "2",
  budget: "30000",
  targetMonths: "36",
  plugInVisitsPerDay: "10",
  adoption: "30",
  totalKw: "14",
};

describe("validateInput", () => {
  it("accepts a complete valid form and converts adoption to a fraction", () => {
    const r = validateInput(valid);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.usableSpots).toBe(2);
      expect(r.value.budget).toBe(30000);
      expect(r.value.targetMonths).toBe(36);
      expect(r.value.plugInVisitsPerDay).toBe(10);
      expect(r.value.adoption).toBeCloseTo(0.3, 5);
      expect(r.value.totalKw).toBe(14);
    }
  });

  it("turns blank optional fields into null", () => {
    const r = validateInput({ ...valid, plugInVisitsPerDay: "", adoption: "", totalKw: "" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.plugInVisitsPerDay).toBeNull();
      expect(r.value.adoption).toBeNull();
      expect(r.value.totalKw).toBeNull();
    }
  });

  it("keeps zero visits as zero, not null", () => {
    const r = validateInput({ ...valid, plugInVisitsPerDay: "0" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.plugInVisitsPerDay).toBe(0);
  });

  it("requires the mandatory fields", () => {
    const r = validateInput({ ...valid, usableSpots: "", budget: "", targetMonths: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.usableSpots).toBeDefined();
      expect(r.errors.budget).toBeDefined();
      expect(r.errors.targetMonths).toBeDefined();
    }
  });

  it("rejects non-integer spots and months", () => {
    const r = validateInput({ ...valid, usableSpots: "2,5", targetMonths: "36,5" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.usableSpots).toBeDefined();
      expect(r.errors.targetMonths).toBeDefined();
    }
  });

  it("rejects adoption outside 0 to 100", () => {
    const high = validateInput({ ...valid, adoption: "120" });
    const low = validateInput({ ...valid, adoption: "-5" });
    expect(high.ok).toBe(false);
    expect(low.ok).toBe(false);
    if (!high.ok) expect(high.errors.adoption).toBeDefined();
  });

  it("rejects negative visits and non-positive budget or power", () => {
    const r = validateInput({ ...valid, plugInVisitsPerDay: "-1", budget: "0", totalKw: "0" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.plugInVisitsPerDay).toBeDefined();
      expect(r.errors.budget).toBeDefined();
      expect(r.errors.totalKw).toBeDefined();
    }
  });

  it("rejects text in numeric fields", () => {
    const r = validateInput({ ...valid, budget: "abc" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.budget).toBeDefined();
  });
});