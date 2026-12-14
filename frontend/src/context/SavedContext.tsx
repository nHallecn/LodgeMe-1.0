import { createContext, useContext, useState, ReactNode } from "react";
const KEY = "lodgeme.saved.v1";
const SavedContext = createContext<{ ids: string[]; toggle: (id: string) => void } | null>(null);
export function SavedProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(() => {
    try { const raw = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(raw) ? raw.filter(x => typeof x === "string").slice(0,100) : []; } catch { return []; }
  });
  const toggle = (id: string) => setIds(prev => {
    const next = prev.includes(id) ? prev.filter(x => x !== id) : [id, ...prev].slice(0,100);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* session still works */ }
    return next;
  });
  return <SavedContext.Provider value={{ ids, toggle }}>{children}</SavedContext.Provider>;
}
export function useSaved() {
  const value = useContext(SavedContext);
  if (!value) throw new Error("SavedProvider missing");
  return value;
}
