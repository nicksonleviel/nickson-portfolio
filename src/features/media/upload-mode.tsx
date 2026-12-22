"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { UploadMode } from "@/lib/cloudinary/kinds";

const UploadModeContext = createContext<UploadMode>("unavailable");

/** Tells every picker in the admin how files are uploaded here. Set once, in the panel layout. */
export function UploadModeProvider({ mode, children }: { mode: UploadMode; children: ReactNode }) {
  return <UploadModeContext value={mode}>{children}</UploadModeContext>;
}

export const useUploadMode = () => useContext(UploadModeContext);
