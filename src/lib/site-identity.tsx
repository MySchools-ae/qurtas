import { createContext, useContext, type ReactNode } from "react";
import type { SiteIdentity } from "./site-media.functions";

const SiteIdentityContext = createContext<SiteIdentity>({ logo: null, favicon: null });

export function SiteIdentityProvider({
  value,
  children,
}: {
  value: SiteIdentity;
  children: ReactNode;
}) {
  return <SiteIdentityContext.Provider value={value}>{children}</SiteIdentityContext.Provider>;
}

export function useSiteIdentity() {
  return useContext(SiteIdentityContext);
}
