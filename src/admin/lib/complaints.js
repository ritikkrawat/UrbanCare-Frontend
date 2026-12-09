const DAY = 24 * 60 * 60 * 1000;

/** Pending or In Progress: still waiting for the city to act. */
export const isOpen = (c) => c.status === "Pending" || c.status === "In Progress";

/**
 * How long open complaints have been waiting since they were filed. Bands don't overlap:
 * a complaint open for 4 days is only in "3–7 days".
 */
export const AGE_BANDS = [
  { key: "7d", label: "7+ days", minDays: 7, maxDays: Infinity },
  { key: "3d", label: "3–7 days", minDays: 3, maxDays: 7 },
  { key: "1d", label: "1–3 days", minDays: 1, maxDays: 3 },
];

/** The AGE_BANDS key an open complaint falls in, or null (closed, under a day old, or no date). */
export function ageBandOf(c, now = Date.now()) {
  if (!isOpen(c) || !c.createdAt) return null;
  const days = (now - new Date(c.createdAt).getTime()) / DAY;
  if (!(days >= 0)) return null;
  const band = AGE_BANDS.find((b) => days >= b.minDays && days < b.maxDays);
  return band ? band.key : null;
}

/** Has at least one photo or video. */
export const hasMedia = (c) => (c.images?.length || 0) + (c.videos?.length || 0) > 0;

export const MEDIA_FILTERS = [
  { value: "any", label: "Photos or videos" },
  { value: "photos", label: "Has photos" },
  { value: "videos", label: "Has videos" },
  { value: "none", label: "No media" },
];

/** Whether a complaint matches a MEDIA_FILTERS value ("" matches everything). */
export function matchesMedia(c, filter) {
  const photos = c.images?.length || 0;
  const videos = c.videos?.length || 0;
  switch (filter) {
    case "any": return photos + videos > 0;
    case "photos": return photos > 0;
    case "videos": return videos > 0;
    case "none": return photos + videos === 0;
    default: return true;
  }
}

/** Every complaint filter, all off. "" always means "any". */
export const EMPTY_FILTERS = {
  search: "",
  status: "",
  priority: "",
  category: "",
  subCategory: "",
  officer: "", // officer id, or "none" for unassigned
  state: "",
  city: "",
  age: "", // AGE_BANDS key
  media: "", // MEDIA_FILTERS value
  notes: "", // "has" | "none"
  filedFrom: "",
  filedTo: "",
};

/** How many filters differ from EMPTY_FILTERS. */
export const countActiveFilters = (f) => Object.keys(EMPTY_FILTERS).filter((k) => (f[k] ?? "") !== EMPTY_FILTERS[k]).length;

/** Whether a complaint passes every filter in `f` (shape of EMPTY_FILTERS). */
export function matchesFilters(c, f, now = Date.now()) {
  const q = (f.search || "").trim().toLowerCase();
  if (q) {
    const haystack = [
      c.registrationNumber, c.category, c.subCategory, c.description, c.userId?.name, c.userId?.email, c.userId?.mobile,
      c.city, c.state, c.pincode,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  if (f.status && c.status !== f.status) return false;
  if (f.priority && c.priority !== f.priority) return false;
  if (f.category && c.category !== f.category) return false;
  if (f.subCategory && c.subCategory !== f.subCategory) return false;
  if (f.officer === "none" && c.assignedOfficer) return false;
  if (f.officer && f.officer !== "none" && c.assignedOfficer?._id !== f.officer) return false;
  if (f.state && c.state !== f.state) return false;
  if (f.city && c.city !== f.city) return false;
  if (f.age && ageBandOf(c, now) !== f.age) return false;
  if (f.media && !matchesMedia(c, f.media)) return false;
  if (f.notes === "has" && hasNoNotes(c)) return false;
  if (f.notes === "none" && !hasNoNotes(c)) return false;
  if (!inDayRange(c.createdAt, f.filedFrom, f.filedTo)) return false;
  return true;
}

/** Sorted distinct non-empty values of `pick(c)`. */
export const distinct = (items, pick) => [...new Set(items.map(pick).filter(Boolean))].sort((a, b) => a.localeCompare(b));

/**
 * Whether the time `iso` falls on or between the days `from` and `to` ("YYYY-MM-DD" from a date
 * input, read as local days; either may be ""). With both empty everything matches; with a range
 * set, a missing time does not.
 */
export function inDayRange(iso, from, to) {
  if (!from && !to) return true;
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  if (from && t < new Date(`${from}T00:00:00`).getTime()) return false;
  if (to && t > new Date(`${to}T23:59:59.999`).getTime()) return false;
  return true;
}

/** No admin note yet. */
export const hasNoNotes = (c) => !(c.adminNotes?.length > 0);
