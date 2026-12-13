import { describe, expect, it } from "vitest";
import {
  addDays,
  monthRange,
  nowDateTime,
  toDbDateTime,
  today,
} from "../src/lib/date";
import { newCardId, newDeckId } from "../src/lib/id";
import { nextReviewInterval } from "../src/lib/srs";

describe("srs", () => {
  // 旧 CardService#calcNextReviewInterval: round((2 * count - 1 + interval) * difficulty)
  it.each([
    [1, 0, 3, 1],
    [2, 1, 3, 4],
    [3, 4, 7, 8], // (6-1+4)*0.9 = 8.1
    [4, 8, 12, 12], // (8-1+8)*0.8 = 12
    [5, 12, 20, 15], // (10-1+12)*0.7 = 14.7
    [2, 1, 10, 3], // (4-1+1)*0.8 = 3.2
  ])(
    "count=%i interval=%i time=%i -> %i",
    (count, interval, time, expected) => {
      expect(nextReviewInterval(count, interval, time)).toBe(expected);
    },
  );
});

describe("date", () => {
  it("JST で日付が切り替わる", () => {
    // 2026-01-01T14:59:59Z = JST 23:59:59、15:00:00Z = 翌日 00:00:00
    expect(today(Date.parse("2026-01-01T14:59:59Z"))).toBe("2026-01-01");
    expect(today(Date.parse("2026-01-01T15:00:00Z"))).toBe("2026-01-02");
    expect(nowDateTime(Date.parse("2026-01-01T15:00:00Z"))).toBe(
      "2026-01-02 00:00:00",
    );
  });

  it("addDays は月・年を跨ぐ", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("monthRange", () => {
    expect(monthRange(2026, 12)).toEqual({
      start: "2026-12-01",
      end: "2027-01-01",
    });
  });

  it("旧エクスポートの日時形式を正規化する", () => {
    expect(toDbDateTime("2026-01-02T03:04:05")).toBe("2026-01-02 03:04:05");
    expect(toDbDateTime("2026-01-02T03:04:05.123456")).toBe(
      "2026-01-02 03:04:05",
    );
    expect(toDbDateTime("2026-01-02T03:04")).toBe("2026-01-02 03:04:00");
    expect(() => toDbDateTime("2026/01/02")).toThrow();
  });
});

describe("id", () => {
  it("Base62 の固定長 ID", () => {
    expect(newDeckId()).toMatch(/^[0-9a-zA-Z]{12}$/);
    expect(newCardId()).toMatch(/^[0-9a-zA-Z]{16}$/);
  });
});
