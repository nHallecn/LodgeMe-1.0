import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, MapPin, CalendarDays, KeyRound, Building2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PropertyCard from "@/components/PropertyCard";
import { propertiesAPI } from "@/lib/api";
import { propertyCardData } from "@/lib/listings";
import type { Property } from "@/types";
import heroBg from "@/assets/hero-bg.jpg";

const cities = ["Yaounde", "Douala", "Buea", "Limbe", "Kribi", "Bamenda"];
export default function Index() {
 const [where,setWhere]=useState("");
 const navigate=useNavigate();
 const {data: listings=[],isLoading,isError,refetch}=useQuery({queryKey:["featured-rentals"],queryFn:async()=>{ const {data}=await propertiesAPI.getAll({limit:"6",view:"card"}); return (Array.isArray(data)?data:data.properties||[]) as Property[]; },staleTime:60000});
 return <div className="min-h-screen bg-[#f9f8f4] text-slate-900"><Navbar/>
 <main>
  <section className="container mx-auto px-4 pt-6 md:pt-10">
   <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#113b32] text-white">
    <img src={heroBg} alt="Modern residential property" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" />
    <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#082e26] via-[#082e26]/80 to-transparent"/>
    <div className="max-w-3xl px-6 py-16 md:px-14 md:py-24">
      <p className="mb-4 flex items-center gap-2 text-sm font-medium text-emerald-200"><MapPin size={16}/> Rentals across Cameroon</p>
      <h1 className="font-display text-5xl leading-[1.04] font-bold tracking-tight md:text-7xl">A place to call<br/><span className="text-[#d5efaa]">your own.</span></h1>
      <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/85">Find your next apartment, studio or room. Explore monthly rent, compare spaces and arrange a visit before you move.</p>
      <form onSubmit={e=>{e.preventDefault();navigate("/properties?search="+encodeURIComponent(where.trim()));}} className="mt-8 flex max-w-xl flex-col gap-2 rounded-xl bg-white p-2 text-slate-900 sm:flex-row">
        <label className="flex flex-1 items-center gap-3 px-3"><MapPin size={21} className="shrink-0 text-emerald-800"/><div className="flex-1"><span className="block text-xs font-semibold">Where do you want to live?</span><input value={where} onChange={e=>setWhere(e.target.value)} placeholder="City or neighbourhood" className="w-full bg-transparent py-1 outline-none text-sm"/></div></label>
        <button className="flex justify-center items-center gap-2 rounded-lg bg-emerald-800 px-6 py-4 font-semibold text-white hover:bg-emerald-900"><Search size={18}/> Find a home</button>
      </form>
    </div>
   </div>
  </section>
  <section className="container mx-auto px-4 py-9"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-3 text-sm font-bold">Explore by city</h2>{cities.map(city=><Link key={city} to={"/properties?city="+encodeURIComponent(city)} className="rounded-full border border-emerald-900/15 bg-white px-4 py-2.5 text-sm font-medium hover:border-emerald-700">{city}</Link>)}</div></section>
  <section className="container mx-auto px-4 pb-16"><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-display text-3xl font-bold md:text-4xl">Recently listed homes</h2><p className="mt-2 text-slate-600">Explore the latest homes added by property owners.</p></div><Link to="/properties" className="flex items-center gap-2 font-semibold text-emerald-800">View all rentals <ArrowRight size={18}/></Link></div>
    {isLoading ? <div role="status" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({length:6},(_,i)=><div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200"/>)}</div> : isError ? <div className="rounded-xl border p-8"><p>Listings could not be loaded.</p><button className="mt-2 underline" onClick={()=>refetch()}>Try again</button></div> : listings.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{listings.map(p=><PropertyCard key={p._id||p.id} {...propertyCardData(p)}/>)}</div> : <p className="rounded-xl border p-8">No homes have been listed yet.</p>}
  </section>
  <section className="bg-white border-y"><div className="container mx-auto grid gap-8 px-4 py-12 md:grid-cols-3">{[{Icon:Search,title:"Find your fit",copy:"Search by neighbourhood, room type, rent and move-in date."},{Icon:CalendarDays,title:"See it in person",copy:"Request a visit or send a booking request directly to the landlord."},{Icon:KeyRound,title:"Manage your rental",copy:"Keep booking requests, payments and maintenance in your tenant dashboard."}].map(({Icon,title,copy})=><div key={title} className="flex items-start gap-4"><span className="rounded-xl bg-emerald-100 p-3 text-emerald-900"><Icon size={24}/></span><div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-slate-600">{copy}</p></div></div>)}</div></section>
  <section className="container mx-auto px-4 py-12"><div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#e5edda] p-8 md:p-12"><div><Building2 className="mb-4 text-emerald-800"/><h2 className="font-display text-3xl font-bold">Put your property to work.</h2><p className="mt-2 text-slate-700">Publish rooms, review bookings and manage rent in one workspace.</p></div><Link to="/register" className="rounded-xl bg-emerald-900 px-6 py-4 font-semibold text-white">Get started as a landlord</Link></div></section>
 </main><Footer/></div>;
}
