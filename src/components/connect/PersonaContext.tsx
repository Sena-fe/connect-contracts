import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_SUPPLIER_ORG, PERSONAS, setSupplierOrgValue, type Persona } from "@/lib/personas";

type Value = { persona: Persona; setPersona: (p: Persona) => void; supplierOrg: string; setSupplierOrg: (name: string) => void };
const Ctx = createContext<Value>({ persona: "Buyer", setPersona: () => {}, supplierOrg: DEFAULT_SUPPLIER_ORG, setSupplierOrg: () => {} });
const KEY = "connect-demo-persona";
const ORG_KEY = "connect-demo-supplier-org";

/** Demo persona switch and the supplier company it acts as, remembered for this browser session only. */
export function PersonaProvider({ children }: { children: ReactNode }) {
  const [persona, setState] = useState<Persona>("Buyer");
  const [supplierOrg, setOrg] = useState(DEFAULT_SUPPLIER_ORG);
  useEffect(() => {
    const saved = window.sessionStorage.getItem(KEY);
    if (saved && (PERSONAS as readonly string[]).includes(saved)) setState(saved as Persona);
    const org = window.sessionStorage.getItem(ORG_KEY);
    if (org) { setSupplierOrgValue(org); setOrg(org); }
  }, []);
  const setPersona = (p: Persona) => { setState(p); window.sessionStorage.setItem(KEY, p); };
  const setSupplierOrg = (name: string) => { setSupplierOrgValue(name); setOrg(name); window.sessionStorage.setItem(ORG_KEY, name); };
  return <Ctx.Provider value={{ persona, setPersona, supplierOrg, setSupplierOrg }}>{children}</Ctx.Provider>;
}
export const usePersona = () => useContext(Ctx);
