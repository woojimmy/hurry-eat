import { createContext, useContext } from "react";

export interface BootState {
  onboarded: boolean;
  setOnboarded: (v: boolean) => void;
}

export const BootContext = createContext<BootState>({ onboarded: true, setOnboarded: () => {} });

export function useBoot() {
  return useContext(BootContext);
}
