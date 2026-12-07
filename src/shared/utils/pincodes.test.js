import fs from "fs";
import path from "path";
import { renderHook, waitFor } from "@testing-library/react";
import { statesData } from "./statesAndDistrict.js";
import { stateFileSlug, pincodeForCity, useDistrictPlaces } from "./pincodes.js";

const dataDir = path.join(__dirname, "..", "..", "..", "public", "data", "pincodes");
const readState = (state) =>
  JSON.parse(fs.readFileSync(path.join(dataDir, `${stateFileSlug(state)}.json`), "utf8"));

describe("pincode data files", () => {
  test.each(statesData.states.map((s) => [s.state, s.districts]))(
    "%s has places for every district in the dropdown",
    (state, districts) => {
      const data = readState(state);
      const missing = districts.filter((d) => !Object.keys(data[d] || {}).length);
      expect(missing).toEqual([]);
      for (const d of districts) {
        for (const [pin, places] of Object.entries(data[d])) {
          expect(pin).toMatch(/^\d{6}$/);
          expect(places.length).toBeGreaterThan(0);
        }
      }
    }
  );
});

describe("pincodeForCity", () => {
  test("fills the place's pincode", () => {
    expect(pincodeForCity(["411038"], "", "")).toBe("411038");
  });
  test("keeps the current pincode if it is one of the place's pincodes", () => {
    expect(pincodeForCity(["411001", "411002"], "411002", "")).toBe("411002");
  });
  test("replaces a pincode that does not belong to the place", () => {
    expect(pincodeForCity(["411001", "411002"], "560001", "")).toBe("411001");
  });
  test("clears an auto-filled pincode when the city no longer matches", () => {
    expect(pincodeForCity([], "411038", "411038")).toBe("");
  });
  test("keeps a pincode the user typed when the city does not match", () => {
    expect(pincodeForCity([], "411038", "")).toBe("411038");
  });
});

describe("useDistrictPlaces", () => {
  afterEach(() => { jest.restoreAllMocks(); });

  test("loads the state's file once and lists the district's places", async () => {
    const maharashtra = readState("Maharashtra");
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => maharashtra });

    const { result, rerender } = renderHook(({ district }) => useDistrictPlaces("Maharashtra", district), {
      initialProps: { district: "Pune" },
    });
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith("/data/pincodes/maharashtra.json");
    expect(result.current.pincodesFor("kothrud")).toEqual(["411038"]);
    expect(result.current.pincodesFor("  Kothrud ")).toEqual(["411038"]);
    expect(result.current.pincodesFor("Not a place")).toEqual([]);
    expect(result.current.places.find((p) => p.name === "Kothrud")).toEqual({ name: "Kothrud", pincodes: ["411038"] });
    expect(result.current.pincodes).toContain("411038");

    // another district of the same state comes from the cached file
    rerender({ district: "Nagpur" });
    expect(result.current.places.length).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("returns empty lists without a district", () => {
    const { result } = renderHook(() => useDistrictPlaces("", ""));
    expect(result.current).toMatchObject({ loading: false, places: [], pincodes: [] });
  });

  test("returns empty lists if the file cannot be loaded", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 404 });

    const { result } = renderHook(() => useDistrictPlaces("Goa", "North Goa"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.places).toEqual([]);
    expect(result.current.pincodesFor("Panaji")).toEqual([]);
  });
});
