import { Link, useLocation } from "react-router-dom";
import { Heart, MapPin, Building2, ArrowUpRight, Star } from "lucide-react";
import { useState } from "react";
import { useSaved } from "@/context/SavedContext";
import { rentText } from "@/lib/listings";

interface PropertyCardProps { id: string; imageUrl?: string; title: string; location: string; price: number; type?: string; rooms?: number; averageRating?: number | null; reviewCount?: number; }
export default function PropertyCard({ id, imageUrl, title, location, price, type, rooms, averageRating, reviewCount }: PropertyCardProps) {
  const { ids, toggle } = useSaved();
  const locationState=useLocation();
  const dates=new URLSearchParams(locationState.search);
  const bookingParams=new URLSearchParams();
  ["startDate","endDate"].forEach(key=>{const val=dates.get(key);if(val)bookingParams.set(key,val);});
  const saved = ids.includes(id);
  const [broken, setBroken] = useState(false);
  return <article className="group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-xl">
    <Link to={`/properties/${id}${bookingParams.size ? "?"+bookingParams.toString() : ""}`} className="block focus-visible:ring-2 focus-visible:ring-primary rounded-2xl">
      <div className="relative aspect-[5/4] overflow-hidden bg-emerald-50">
        {imageUrl && !broken ? <img src={imageUrl} alt={title} loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="flex h-full flex-col items-center justify-center gap-2 text-emerald-800/60"><Building2 size={36}/><span className="text-xs">No property photo</span></div>}
        {type && <span className="absolute top-4 left-4 rounded-md bg-white/95 px-2.5 py-1 text-xs font-semibold capitalize text-slate-900">{type}</span>}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3"><h3 className="font-display font-bold text-lg line-clamp-2">{title}</h3><ArrowUpRight className="h-5 w-5 shrink-0 text-primary"/></div>
        {Boolean(reviewCount)&&averageRating!=null&&<p className="mt-2 flex items-center gap-1 text-sm"><Star size={15} className="fill-amber-400 text-amber-500"/><strong>{averageRating.toFixed(1)}</strong><span className="text-muted-foreground">({reviewCount} reviews)</span></p>}
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin size={14} className="shrink-0"/>{location}</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-2 border-t pt-4">
          <div>{price > 0 ? <><span className="text-xs text-muted-foreground">From </span><strong className="text-lg text-primary">{rentText(price)}</strong><span className="text-xs text-muted-foreground"> /mo</span></> : <span className="text-sm text-muted-foreground">Price not listed</span>}</div>
          {rooms !== undefined && <span className="text-xs text-muted-foreground">{rooms} room{rooms !== 1 ? "s" : ""}</span>}
        </div>
      </div>
    </Link>
    <button type="button" aria-label={saved ? "Remove from saved properties" : "Save property"} aria-pressed={saved} onClick={() => toggle(id)} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white text-emerald-950 shadow focus-visible:ring-2 focus-visible:ring-primary"><Heart size={19} fill={saved ? "currentColor" : "none"} /></button>
  </article>;
}
