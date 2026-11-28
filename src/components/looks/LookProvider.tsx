"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOOK, type LookId } from "@/lib/look";

const LookContext = createContext<LookId>(DEFAULT_LOOK);

export function LookProvider({ look, children }: { look: LookId; children: ReactNode }) {
  return <LookContext.Provider value={look}>{children}</LookContext.Provider>;
}

/** The look this browser is trying. */
export function useLook(): LookId {
  return useContext(LookContext);
}
