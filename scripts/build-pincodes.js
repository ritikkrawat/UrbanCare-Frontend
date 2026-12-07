/**
 * Builds public/data/pincodes/<state>.json: { "<district>": { "<pincode>": ["Place", ...] } }
 * for the City and Pincode pickers on the register and edit-profile pages.
 *
 * Source: India Post "All India Pincode Directory" (data.gov.in), published under the
 * Government Open Data License - India. The CSV is not kept in the repo (about 24 MB).
 * Download it from data.gov.in, or the mirror at
 * https://github.com/dropdevrahul/pincodes-india (pincode.csv), then run from the repo root:
 *
 *   node scripts/build-pincodes.js <path/to/pincode.csv>
 *
 * State and district keys are the app's own names from src/shared/utils/statesAndDistrict.js.
 * India Post spells some districts differently, and some newer districts were carved out of
 * older ones the app still lists; DISTRICT_ALIASES maps those. The script prints any app
 * district it found no data for, and any India Post district it did not use.
 * The file name for a state must match stateFileSlug() in src/shared/utils/pincodes.js.
 */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const csvPath = process.argv[2];
const statesPath = process.argv[3] || path.join(root, "src", "shared", "utils", "statesAndDistrict.js");
const outDir = process.argv[4] || path.join(root, "public", "data", "pincodes");
if (!csvPath) {
  console.error("Usage: node scripts/build-pincodes.js <path/to/pincode.csv>");
  process.exit(1);
}

// ── Name matching ────────────────────────────────────────────────────────────
const norm = (s) => s.toLowerCase().replace(/&amp;/g, "and").replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

// App state -> India Post state(s)
const STATE_ALIASES = {
  "Chandigarh (UT)": ["CHANDIGARH"],
  "Dadra and Nagar Haveli (UT)": ["THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU"],
  "Daman and Diu (UT)": ["THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU"],
  "Delhi (NCT)": ["DELHI"],
  "Lakshadweep (UT)": ["LAKSHADWEEP"],
  "Puducherry (UT)": ["PUDUCHERRY"],
  "Jammu and Kashmir": ["JAMMU AND KASHMIR", "LADAKH"], // Kargil and Leh are now in Ladakh
};

// App district -> India Post district(s), for renames and for newer districts carved out of
// the app's (older) district so their post offices still show up somewhere sensible.
const DISTRICT_ALIASES = {
  "Andhra Pradesh": { "Nellore": ["SPSR NELLORE"], "Visakhapatnam": ["VISAKHAPATANAM"], "YSR Kadapa": ["Y.S.R."] },
  "Arunachal Pradesh": {
    "West Siang": ["WEST SIANG", "SHI YOMI"], "East Kameng": ["EAST KAMENG", "PAKKE KESSANG"],
    "Lower Subansiri": ["LOWER SUBANSIRI", "KAMLE"], "Lower Siang": ["LOWER SIANG", "LEPARADA"],
  },
  "Delhi (NCT)": {
    "Central Delhi": ["CENTRAL"], "East Delhi": ["EAST"], "North Delhi": ["NORTH"], "North East Delhi": ["NORTH EAST"],
    "North West Delhi": ["NORTH WEST"], "South Delhi": ["SOUTH"], "South East Delhi": ["South East"],
    "South West Delhi": ["SOUTH WEST"], "West Delhi": ["WEST"],
  },
  "Lakshadweep (UT)": Object.fromEntries(
    ["Agatti", "Amini", "Androth", "Bithra", "Chethlath", "Kavaratti", "Kadmath", "Kalpeni", "Kilthan", "Minicoy"]
      .map((island) => [island, ["LAKSHADWEEP DISTRICT"]])
  ),
  "Mizoram": { "Aizawl": ["AIZAWL", "SAITUAL"], "Champhai": ["CHAMPHAI", "KHAWZAWL"], "Lunglei": ["LUNGLEI", "Hnahthial"] },
  "Nagaland": { "Tuensang": ["TUENSANG", "Noklak"] },
  "Assam": { "Kamrup Metropolitan": ["KAMRUP METRO"], "Morigaon": ["MARIGAON"], "South Salmara-Mankachar": ["SOUTH SALMARA MANCACHAR"] },
  "Bihar": { "East Champaran (Motihari)": ["PURBI CHAMPARAN"], "West Champaran": ["PASHCHIM CHAMPARAN"] },
  "Chhattisgarh": { "Bilaspur": ["BILASPUR", "Gaurella Pendra Marwahi"] },
  "Gujarat": {
    "Ahmedabad": ["AHMADABAD"], "Aravalli": ["ARVALLI"], "Banaskantha (Palanpur)": ["BANAS KANTHA"],
    "Dahod": ["DOHAD"], "Dangs (Ahwa)": ["DANG"], "Devbhoomi Dwarka": ["DEVBHUMI DWARKA"],
    "Mehsana": ["MAHESANA"], "Panchmahal (Godhra)": ["PANCH MAHALS"], "Sabarkantha (Himmatnagar)": ["SABAR KANTHA"],
  },
  "Haryana": { "Charkhi Dadri": ["CHARKI DADRI"], "Gurgaon": ["GURUGRAM"], "Mewat": ["NUH"] },
  "Himachal Pradesh": { "Lahaul &amp; Spiti": ["LAHUL AND SPITI"] },
  "Jammu and Kashmir": { "Bandipore": ["BANDIPORA"], "Leh": ["LEH LADAKH"] },
  "Jharkhand": { "East Singhbhum": ["EAST SINGHBUM"], "Hazaribag": ["HAZARIBAGH"], "Sahibganj": ["SAHEBGANJ"], "Seraikela-Kharsawan": ["SARAIKELA KHARSAWAN"] },
  "Karnataka": {
    "Bagalkot": ["BAGALKOTE"], "Bengaluru (Bangalore) Rural": ["BENGALURU RURAL"], "Bengaluru (Bangalore) Urban": ["BENGALURU URBAN"],
    "Chamarajanagar": ["CHAMARAJANAGARA"], "Chikballapur": ["CHIKKABALLAPURA"],
  },
  "Madhya Pradesh": { "Khandwa": ["EAST NIMAR"], "Tikamgarh": ["TIKAMGARH", "Niwari"] },
  "Maharashtra": { "Mumbai City": ["MUMBAI"] },
  "Odisha": { "Angul": ["ANUGUL"], "Balasore": ["BALESHWAR"], "Jajpur": ["JAJAPUR"] },
  "Punjab": {
    "Ferozepur": ["FIROZEPUR"], "Muktsar": ["SRI MUKTSAR SAHIB"], "Sahibzada Ajit Singh Nagar (Mohali)": ["S.A.S Nagar"],
    "Sangrur": ["SANGRUR", "MALERKOTLA"],
  },
  "Rajasthan": { "Sri Ganganagar": ["GANGANAGAR"] },
  "Sikkim": { "East Sikkim": ["EAST DISTRICT"], "North Sikkim": ["NORTH DISTRICT"], "South Sikkim": ["SOUTH DISTRICT"], "West Sikkim": ["WEST DISTRICT"] },
  "Tamil Nadu": {
    "Kanchipuram": ["KANCHIPURAM", "CHENGALPATTU"], "Kancheepuram": ["KANCHIPURAM", "CHENGALPATTU"],
    "Kanyakumari": ["KANNIYAKUMARI"], "Nilgiris": ["THE NILGIRIS"], "Thoothukudi (Tuticorin)": ["TUTICORIN"],
    "Tiruvallur": ["THIRUVALLUR"], "Tiruvarur": ["THIRUVARUR"], "Viluppuram": ["VILLUPURAM", "KALLAKURICHI"],
    "Tirunelveli": ["TIRUNELVELI", "TENKASI"], "Vellore": ["VELLORE", "Ranipet", "Tirupathur"],
    "Nagapattinam": ["NAGAPATTINAM", "MAYILADUTHURAI"],
  },
  "Telangana": {
    "Jagtial": ["Jagitial"], "Jangaon": ["JANGOAN"], "Jayashankar Bhoopalpally": ["JAYASHANKAR BHUPALAPALLY", "Mulugu"],
    "Komaram Bheem Asifabad": ["KUMURAM BHEEM ASIFABAD"], "Medchal": ["MEDCHAL MALKAJGIRI"],
    "Mahabubnagar": ["MAHABUBNAGAR", "Narayanpet"],
  },
  "Uttarakhand": { "Udham Singh Nagar": ["UDAM SINGH NAGAR"] },
  "Uttar Pradesh": {
    "Allahabad": ["PRAYAGRAJ"], "Faizabad": ["AYODHYA"], "Kushinagar (Padrauna)": ["KUSHI NAGAR"],
    "Lakhimpur - Kheri": ["KHERI"], "Sant Kabir Nagar": ["SANT KABEER NAGAR"], "Shamali (Prabuddh Nagar)": ["SHAMLI"],
  },
  "West Bengal": {
    "Burdwan (Bardhaman)": ["PURBA BARDHAMAN", "PASCHIM BARDHAMAN"], "Dakshin Dinajpur (South Dinajpur)": ["DINAJPUR DAKSHIN"],
    "Malda": ["MALDAH"], "North 24 Parganas": ["24 PARAGANAS NORTH"], "South 24 Parganas": ["24 PARAGANAS SOUTH"],
    "Paschim Medinipur (West Medinipur)": ["MEDINIPUR WEST", "Jhargram"], "Purba Medinipur (East Medinipur)": ["MEDINIPUR EAST"],
    "Uttar Dinajpur (North Dinajpur)": ["DINAJPUR UTTAR"],
  },
};

// ── CSV ──────────────────────────────────────────────────────────────────────
const parseLine = (line) => {
  const out = []; let cur = ""; let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur); return out;
};

// "Peddakotla B.O" -> "Peddakotla", "KOTHRUD S.O" -> "Kothrud"
// optional N / E / D prefixes (NDSO, EDSO, DSO, "ND TSO"), then BO SO HO PO TSO GPO BPO
const MARKER = String.raw`(?:N\.?\s?)?(?:E\.?\s?)?(?:D\.?\s?)?(?:B|S|H|P|T\.?\s?S|G\.?\s?P|B\.?\s?P)\.?\s?O\.?`;
const OFFICE_MARKER = new RegExp(String.raw`(?:\s+|(?<=\)))${MARKER}(?=$|[\s(-]).*$`);
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(./-])([a-z])/g, (m, p, c) => p + c.toUpperCase());
const cleanPlace = (raw) => {
  // Drop the office-type marker (B.O, S.O, H.O, GPO, DSO, NDSO, EDSO, BPO, P.O, TSO, MDG) and any
  // qualifier after it: "Peth S.O (Pune)", "Saket SO South Delhi", "Sriramnagar S.O(Rajahmundry)",
  // "Madhavaram (kurnool)B.O". Case-sensitive: India Post writes markers in capitals, so ordinary
  // words such as "So" or "Do" in a name are left alone.
  let s = raw.replace(/\s+/g, " ").trim()
    .replace(OFFICE_MARKER, "")
    .replace(/\s+M\.?D\.?G\.?(?=$|[\s(-]).*$/, "")
    .trim();
  if (s === s.toUpperCase()) s = titleCase(s);
  return s;
};

const app = JSON.parse(
  fs.readFileSync(statesPath, "utf8").replace(/^\s*export\s+const\s+statesData\s*=\s*/, "").replace(/;\s*$/, "")
);

const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter(Boolean);
const header = parseLine(lines[0]);
const I = Object.fromEntries(["OfficeName", "Pincode", "District", "StateName"].map((n) => [n, header.indexOf(n)]));

// normState -> normDistrict -> { name, offices: [[place, pincode]] }
const post = {};
let badRows = 0;
for (const line of lines.slice(1)) {
  const r = parseLine(line);
  const pin = (r[I.Pincode] || "").trim();
  if (!/^\d{6}$/.test(pin)) { badRows++; continue; }
  const s = norm(r[I.StateName]), d = norm(r[I.District]);
  post[s] ??= {};
  post[s][d] ??= { name: r[I.District], offices: [] };
  post[s][d].offices.push([cleanPlace(r[I.OfficeName]), pin]);
}

// ── Map app districts to India Post districts ────────────────────────────────
const used = new Set();          // "normState|normDistrict" of India Post districts assigned
const noData = [];               // app districts with nothing found
const report = [];
fs.mkdirSync(outDir, { recursive: true });
// Must match stateFileSlug() in src/shared/utils/pincodes.js
const slug = (s) => s.toLowerCase().replace(/&amp;|&/g, "and").replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let totalBytes = 0;

for (const { state, districts } of app.states) {
  const postStates = (STATE_ALIASES[state] || [state]).map(norm).filter((s) => post[s]);
  // keyed by normalized name so spacing/punctuation differences ("North East  Delhi") still match
  const aliases = Object.fromEntries(Object.entries(DISTRICT_ALIASES[state] || {}).map(([k, v]) => [norm(k), v]));
  const out = {};

  for (const district of districts) {
    let targets = aliases[norm(district)];
    if (!targets) {
      // try the full name, then the part before "(...)", then the part inside it
      const variants = [district, district.replace(/\s*\(.*\)\s*/, ""), (district.match(/\((.*)\)/) || [])[1]].filter(Boolean);
      for (const v of variants) {
        if (postStates.some((ps) => post[ps][norm(v)])) { targets = [v]; break; }
      }
    }
    const places = new Map(); // pincode -> Set(place)
    for (const t of targets || []) {
      for (const ps of postStates) {
        const pd = post[ps][norm(t)];
        if (!pd) continue;
        used.add(`${ps}|${norm(t)}`);
        for (const [place, pin] of pd.offices) {
          if (!places.has(pin)) places.set(pin, new Map());
          places.get(pin).set(place.toLowerCase(), place); // dedupe case-insensitively
        }
      }
    }
    if (!places.size) { noData.push(`${state} / ${district}`); continue; }
    const byPin = {};
    for (const pin of [...places.keys()].sort()) {
      byPin[pin] = [...places.get(pin).values()].sort((a, b) => a.localeCompare(b));
    }
    out[district] = byPin;
  }

  const file = `${slug(state)}.json`;
  const json = JSON.stringify(out);
  fs.writeFileSync(path.join(outDir, file), json);
  totalBytes += Buffer.byteLength(json);
  report.push(`${(Buffer.byteLength(json) / 1024).toFixed(0).padStart(5)} KB  ${file}  (${Object.keys(out).length}/${districts.length} districts)`);
}

// India Post districts never assigned (offices nobody can pick)
const orphan = [];
for (const [ps, ds] of Object.entries(post)) for (const [pd, v] of Object.entries(ds)) {
  if (!used.has(`${ps}|${pd}`)) orphan.push(`${ps} / ${v.name} (${v.offices.length} offices)`);
}

console.log(report.join("\n"));
console.log(`\nTotal: ${(totalBytes / 1024 / 1024).toFixed(2)} MB across ${app.states.length} files (bad rows skipped: ${badRows})`);
console.log(`\nApp districts with no data (${noData.length}):\n  ${noData.join("\n  ") || "none"}`);
console.log(`\nIndia Post districts not assigned (${orphan.length}):\n  ${orphan.join("\n  ") || "none"}`);
