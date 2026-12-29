import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  daysUntilIso,
  formatTurkishDayLabel,
  getIstanbulDateString,
  getIstanbulWeekRange,
  parseIsoDateUtc,
} from "./istanbul";

describe("Istanbul Time & Week Helpers", () => {
  it("resolves Europe/Istanbul day across UTC midnight boundary (22:30 UTC -> next day in Istanbul)", () => {
    const instant = new Date("2026-12-29T22:30:00.000Z"); // 01:30 on Dec 30 in Istanbul
    expect(getIstanbulDateString(instant)).toBe("2026-12-30");
  });

  it("keeps same calendar day before 21:00 UTC (20:59 UTC -> 23:59 Istanbul)", () => {
    const instant = new Date("2026-12-29T20:59:59.000Z");
    expect(getIstanbulDateString(instant)).toBe("2026-12-29");
  });

  it("computes Monday-to-Sunday week range accurately even when anchor is Sunday", () => {
    // 2027-01-03 is Sunday
    const week = getIstanbulWeekRange("2027-01-03");
    expect(week.startDate).toBe("2026-12-28");
    expect(week.endDate).toBe("2027-01-03");
    expect(week.days).toHaveLength(7);
    expect(week.days[0]).toBe("2026-12-28");
    expect(week.days[6]).toBe("2027-01-03");
  });

  it("adds positive and negative days across leap/year boundaries", () => {
    expect(addDaysIso("2028-02-28", 1)).toBe("2028-02-29"); // 2028 is leap year (LGS year!)
    expect(addDaysIso("2028-02-28", 2)).toBe("2028-03-01");
    expect(addDaysIso("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("rejects invalid calendar dates", () => {
    expect(() => parseIsoDateUtc("2027-02-29")).toThrow();
    expect(() => parseIsoDateUtc("29-12-2026")).toThrow();
  });

  it("calculates days until target date and formats Turkish labels", () => {
    expect(daysUntilIso("2026-12-29", "2028-06-04")).toBe(523);
    expect(formatTurkishDayLabel("2026-12-29", true)).toBe("29 Aralık Salı");
  });
});
