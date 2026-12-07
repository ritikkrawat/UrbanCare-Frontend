import { useState, useEffect, useRef } from "react";
import Topbar from "../../components/TopBar/topBar.jsx";
import Head from "../../components/Head/head.jsx";
import MainNavbar from "../../components/MainNavbar/mainNavbar.jsx";
import Sidebar from "../../components/Sidebar/sidebar.jsx";
import { useNavigate } from "react-router-dom";
import { statesData } from "../../../shared/utils/statesAndDistrict.js";
import { useDistrictPlaces, pincodeForCity } from "../../../shared/utils/pincodes.js";
import "./editProfile.css";
import { useToast, ToastContainer } from "../../../shared/components/toast.jsx";
import SearchableSelect from "../../../shared/components/searchableSelect.jsx";

const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const icons = {
  edit:      "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  lock:      "M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z M7 11V7a5 5 0 0 1 10 0v4",
  trash:     "M3 6h18 M19 6l-1 14H6L5 6 M10 11v6 M14 11v6 M9 6V4h6v2",
  arrowLeft: "M19 12H5 M12 19l-7-7 7-7",
  save:      "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M17 21v-8H7v8 M7 3v5h8",
  menu:      "M3 12h18M3 6h18M3 18h18",
  plus:  "M12 5v14M5 12h14",
};

// ── Nav config for this page ──────────────────────────────────────────────────
const epNavItems = [
  { key: "plus",     label: "Lodge Complaint", icon: icons.plus  },
  { key: "profile",  label: "Edit Profile",    icon: icons.edit  },
  { key: "password", label: "Change Password", icon: icons.lock  },
  { key: "delete",   label: "Delete Account",  icon: icons.trash },
];

const epRoutes = {
  plus: "/complaintForm",
  profile:  "/editProfile",
  password: "/changePassword",
  delete:   "/deleteAccount",
};

// ── Constants ─────────────────────────────────────────────────────────────────
const mandatoryFields = {
  name:   "Name",
  gender: "Gender",
  city:   "City / Town",
  mobile: "Mobile Number",
  email:  "Email Address",
};

const emptyForm = {
  name: "", gender: "", country: "", state: "", district: "", city: "",
  pincode: "", address1: "", address2: "", phone: "", mobile: "", email: "",
};

// ── Edit Profile Content ──────────────────────────────────────────────────────
const EditProfileContent = ({ toast }) => {
  const navigate = useNavigate();
  const [form, setForm]       = useState(emptyForm);
  const [touched, setTouched] = useState({});
  const originalForm          = useRef(null);

  const allStates    = statesData.states.map((s) => s.state);
  const allDistricts = form.state
    ? statesData.states.find((s) => s.state === form.state)?.districts || []
    : [];

  // Places and pincodes for the chosen district: City suggestions and pincode auto-fill
  const districtPlaces = useDistrictPlaces(form.state, form.district);
  const cityPincodes   = districtPlaces.pincodesFor(form.city);
  const autoPincode    = useRef(""); // the pincode we filled in, so we can clear it if the city changes

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = sessionStorage.getItem("token");
        const res = await fetch(
          `${process.env.REACT_APP_API_URL}/api/user/profile`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.status === 401) return;
        const data = await res.json();
        if (res.ok) {
          const fetched = {
            ...emptyForm, ...data.user,
            state:    data.user.state    || "",
            district: data.user.district || "",
            city:     data.user.city     || "",
            pincode:  data.user.pincode  || "",
            address1: data.user.address1 || "",
            address2: data.user.address2 || "",
          };
          setForm(fetched);
          originalForm.current = fetched;
        }
      } catch (err) { console.log(err); }
    };
    fetchProfile();
  }, []);

  const handle = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field) => () =>
    setTouched(prev => ({ ...prev, [field]: true }));

  const handleStateChange = (e) => {
    setForm(prev => ({ ...prev, state: e.target.value, district: "", city: "", pincode: "" }));
    setTouched(prev => ({ ...prev, state: true, district: false, city: false, pincode: false }));
    autoPincode.current = "";
  };

  // A new district has a different set of places and pincodes
  const handleDistrictChange = (e) => {
    setForm(prev => ({ ...prev, district: e.target.value, city: "", pincode: "" }));
    setTouched(prev => ({ ...prev, district: true, city: false, pincode: false }));
    autoPincode.current = "";
  };

  const handleCityChange = (e) => {
    const city    = e.target.value;
    const matches = districtPlaces.pincodesFor(city);
    const pincode = pincodeForCity(matches, form.pincode, autoPincode.current);
    autoPincode.current = matches.length ? pincode : "";
    setForm(prev => ({ ...prev, city, pincode }));
    setTouched(prev => ({ ...prev, city: true }));
  };

  const getFieldError = (field) => {
    if (!touched[field]) return "";
    const val = form[field]?.trim() ?? "";
    if (!val && mandatoryFields[field]) return `${mandatoryFields[field]} is required`;
    if (field === "pincode" && val && !/^\d{6}$/.test(val))  return "Pincode must be 6 digits";
    if (field === "mobile"  && val && !/^\d{10}$/.test(val)) return "Mobile number must be 10 digits";
    if (field === "email"   && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return "Enter a valid email address";
    return "";
  };

  const validate = () => {
    for (const field of Object.keys(mandatoryFields)) {
      if (!form[field]?.trim()) return `${mandatoryFields[field]} is required`;
    }
    if (form.pincode && !/^\d{6}$/.test(form.pincode.trim()))  return "Pincode must be exactly 6 digits";
    if (!/^\d{10}$/.test(form.mobile.trim()))                   return "Mobile number must be exactly 10 digits";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email address";
    return null;
  };

  const hasChanges = () => {
    if (!originalForm.current) return true;
    return (
      Object.keys(mandatoryFields).some(
        f => (form[f]?.trim() ?? "") !== (originalForm.current[f]?.trim() ?? "")
      ) ||
      (form.state    ?? "") !== (originalForm.current.state    ?? "") ||
      (form.district ?? "") !== (originalForm.current.district ?? "") ||
      (form.address1?.trim() ?? "") !== (originalForm.current.address1?.trim() ?? "") ||
      (form.address2?.trim() ?? "") !== (originalForm.current.address2?.trim() ?? "") ||
      (form.pincode?.trim()  ?? "") !== (originalForm.current.pincode?.trim()  ?? "")
    );
  };

  const isFormValid = () => {
    const allFilled = Object.keys(mandatoryFields).every(f => form[f]?.trim()?.length > 0);
    const pincodeOk = !form.pincode || /^\d{6}$/.test(form.pincode?.trim() || "");
    const mobileOk  = /^\d{10}$/.test(form.mobile?.trim() || "");
    const emailOk   = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email?.trim() || "");
    return allFilled && pincodeOk && mobileOk && emailOk && hasChanges();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const allTouched = Object.keys(mandatoryFields).reduce((acc, f) => ({ ...acc, [f]: true }), {});
    setTouched(allTouched);
    const err = validate();
    if (err) { toast.error(err); return; }
    if (!hasChanges()) { toast.error("No changes detected."); return; }

    const loadingToast = toast.loading("Updating profile...");
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch(
        `${process.env.REACT_APP_API_URL}/api/user/update-profile`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify(form),
        }
      );
      if (res.status === 401) {
        sessionStorage.removeItem("token");
        toast.error("Session expired. Please log in again.", { id: loadingToast });
        setTimeout(() => navigate("/login"), 200);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Update failed");
      toast.success("Profile updated successfully!", { id: loadingToast });
      originalForm.current = { ...form };
      setTimeout(() => navigate("/login"), 200);
    } catch (error) {
      toast.error(error.message || "Something went wrong.", { id: loadingToast });
    }
  };

  return (
    <main className="ep-main">

      <div className="ep-page-header">
        <div>
          <h2 className="ep-page-header__title">Edit Profile</h2>
          <p className="ep-mandatory-note">
            Fields marked <span className="required">*</span> are mandatory
          </p>
        </div>
        <button className="ep-back-btn" onClick={() => navigate("/dashboard")}>
          <Icon d={icons.arrowLeft} size={14} />
          Back to Dashboard
        </button>
      </div>

      <div className="ep-form-card">
        <form onSubmit={handleSubmit} noValidate>

          {/* Name */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">Name <span className="required">*</span></label>
            <div className="ep-form-row__field">
              <input
                className={`ep-input${getFieldError("name") ? " ep-input--error" : ""}`}
                value={form.name} onChange={handle("name")} onBlur={handleBlur("name")}
                placeholder="Enter full name"
              />
              {getFieldError("name") && <span className="ep-field-error">{getFieldError("name")}</span>}
            </div>
          </div>

          {/* Gender */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">Gender <span className="required">*</span></label>
            <div className="ep-form-row__field">
              <div className="ep-radio-group">
                {["Male", "Female", "Transgender"].map(g => (
                  <label key={g} className="ep-radio-label">
                    <input type="radio" name="gender" value={g}
                      checked={form.gender === g} onChange={handle("gender")} />
                    <span>{g}</span>
                  </label>
                ))}
              </div>
              {getFieldError("gender") && <span className="ep-field-error">{getFieldError("gender")}</span>}
            </div>
          </div>

          {/* State */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">State</label>
            <div className="ep-form-row__field">
              <SearchableSelect
                className={`ep-select${getFieldError("state") ? " ep-input--error" : ""}`}
                value={form.state} onChange={handleStateChange} onBlur={handleBlur("state")}
              >
                <option value="">— Select State —</option>
                {allStates.map((s, i) => <option key={i} value={s}>{s}</option>)}
              </SearchableSelect>
              {getFieldError("state") && <span className="ep-field-error">{getFieldError("state")}</span>}
            </div>
          </div>

          {/* District */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">District</label>
            <div className="ep-form-row__field">
              <SearchableSelect
                className={`ep-select${getFieldError("district") ? " ep-input--error" : ""}`}
                value={form.district} onChange={handleDistrictChange} onBlur={handleBlur("district")}
                disabled={!form.state}
              >
                <option value="">— Select District —</option>
                {allDistricts.map((d, i) => <option key={i} value={d}>{d}</option>)}
              </SearchableSelect>
              {getFieldError("district") && <span className="ep-field-error">{getFieldError("district")}</span>}
            </div>
          </div>

          {/* City */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">City / Town <span className="required">*</span></label>
            <div className="ep-form-row__field">
              {form.district && !districtPlaces.loading && !districtPlaces.places.length ? (
                // place list could not be loaded: let the user type the city instead
                <input
                  className={`ep-input${getFieldError("city") ? " ep-input--error" : ""}`}
                  value={form.city} onChange={handleCityChange} onBlur={handleBlur("city")}
                  placeholder="Enter your city or town"
                />
              ) : (
                <SearchableSelect
                  className={`ep-select${getFieldError("city") ? " ep-input--error" : ""}`}
                  value={form.city} onChange={handleCityChange} onBlur={handleBlur("city")}
                  disabled={!form.district || districtPlaces.loading}
                >
                  <option value="">
                    {districtPlaces.loading ? "Loading…" : "— Select City / Town —"}
                  </option>
                  {/* a saved city that is not in the list (entered before this list existed) */}
                  {form.city && !districtPlaces.loading && !districtPlaces.places.some((p) => p.name === form.city) && (
                    <option value={form.city}>{form.city}</option>
                  )}
                  {districtPlaces.places.map((p) => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </SearchableSelect>
              )}
              {getFieldError("city") && <span className="ep-field-error">{getFieldError("city")}</span>}
            </div>
          </div>

          {/* Pincode */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">Pincode</label>
            <div className="ep-form-row__field">
              <input
                className={`ep-input${getFieldError("pincode") ? " ep-input--error" : ""}`}
                value={form.pincode} onChange={handle("pincode")} onBlur={handleBlur("pincode")}
                list="ep-pincode-options"
                inputMode="numeric" autoComplete="off"
                placeholder="6-digit pincode" maxLength={6}
              />
              {/* the city's pincodes if it matched a place, otherwise all in the district */}
              <datalist id="ep-pincode-options">
                {(cityPincodes.length ? cityPincodes : districtPlaces.pincodes).map((pin) => (
                  <option key={pin} value={pin} />
                ))}
              </datalist>
              {getFieldError("pincode") && <span className="ep-field-error">{getFieldError("pincode")}</span>}
            </div>
          </div>

          {/* Address */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">Address</label>
            <div className="ep-form-row__field">
              <div className="ep-address-stack">
                <input
                  className="ep-input" value={form.address1}
                  onChange={handle("address1")} placeholder="Address line 1"
                />
                <input
                  className="ep-input" value={form.address2}
                  onChange={handle("address2")} placeholder="Address line 2 (optional)"
                />
              </div>
            </div>
          </div>

          {/* Mobile */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">Mobile number <span className="required">*</span></label>
            <div className="ep-form-row__field">
              <input
                className={`ep-input${getFieldError("mobile") ? " ep-input--error" : ""}`}
                value={form.mobile} onChange={handle("mobile")} onBlur={handleBlur("mobile")}
                placeholder="10-digit mobile number" maxLength={10}
              />
              {getFieldError("mobile") && <span className="ep-field-error">{getFieldError("mobile")}</span>}
            </div>
          </div>

          {/* Email */}
          <div className="ep-form-row">
            <label className="ep-form-row__label">Email address <span className="required">*</span></label>
            <div className="ep-form-row__field">
              <input
                className={`ep-input${getFieldError("email") ? " ep-input--error" : ""}`}
                value={form.email} onChange={handle("email")} onBlur={handleBlur("email")}
                placeholder="Enter email address"
              />
              {getFieldError("email") && <span className="ep-field-error">{getFieldError("email")}</span>}
            </div>
          </div>

          <hr className="ep-divider" />

          <div className="ep-submit-row">
            <button type="submit" className="ep-submit-btn" disabled={!isFormValid()}>
              <Icon d={icons.save} size={16} />
              Save Changes
            </button>
          </div>

          {!isFormValid() && (
            <p className="ep-submit-hint">Fill all required fields with valid data to enable submission</p>
          )}

        </form>
      </div>
    </main>
  );
};

// ── Root ──────────────────────────────────────────────────────────────────────
const EditProfile = () => {
  const [active, setActive]           = useState("profile");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { toasts, toast, removeToast } = useToast();

  return (
    <>
      <Topbar />
      <Head />
      <MainNavbar type="dashboard" />
      <div className="ep-wrapper">

        {/* Hamburger — hidden when sidebar is open */}
        {!isSidebarOpen && (
          <button
            className="ep-hamburger-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open menu"
          >
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d={icons.menu} />
            </svg>
          </button>
        )}

        <Sidebar
          active={active}
          setActive={setActive}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          navItems={epNavItems}
          routes={epRoutes}
        />

        <EditProfileContent toast={toast} />
      </div>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </>
  );
};

export default EditProfile;