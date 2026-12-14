import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, Loader2, ArrowLeft, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PropertyCard from "@/components/PropertyCard";
import { propertiesAPI } from "@/lib/api";
import { propertyCardData } from "@/lib/listings";
import type { Property } from "@/types";
const cities=["Yaounde","Douala","Buea","Limbe","Kribi","Bamenda"];
const types=[["single","Single room"],["double","Double room"],["studio","Studio"],["apartment","Apartment"]];
const pageSize=24;
export default function PropertiesPage(){
 const [url,setUrl]=useSearchParams();
 const [draft,setDraft]=useState(()=>Object.fromEntries(url.entries()));
 useEffect(()=>setDraft(Object.fromEntries(url.entries())),[url]);
 const [expanded,setExpanded]=useState(true);
 const [validation,setValidation]=useState("");
 const page=Math.max(0,Math.min(10000,Number.parseInt(url.get("page")||"0",10)||0));
 const keys=["search","city","roomType","minPrice","maxPrice","capacity","startDate","endDate","isAvailable"];
 const params:Record<string,string>={limit:String(pageSize+1),offset:String(page*pageSize),view:"card"};
 keys.forEach(key=>{const v=url.get(key);if(v)params[key]=v;});
 const {data:rows=[],isFetching,isError,refetch}=useQuery({queryKey:["rentals",params],queryFn:async()=>{const {data}=await propertiesAPI.getAll(params);return (Array.isArray(data)?data:data.properties||[]) as Property[];}});
 const update=(key:string,value:string)=>setDraft(p=>({...p,[key]:value}));
 const apply=()=>{if(draft.minPrice&&draft.maxPrice&&Number(draft.minPrice)>Number(draft.maxPrice)){setValidation("Minimum rent must not exceed maximum rent.");return;} if(draft.endDate&&(!draft.startDate||draft.endDate<=draft.startDate)){setValidation("Move-out must be after move-in.");return;} setValidation("");const next=new URLSearchParams();keys.forEach(k=>{if(draft[k])next.set(k,draft[k]);});setUrl(next);};
 const goPage=(p:number)=>{const next=new URLSearchParams(url);next.set("page",String(p));setUrl(next);window.scrollTo({top:0,behavior:"smooth"});};
 const field="w-full rounded-lg border bg-white px-3 py-2.5 text-sm focus-visible:ring-2 focus-visible:ring-primary";
 return <div className="min-h-screen bg-[#f9f8f4]"><Navbar/><main className="container mx-auto px-4 py-10">
  <h1 className="font-display text-4xl font-bold tracking-tight">Find your next home</h1><p className="mt-2 text-muted-foreground">Compare monthly rentals and choose the right space for your move.</p>
  <form onSubmit={e=>{e.preventDefault();apply();}} className="mt-7 rounded-2xl border bg-card p-4 shadow-sm md:p-6">
   <div className="flex flex-wrap gap-3"><label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs font-medium">City or neighbourhood<input className={field} value={draft.search||""} onChange={e=>update("search",e.target.value)} placeholder="Search rentals"/></label>
   <label className="flex flex-1 min-w-[150px] flex-col gap-1 text-xs font-medium">City<select className={field} value={draft.city||""} onChange={e=>update("city",e.target.value)}><option value="">All cities</option>{cities.map(city=><option key={city}>{city}</option>)}</select></label>
   <button type="button" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded} className="self-end rounded-lg border px-4 py-2.5 text-sm flex items-center gap-2"><SlidersHorizontal size={17}/>Filters</button>
   <button className="self-end rounded-lg bg-emerald-800 px-5 py-2.5 text-sm text-white font-semibold flex items-center gap-2"><Search size={17}/>Search</button></div>
   {expanded&&<div className="mt-5 grid gap-4 border-t pt-4 grid-cols-2 md:grid-cols-4">
     <label className="text-xs font-medium">Room type<select className={field} value={draft.roomType||""} onChange={e=>update("roomType",e.target.value)}><option value="">Any type</option>{types.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
     <label className="text-xs font-medium">Min rent (FCFA)<input className={field} type="number" min="0" value={draft.minPrice||""} onChange={e=>update("minPrice",e.target.value)} placeholder="Any"/></label>
     <label className="text-xs font-medium">Max rent (FCFA)<input className={field} type="number" min="0" value={draft.maxPrice||""} onChange={e=>update("maxPrice",e.target.value)} placeholder="Any"/></label>
     <label className="text-xs font-medium">People<input className={field} type="number" min="1" max="100" value={draft.capacity||""} onChange={e=>update("capacity",e.target.value)} placeholder="Any"/></label>
     <label className="text-xs font-medium">Move-in<input className={field} type="date" value={draft.startDate||""} onChange={e=>update("startDate",e.target.value)}/></label>
     <label className="text-xs font-medium">Move-out (optional)<input className={field} type="date" value={draft.endDate||""} onChange={e=>update("endDate",e.target.value)}/></label>
     <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.isAvailable==="true"} onChange={e=>update("isAvailable",e.target.checked?"true":"")}/> Available rooms only</label>
     <button type="button" className="text-sm text-primary underline text-left" onClick={()=>{setDraft({});setValidation("");setUrl({});}}>Clear all filters</button>
   </div>}
   {validation&&<p role="alert" className="mt-3 text-sm text-destructive">{validation}</p>}
  </form>
  <div className="mt-8 mb-5 flex justify-between items-center"><h2 className="font-display text-xl font-bold">{isFetching?"Searching…":isError?"Search unavailable":rows.length?`${Math.min(rows.length,pageSize)} homes on this page`:"No matching homes"}</h2><span className="text-sm text-muted-foreground">Newest first</span></div>
  {isFetching?<div className="flex justify-center py-20" role="status"><Loader2 className="animate-spin text-primary"/></div>:isError?<div className="rounded-xl border p-8"><p>Could not load results. Check your filters or try again.</p><button className="underline text-primary mt-2" onClick={()=>refetch()}>Retry</button></div>:rows.length?<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{rows.slice(0,pageSize).map(p=><PropertyCard key={p._id||p.id} {...propertyCardData(p)}/>)}</div>:<div className="rounded-xl border bg-white p-10 text-center"><p>Try widening your rent range or choosing different dates.</p><button className="underline text-primary mt-3" onClick={()=>{setDraft({});setUrl({});}}>Reset search</button></div>}
  <div className="mt-8 flex items-center justify-center gap-5"><button disabled={!page||isFetching} onClick={()=>goPage(page-1)} className="flex items-center gap-2 rounded-lg border px-4 py-2 disabled:opacity-40"><ArrowLeft size={16}/>Previous</button><span className="text-sm">Page {page+1}</span><button disabled={rows.length<=pageSize||isFetching} onClick={()=>goPage(page+1)} className="flex items-center gap-2 rounded-lg border px-4 py-2 disabled:opacity-40">Next<ArrowRight size={16}/></button></div>
 </main><Footer/></div>;
}
