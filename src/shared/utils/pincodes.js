import { useEffect, useMemo, useState } from "react";

/*
 * Places (post office areas, towns and villages) and their pincodes for each district.
 * One JSON file per state in public/data/pincodes/, built by scripts/build-pincodes.js from
 * India Post's All India Pincode Directory (data.gov.in, Government Open Data License - India).
 * File shape: { "<district>": { "<pincode>": ["Place", ...] } }
 */

// Must match slug() in scripts/build-pincodes.js
export const stateFileSlug = (state) =>
  state.toLowerCase()
    .replace(/&amp;|&/g, "and")
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const cache = new Map(); // state -> Promise of that state's data

const loadState = (state) => {
  if (!cache.has(state)) {
    const request = fetch(`${process.env.PUBLIC_URL}/data/pincodes/${stateFileSlug(state)}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load places for ${state} (HTTP ${res.status})`);
        return res.json();
      })
      .catch((err) => {
        cache.delete(state); // let a later render try again
        throw err;
      });
    cache.set(state, request);
  }
  return cache.get(state);
};

const EMPTY = {};

/**
 * Places and pincodes for one district.
 * Returns { loading, places: [{ name, pincodes }], pincodes: [...], pincodesFor(name) }.
 * If the data cannot be loaded, the lists are empty and the fields still work as free text.
 */
export const useDistrictPlaces = (state, district) => {
  const [loaded, setLoaded] = useState({ state: null, data: null });

  useEffect(() => {
    if (!state) return undefined;
    let cancelled = false;
    loadState(state)
      .then((data) => { if (!cancelled) setLoaded({ state, data }); })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setLoaded({ state, data: null });
      });
    return () => { cancelled = true; };
  }, [state]);

  const ready = loaded.state === state;
  const byPin = (ready && district && loaded.data?.[district]) || EMPTY;

  return useMemo(() => {
    const byName = new Map(); // lower-case name -> { name, pincodes }
    for (const [pin, names] of Object.entries(byPin)) {
      for (const name of names) {
        const key = name.toLowerCase();
        if (!byName.has(key)) byName.set(key, { name, pincodes: [] });
        byName.get(key).pincodes.push(pin);
      }
    }
    return {
      loading: Boolean(state && district && !ready),
      places: [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)),
      pincodes: Object.keys(byPin),
      pincodesFor: (name) => byName.get((name || "").trim().toLowerCase())?.pincodes || [],
    };
  }, [byPin, state, district, ready]);
};

/**
 * The pincode to show after the city changes.
 * Picks the place's pincode when the city matches a known place (keeping the current one if
 * it is already one of that place's pincodes). If the city no longer matches and the current
 * pincode was filled in automatically, clears it; a pincode the user typed is kept.
 */
export const pincodeForCity = (matches, currentPincode, autoFilledPincode) => {
  if (matches.length) return matches.includes(currentPincode) ? currentPincode : matches[0];
  if (currentPincode && currentPincode === autoFilledPincode) return "";
  return currentPincode;
};
