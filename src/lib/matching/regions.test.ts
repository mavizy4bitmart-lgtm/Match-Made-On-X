import { describe, expect, it } from "vitest";
import { COUNTRY_CODES, namesOf } from "@/lib/profile/places-and-languages";
import { countriesNear, regionOf, REGIONS } from "./regions";

describe("regions", () => {
  it("hold every country people can choose exactly once", () => {
    const grouped = REGIONS.flatMap(({ countries }) => countries);
    expect(grouped.toSorted()).toEqual(COUNTRY_CODES.toSorted());
  });

  it("all have a name", () => {
    const nameOf = namesOf("region", "en");
    for (const { code } of REGIONS) expect(nameOf(code)).toBeTruthy();
  });

  it("group neighbours", () => {
    expect(regionOf("NG")).toBe(regionOf("KE"));
    expect(regionOf("NG")).not.toBe(regionOf("EG"));
    expect(countriesNear("KZ")).toEqual(["KG", "KZ", "TJ", "TM", "UZ"]);
  });
});
