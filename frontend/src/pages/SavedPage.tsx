import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PropertyCard from "@/components/PropertyCard";
import { useSaved } from "@/context/SavedContext";
import { propertiesAPI } from "@/lib/api";
import { propertyCardData } from "@/lib/listings";
import type { Property } from "@/types";
export default function SavedPage() {
  const { ids, toggle } = useSaved();
  const [rows, setRows] = useState<Property[]>([]);
  const [missing, setMissing] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true; setLoading(true);
    (async () => {
      const found: Property[] = [], failed: string[] = [];
      for (let i=0; i<ids.length && active; i+=6) {
        const batch = ids.slice(i,i+6);
        await Promise.all(batch.map(async id => { try { const {data}=await propertiesAPI.getById(id); found.push(data); } catch { failed.push(id); } }));
      }
      if (active) { setRows(found.sort((a,b)=>ids.indexOf(String(a._id||a.id))-ids.indexOf(String(b._id||b.id)))); setMissing(failed); setLoading(false); }
    })();
    return () => { active=false; };
  },[ids,retry]);
  return <div className="min-h-screen"><Navbar/><main className="container mx-auto px-4 py-12">
    <h1 className="font-display text-4xl font-bold">Your shortlist</h1><p className="mt-2 text-muted-foreground">Saved on this device, ready when you are.</p>
    {loading ? <p role="status" className="py-16">Loading saved homes…</p> : !ids.length ? <div className="py-20 text-center"><Heart className="mx-auto mb-4 text-primary"/><p>No saved properties yet.</p><Link className="mt-3 inline-block font-medium text-primary underline" to="/properties">Explore rentals</Link></div> : <><div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{rows.map(p=><PropertyCard key={p._id||p.id} {...propertyCardData(p)}/>)}</div>{missing.length>0 && <div className="mt-6 rounded-xl border p-4"><p>Some saved listings could not be loaded.</p><button className="underline text-primary" onClick={()=>setRetry(n=>n+1)}>Retry</button>{missing.map(id=><div key={id} className="mt-2 flex justify-between text-sm"><span>Listing #{id}</span><button className="underline" onClick={()=>toggle(id)}>Remove</button></div>)}</div>}</>}
  </main><Footer/></div>;
}
