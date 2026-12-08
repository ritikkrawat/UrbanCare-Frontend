import { createContext, useContext } from "react";

/** Shared admin-shell state: the pending-complaints count shown in the sidebar. */
export const ShellContext = createContext({ pending: 0, refreshCounts: () => {} });
export const useShell = () => useContext(ShellContext);
