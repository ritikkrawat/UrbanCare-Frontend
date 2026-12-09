import { formatDuration } from "./format";

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("formatDuration", () => {
  it("shows under a minute as < 1 min, and bad input as 0", () => {
    expect(formatDuration(0)).toBe("< 1 min");
    expect(formatDuration(59 * 1000)).toBe("< 1 min");
    expect(formatDuration(-5 * MIN)).toBe("< 1 min");
    expect(formatDuration(undefined)).toBe("< 1 min");
    expect(formatDuration(NaN)).toBe("< 1 min");
  });

  it("uses minutes under an hour", () => {
    expect(formatDuration(MIN)).toBe("1 min");
    expect(formatDuration(59 * MIN + 59 * 1000)).toBe("59 min");
  });

  it("uses hours and minutes under a day, dropping zero minutes", () => {
    expect(formatDuration(HOUR)).toBe("1 h");
    expect(formatDuration(5 * HOUR + 20 * MIN)).toBe("5 h 20 min");
    expect(formatDuration(23 * HOUR + 59 * MIN)).toBe("23 h 59 min");
  });

  it("uses days and hours from a day on, dropping zero hours", () => {
    expect(formatDuration(DAY)).toBe("1 d");
    expect(formatDuration(6 * DAY + 2 * HOUR + 40 * MIN)).toBe("6 d 2 h");
    expect(formatDuration(45 * DAY)).toBe("45 d");
  });
});
