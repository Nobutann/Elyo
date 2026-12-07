import { describe, it, expect } from "vitest";
import { validateInput, toRawForm } from "@/lib/validate";

const valid = {
  usableSpots: "2",
  budget: "30000",
  targetMonths: "36",
  plugInVisitsPerDay: "10",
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
      expect(r.value.totalKw).toBe(14);
    }
  });

  it("turns blank optional fields into null", () => {
    const r = validateInput({ ...valid, plugInVisitsPerDay: "", totalKw: "" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.plugInVisitsPerDay).toBeNull();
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

describe("toRawForm", () => {
  it("converts numbers to text and null to an empty string", () => {
    expect(
      toRawForm({
        usableSpots: 2,
        budget: 30000,
        targetMonths: 36,
        plugInVisitsPerDay: null,
        totalKw: 14,
      }),
    ).toEqual({
      usableSpots: "2",
      budget: "30000",
      targetMonths: "36",
      plugInVisitsPerDay: "",
      totalKw: "14",
    });
  });

  it("round-trips through validateInput", () => {
    const value = {
      usableSpots: 2,
      budget: 30000,
      targetMonths: 36,
      plugInVisitsPerDay: 0,
      totalKw: null,
    };
    const r = validateInput(toRawForm(value));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual(value);
  });
});