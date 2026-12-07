import { describe, it, expect } from "vitest";
import { parseNumberField } from "@/lib/form";

describe("parseNumberField", () => {
  it("returns empty for blank input", () => {
    expect(parseNumberField("")).toEqual({ status: "empty" });
    expect(parseNumberField("   ")).toEqual({ status: "empty" });
  });

  it("keeps zero as a real value", () => {
    expect(parseNumberField("0")).toEqual({ status: "ok", value: 0 });
  });

  it("parses integers and decimals with dot or comma", () => {
    expect(parseNumberField("10")).toEqual({ status: "ok", value: 10 });
    expect(parseNumberField("1,5")).toEqual({ status: "ok", value: 1.5 });
    expect(parseNumberField("1.5")).toEqual({ status: "ok", value: 1.5 });
  });

  it("parses pt-BR thousands separator when a comma is present", () => {
    expect(parseNumberField("1.500,50")).toEqual({ status: "ok", value: 1500.5 });
  });

  it("returns invalid for text and malformed numbers", () => {
    expect(parseNumberField("abc")).toEqual({ status: "invalid" });
    expect(parseNumberField("1,2,3")).toEqual({ status: "invalid" });
    expect(parseNumberField("12a")).toEqual({ status: "invalid" });
  });
});