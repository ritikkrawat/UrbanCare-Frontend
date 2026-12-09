import {
  ageBandOf, countActiveFilters, distinct, EMPTY_FILTERS, hasMedia, hasNoNotes, inDayRange, isOpen, matchesFilters, matchesMedia,
} from "./complaints";

describe("matchesFilters", () => {
  const officerA = { _id: "o1", name: "Asha" };
  const c = {
    registrationNumber: "CMP123456",
    category: "Traffic & Roads",
    subCategory: "Potholes",
    description: "Big pothole near the school",
    userId: { name: "Arjun Mehta", email: "arjun@example.com", mobile: "9000000001" },
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
    priority: "High",
    status: "In Progress",
    assignedOfficer: officerA,
    images: ["a.jpg"],
    videos: [],
    adminNotes: [{ text: "Sent crew" }],
    createdAt: new Date("2026-12-01T10:00:00").toISOString(),
    resolvedAt: undefined,
  };
  const NOW = new Date("2026-12-09T12:00:00").getTime();
  const pass = (f) => matchesFilters(c, { ...EMPTY_FILTERS, ...f }, NOW);

  it("passes with no filters", () => {
    expect(pass({})).toBe(true);
  });

  it("searches reg. no., people, places and text, ignoring case", () => {
    ["cmp123", "ARJUN", "9000000001", "pune", "maharashtra", "411001", "pothole", "school"].forEach((search) =>
      expect(pass({ search })).toBe(true)
    );
    expect(pass({ search: "kolkata" })).toBe(false);
    expect(pass({ search: "   " })).toBe(true);
  });

  it("matches each exact-value filter", () => {
    expect(pass({ status: "In Progress", priority: "High", category: "Traffic & Roads", subCategory: "Potholes" })).toBe(true);
    expect(pass({ state: "Maharashtra", city: "Pune" })).toBe(true);
    expect(pass({ status: "Pending" })).toBe(false);
    expect(pass({ priority: "Low" })).toBe(false);
    expect(pass({ subCategory: "Road damaged" })).toBe(false);
    expect(pass({ city: "Mumbai" })).toBe(false);
  });

  it("filters by officer, including unassigned", () => {
    expect(pass({ officer: "o1" })).toBe(true);
    expect(pass({ officer: "o2" })).toBe(false);
    expect(pass({ officer: "none" })).toBe(false);
    expect(matchesFilters({ ...c, assignedOfficer: null }, { ...EMPTY_FILTERS, officer: "none" }, NOW)).toBe(true);
  });

  it("filters by waiting time, media and notes", () => {
    expect(pass({ age: "7d" })).toBe(true); // open, filed 8 days before NOW
    expect(pass({ age: "1d" })).toBe(false);
    expect(pass({ media: "photos" })).toBe(true);
    expect(pass({ media: "videos" })).toBe(false);
    expect(pass({ notes: "has" })).toBe(true);
    expect(pass({ notes: "none" })).toBe(false);
  });

  it("filters by the filed day range", () => {
    expect(pass({ filedFrom: "2026-12-01", filedTo: "2026-12-01" })).toBe(true);
    expect(pass({ filedFrom: "2026-12-02" })).toBe(false);
  });
});

describe("countActiveFilters / distinct", () => {
  it("counts filters that are on", () => {
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0);
    expect(countActiveFilters({ ...EMPTY_FILTERS, status: "Pending", city: "Pune", filedFrom: "2026-12-01" })).toBe(3);
  });

  it("lists distinct sorted values, skipping blanks", () => {
    expect(distinct([{ c: "Pune" }, { c: "" }, { c: "Agra" }, { c: "Pune" }, {}], (x) => x.c)).toEqual(["Agra", "Pune"]);
  });
});

describe("matchesMedia", () => {
  const none = {};
  const photo = { images: ["a.jpg"] };
  const video = { videos: ["a.mp4"] };
  const both = { images: ["a.jpg"], videos: ["a.mp4"] };

  it("matches everything with no filter", () => {
    [none, photo, video, both].forEach((c) => expect(matchesMedia(c, "")).toBe(true));
  });

  it("filters by photos, videos, either or none", () => {
    expect([none, photo, video, both].map((c) => matchesMedia(c, "any"))).toEqual([false, true, true, true]);
    expect([none, photo, video, both].map((c) => matchesMedia(c, "photos"))).toEqual([false, true, false, true]);
    expect([none, photo, video, both].map((c) => matchesMedia(c, "videos"))).toEqual([false, false, true, true]);
    expect([none, photo, video, both].map((c) => matchesMedia(c, "none"))).toEqual([true, false, false, false]);
  });
});

describe("inDayRange", () => {
  // Built from local times so the test passes in any time zone.
  const at = (local) => new Date(local).toISOString();

  it("matches everything when no range is set, even a missing time", () => {
    expect(inDayRange(undefined, "", "")).toBe(true);
    expect(inDayRange(at("2026-12-05T10:00:00"), "", "")).toBe(true);
  });

  it("includes the whole first and last day (local time)", () => {
    expect(inDayRange(at("2026-12-05T00:00:00"), "2026-12-05", "2026-12-07")).toBe(true);
    expect(inDayRange(at("2026-12-07T23:59:59"), "2026-12-05", "2026-12-07")).toBe(true);
    expect(inDayRange(at("2026-12-04T23:59:59"), "2026-12-05", "2026-12-07")).toBe(false);
    expect(inDayRange(at("2026-12-08T00:00:00"), "2026-12-05", "2026-12-07")).toBe(false);
  });

  it("works with only one end, and rejects missing or bad times once a range is set", () => {
    expect(inDayRange(at("2027-03-01T12:00:00"), "2026-12-05", "")).toBe(true);
    expect(inDayRange(at("2020-01-01T12:00:00"), "", "2026-12-07")).toBe(true);
    expect(inDayRange(undefined, "2026-12-05", "")).toBe(false);
    expect(inDayRange("not a date", "", "2026-12-07")).toBe(false);
  });
});

const NOW = new Date("2026-12-09T12:00:00Z").getTime();
const DAY = 24 * 60 * 60 * 1000;
const filed = (daysAgo, status = "Pending") => ({ status, createdAt: new Date(NOW - daysAgo * DAY).toISOString() });

describe("isOpen", () => {
  it("is true for Pending and In Progress only", () => {
    expect(isOpen({ status: "Pending" })).toBe(true);
    expect(isOpen({ status: "In Progress" })).toBe(true);
    expect(isOpen({ status: "Resolved" })).toBe(false);
    expect(isOpen({ status: "Closed" })).toBe(false);
  });
});

describe("ageBandOf", () => {
  it("puts open complaints in one band by days waiting", () => {
    expect(ageBandOf(filed(0.5), NOW)).toBe(null);
    expect(ageBandOf(filed(1), NOW)).toBe("1d");
    expect(ageBandOf(filed(2.9), NOW)).toBe("1d");
    expect(ageBandOf(filed(3), NOW)).toBe("3d");
    expect(ageBandOf(filed(6.99, "In Progress"), NOW)).toBe("3d");
    expect(ageBandOf(filed(7), NOW)).toBe("7d");
    expect(ageBandOf(filed(120), NOW)).toBe("7d");
  });

  it("ignores resolved / closed complaints and bad dates", () => {
    expect(ageBandOf(filed(10, "Resolved"), NOW)).toBe(null);
    expect(ageBandOf(filed(10, "Closed"), NOW)).toBe(null);
    expect(ageBandOf({ status: "Pending" }, NOW)).toBe(null);
    expect(ageBandOf({ status: "Pending", createdAt: "not a date" }, NOW)).toBe(null);
    expect(ageBandOf(filed(-2), NOW)).toBe(null);
  });
});

describe("hasMedia / hasNoNotes", () => {
  it("checks photos and videos", () => {
    expect(hasMedia({})).toBe(false);
    expect(hasMedia({ images: [], videos: [] })).toBe(false);
    expect(hasMedia({ images: ["a.jpg"] })).toBe(true);
    expect(hasMedia({ videos: ["a.mp4"] })).toBe(true);
  });

  it("checks admin notes", () => {
    expect(hasNoNotes({})).toBe(true);
    expect(hasNoNotes({ adminNotes: [] })).toBe(true);
    expect(hasNoNotes({ adminNotes: [{ text: "x" }] })).toBe(false);
  });
});
