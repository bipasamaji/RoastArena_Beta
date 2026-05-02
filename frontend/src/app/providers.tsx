import React from "react";
import { WSProvider } from "./WSContext";

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return <WSProvider>{children}</WSProvider>;
}
