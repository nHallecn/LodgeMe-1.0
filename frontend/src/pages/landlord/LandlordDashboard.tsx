import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { propertiesAPI, bookingsAPI, paymentsAPI, invoicesAPI, visitsAPI } from "@/lib/api";
import { rentText } from "@/lib/listings";
import type { Property } from "@/types";
import { ArrowUpRight, Building2, Wallet, CalendarDays, ClipboardList, Plus } from "lucide-react";
export default function LandlordDashboard() {
 const {user}=useAuth();
 const {data,isLoading,isError,refetch}=useQuery({queryKey:["landlord-overview",user?.id],queryFn:async()=>{
   const [p,b,f,i,v]=await Promise.all([propertiesAPI.getByLandlord(String(user?.id)),bookingsAPI.getByLandlord(),paymentsAPI.getByLandlord(),invoicesAPI.getByLandlord(),visitsAPI.getByLandlord()]);
   return {properties:(Array.isArray(p.data)?p.data:p.data.properties||[]) as Property[],bookings:Array.isArray(b.data)?b.data:[],payments:Array.isArray(f.data)?f.data:[],invoices:Array.isArray(i.data)?i.data:[],visits:Array.isArray(v.data)?v.data:[]};
 }});
 const totalRooms=data?.properties.reduce((n,p)=>n+(p.totalRooms??p.rooms?.length??0),0)||0;
 const occupied=data?.properties.reduce((n,p)=>n+(p.occupiedRooms||0),0)||0;
 const pending=data?.bookings.filter(b=>b.status==="pending")||[];
 const visits=data?.visits.filter(v=>v.status==="pending")||[];
 const totalPayments=data?.payments.reduce((n,p)=>n+(Number(p.amount)||0),0)||0;
 const due=data?.invoices.filter(i=>["pending","unpaid","overdue"].includes(i.status)).reduce((n,i)=>n+(Number(i.amount)||0),0)||0;
 return <DashboardLayout title="Property workspace" subtitle={`Welcome back, ${user?.name||"Landlord"}`}>
  <div className="flex flex-wrap justify-between gap-4 items-center rounded-2xl bg-[#123d32] p-6 text-white"><div><h2 className="font-display text-2xl font-bold">Manage your rentals</h2><p className="mt-1 text-emerald-100">Track occupancy, payments and tenant requests.</p></div><Link to="/landlord/properties/new" className="flex gap-2 items-center rounded-lg bg-white px-4 py-3 text-sm font-semibold text-emerald-900"><Plus size={18}/> New property</Link></div>
  {isLoading?<p className="py-12" role="status">Loading your workspace…</p>:isError?<div className="mt-6 rounded-xl border bg-card p-6"><p>Some dashboard data could not be loaded. No estimates are shown.</p><button className="mt-2 text-primary underline" onClick={()=>refetch()}>Retry</button></div>:<><div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
  {[{title:"Rooms occupied now",value:`${occupied} / ${totalRooms}`,Icon:Building2,to:"properties"},{title:"Payments recorded (all time)",value:rentText(totalPayments),Icon:Wallet,to:"payments"},{title:"Outstanding invoice value",value:rentText(due),Icon:ClipboardList,to:"invoices"},{title:"Pending viewing requests",value:String(visits.length),Icon:CalendarDays,to:"visits"}].map(({title,value,Icon,to})=><Link to={"/landlord/"+to} key={title} className="rounded-2xl border bg-card p-5 shadow-sm"><div className="flex justify-between text-primary"><Icon size={22}/><ArrowUpRight size={18}/></div><p className="mt-4 text-sm text-muted-foreground">{title}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p></Link>)}</div>
  <div className="mt-6 grid gap-5 lg:grid-cols-2">
  <section className="rounded-2xl border bg-card p-5"><div className="flex justify-between items-center gap-3"><h2 className="font-bold text-lg">Booking requests ({pending.length})</h2><Link to="/landlord/bookings" className="text-sm font-semibold text-primary">Review all</Link></div>{pending.length?pending.slice(0,5).map(b=><div className="mt-3 border-t pt-3" key={b.id}><p className="font-medium">{b.propertyName||"Property"} · Room {b.roomNumber||b.roomId}</p><p className="text-sm text-muted-foreground">Move-in {String(b.startDate).slice(0,10)}</p></div>):<p className="mt-4 text-sm text-muted-foreground">No requests pending.</p>}</section>
  <section className="rounded-2xl border bg-card p-5"><div className="flex justify-between items-center gap-3"><h2 className="font-bold text-lg">Your portfolio</h2><Link to="/landlord/properties" className="text-sm font-semibold text-primary">Manage</Link></div>{data?.properties.length ? data.properties.slice(0,6).map(p=>{const total=p.totalRooms??p.rooms?.length??0;const used=p.occupiedRooms||0;return <div key={p.id||p._id} className="mt-4"><div className="flex gap-3 justify-between text-sm"><strong>{p.name||p.title}</strong><span>{used}/{total} occupied</span></div><div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-emerald-700" style={{width:(total?Math.min(100,used/total*100):0)+"%"}}/></div></div>;}):<p className="mt-4 text-sm text-muted-foreground">Add a property to start tracking occupancy.</p>}</section></div>
  <p className="mt-4 text-xs text-muted-foreground">Payments recorded are landlord-entered records, not independently verified settlements.</p></>}
 </DashboardLayout>;
}
