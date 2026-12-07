import "@testing-library/jest-dom";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchableSelect from "./searchableSelect.jsx";

const STATES = ["Goa", "Gujarat", "Karnataka", "Kerala", "Maharashtra"];

// a controlled dropdown wired up the way the pages use it
const StateField = ({ onChange = () => {}, onBlur, disabled, initial = "" }) => {
  const [value, setValue] = useState(initial);
  return (
    <>
      <SearchableSelect
        name="state"
        className="form-select"
        value={value}
        onChange={(e) => { onChange(e); setValue(e.target.value); }}
        onBlur={onBlur}
        disabled={disabled}
        aria-label="State"
      >
        <option value="">— Select State —</option>
        {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        {false && <option value="hidden">Hidden</option>}
      </SearchableSelect>
      <button type="button">Next field</button>
    </>
  );
};

const trigger = () => screen.getByRole("button", { name: "State" });
const search  = () => screen.getByRole("combobox");
const optionLabels = () => screen.queryAllByRole("option").map((o) => o.textContent);

describe("SearchableSelect", () => {
  test("shows the selected option and keeps the page's class", () => {
    render(<StateField initial="Kerala" />);
    expect(trigger()).toHaveTextContent("Kerala");
    expect(trigger()).toHaveClass("form-select");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  test("shows the first option when the value matches none, like a native select", () => {
    render(<StateField initial="Atlantis" />);
    expect(trigger()).toHaveTextContent("— Select State —");
  });

  test("opens with the search box focused and every option listed", () => {
    render(<StateField />);
    userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(search()).toHaveFocus();
    expect(optionLabels()).toEqual(["— Select State —", ...STATES]);
  });

  test("filters options as you type, ignoring case", () => {
    render(<StateField />);
    userEvent.click(trigger());
    userEvent.type(search(), "KAR");
    expect(optionLabels()).toEqual(["Karnataka"]);
    userEvent.clear(search());
    userEvent.type(search(), "ra");
    expect(optionLabels()).toEqual(["Gujarat", "Kerala", "Maharashtra"]);
    userEvent.type(search(), "zzz");
    expect(optionLabels()).toEqual([]);
    expect(screen.getByText("No matches")).toBeInTheDocument();
  });

  test("clicking an option reports it like a select change event and closes the list", () => {
    const onChange = jest.fn();
    render(<StateField onChange={onChange} />);
    userEvent.click(trigger());
    userEvent.click(screen.getByRole("option", { name: "Gujarat" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target).toMatchObject({ name: "state", value: "Gujarat" });
    expect(trigger()).toHaveTextContent("Gujarat");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  test("picking the option that is already selected does not report a change", () => {
    const onChange = jest.fn();
    render(<StateField onChange={onChange} initial="Goa" />);
    userEvent.click(trigger());
    userEvent.click(screen.getByRole("option", { name: "Goa" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  test("works from the keyboard: open, search, move, choose", () => {
    const onChange = jest.fn();
    render(<StateField onChange={onChange} />);
    trigger().focus();
    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    expect(search()).toHaveFocus();
    userEvent.type(search(), "k");                 // Karnataka, Kerala
    expect(optionLabels()).toEqual(["Karnataka", "Kerala"]);
    fireEvent.keyDown(search(), { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: "Kerala" })).toHaveClass("ss-option--active");
    fireEvent.keyDown(search(), { key: "Enter" });
    expect(onChange.mock.calls[0][0].target.value).toBe("Kerala");
    expect(trigger()).toHaveTextContent("Kerala");
  });

  test("typing a letter on the closed control starts a search with it", () => {
    render(<StateField />);
    trigger().focus();
    fireEvent.keyDown(trigger(), { key: "m" });
    expect(search()).toHaveValue("m");
    expect(optionLabels()).toEqual(["Maharashtra"]);
  });

  test("Escape closes the list without changing the value", () => {
    const onChange = jest.fn();
    render(<StateField onChange={onChange} initial="Goa" />);
    userEvent.click(trigger());
    fireEvent.keyDown(search(), { key: "ArrowDown" });
    fireEvent.keyDown(search(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(trigger()).toHaveTextContent("Goa");
    expect(trigger()).toHaveFocus();
  });

  test("clicking the control again closes the list", () => {
    render(<StateField />);
    userEvent.click(trigger());
    userEvent.click(trigger());
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  test("reports a blur and closes when focus moves elsewhere", () => {
    const onBlur = jest.fn();
    render(<StateField onBlur={onBlur} />);
    userEvent.click(trigger());
    expect(onBlur).not.toHaveBeenCalled();            // focus moved into its own search box
    userEvent.click(screen.getByRole("button", { name: "Next field" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onBlur.mock.calls[0][0].target.name).toBe("state");
  });

  test("a disabled control does not open", () => {
    render(<StateField disabled />);
    expect(trigger()).toBeDisabled();
    userEvent.click(trigger());
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  test("options without a value use their text, and number values match string options", () => {
    const onChange = jest.fn();
    const Entries = () => {
      const [entries, setEntries] = useState(10);
      return (
        <SearchableSelect aria-label="Entries" value={entries} onChange={(e) => { onChange(e); setEntries(e.target.value); }}>
          {["10", "25", "50"].map((n) => <option key={n}>{n}</option>)}
        </SearchableSelect>
      );
    };
    render(<Entries />);
    const control = screen.getByRole("button", { name: "Entries" });
    expect(control).toHaveTextContent("10");
    userEvent.click(control);
    userEvent.click(screen.getByRole("option", { name: "25" }));
    expect(onChange.mock.calls[0][0].target.value).toBe("25");
    expect(control).toHaveTextContent("25");
  });

  test("options built from mixed text, like 'Name (Department)', are searchable by any part", () => {
    const officers = [{ id: "a1", name: "Rajesh Kumar", dept: "Sanitation" }, { id: "b2", name: "Neha Malhotra", dept: "Roads" }];
    render(
      <SearchableSelect aria-label="Officer" value="" onChange={() => {}}>
        <option value="">— Unassigned —</option>
        {officers.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.dept})</option>)}
      </SearchableSelect>
    );
    userEvent.click(screen.getByRole("button", { name: "Officer" }));
    userEvent.type(search(), "roads");
    expect(optionLabels()).toEqual(["Neha Malhotra (Roads)"]);
  });
});
