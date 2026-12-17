import { describe, expect, it } from "vitest";
import { toFeatureList, toFeatureString } from "../src/utils/features";

describe("toFeatureList", () => {
  it("splits the stored string on _b and trims each feature", () => {
    expect(toFeatureList("Cart and checkout_b Stripe payments_b Admin dashboard")).toEqual([
      "Cart and checkout",
      "Stripe payments",
      "Admin dashboard",
    ]);
  });

  it("drops empty pieces", () => {
    expect(toFeatureList("_b A_b  _b B_b")).toEqual(["A", "B"]);
  });

  it("returns [] when there are no features", () => {
    expect(toFeatureList(undefined)).toEqual([]);
    expect(toFeatureList(null)).toEqual([]);
    expect(toFeatureList("")).toEqual([]);
  });
});

describe("toFeatureString", () => {
  it("joins the list with _b, the way the site splits it", () => {
    expect(toFeatureString(["A", "B"])).toBe("A_b B");
  });

  it("trims features and drops blank or missing entries", () => {
    expect(toFeatureString(["  A ", "", "   ", undefined, "B"])).toBe("A_b B");
  });

  it("returns an empty string for no list", () => {
    expect(toFeatureString(undefined)).toBe("");
    expect(toFeatureString([])).toBe("");
  });

  it("round-trips with toFeatureList", () => {
    const stored = "Cart_b Stripe payments_b Admin dashboard";
    expect(toFeatureString(toFeatureList(stored))).toBe(stored);
  });
});
