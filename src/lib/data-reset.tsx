import { createContext, useContext } from "react";

export const DataResetContext = createContext<() => void>(() => {});

export function useDataReset() {
  return useContext(DataResetContext);
}
