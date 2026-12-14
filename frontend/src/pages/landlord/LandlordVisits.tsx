import { useAuth } from "@/context/AuthContext";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/components/DashboardLayout";
import { visitsAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
type Visit={id:number;propertyId:number;propertyName?:string;guestId:number;requestedDate:string;requestedTime?:string;notes?:string;status:string};
export default function LandlordVisits(){
 const {toast}=useToast(); const {user}=useAuth();
 const [busy,setBusy]=useState<number|null>(null);
 const [status,setStatus]=useState("pending");
 const {data:visits=[],isLoading,isError,refetch}=useQuery({queryKey:["landlord-visits",user?.id],queryFn:async()=>{const {data}=await visitsAPI.getByLandlord();return (Array.isArray(data)?data:[]) as Visit[];}});
 async function decide(id:number,next:string){setBusy(id);try{await visitsAPI.updateStatus(String(id),next);await refetch();toast({title:"Visit "+next});}catch(error){toast({title:"Could not update visit",variant:"destructive"});}finally{setBusy(null);}}
 const shown=visits.filter(v=>status==="all"||v.status===status);
 return <DashboardLayout title="Property viewings" subtitle="Review and confirm appointment requests">
 <div className="mb-5 flex flex-wrap gap-2">{["pending","approved","rejected","all"].map(s=><Button key={s} variant={s===status?"default":"outline"} onClick={()=>setStatus(s)} className="capitalize">{s}</Button>)}</div>
 {isLoading?<p role="status">Loading appointments…</p>:isError?<div><p>Unable to load requests.</p><Button variant="outline" onClick={()=>refetch()}>Retry</Button></div>:!shown.length?<div className="rounded-xl border bg-card p-8 text-center text-muted-foreground">No {status==="all"?"":status+" "}appointments.</div>:<div className="space-y-3">{shown.map(v=><article key={v.id} className="flex flex-wrap justify-between items-start gap-4 rounded-xl border bg-card p-5"><div><h2 className="font-semibold">{v.propertyName||"Property #"+v.propertyId}</h2><p className="mt-1 text-sm">{v.requestedDate.split("T")[0]} · {v.requestedTime||"Time not specified"}</p><p className="text-sm text-muted-foreground">Tenant #{v.guestId}</p>{v.notes&&<p className="mt-2 text-sm whitespace-pre-wrap">{v.notes}</p>}</div><div className="flex items-center gap-2"><Badge>{v.status}</Badge>{v.status==="pending"&&<><Button disabled={busy!==null} onClick={()=>decide(v.id,"approved")}>Approve</Button><Button variant="outline" disabled={busy!==null} onClick={()=>decide(v.id,"rejected")}>Decline</Button></>}</div></article>)}</div>}
 </DashboardLayout>;
}
