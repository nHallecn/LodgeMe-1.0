import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { reviewsAPI } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
type Review={id:number;rating:number;comment?:string;createdAt:string};
export default function PropertyReviews({propertyId,onPosted}:{propertyId:string;onPosted:()=>void}){
 const {user,isAuthenticated}=useAuth();
 const {data:reviews=[],isError,isLoading,refetch}=useQuery({queryKey:["reviews",propertyId],queryFn:async()=>{const {data}=await reviewsAPI.list(propertyId);return data as Review[];}});
 const [rating,setRating]=useState(5),[comment,setComment]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");try{await reviewsAPI.create(propertyId,rating,comment);setComment("");setMessage("Review published.");await refetch();onPosted();}catch(err){const error=err as {response?:{data?:{message?:string}}};setMessage(error.response?.data?.message||"Review could not be published.");}finally{setBusy(false);}}
 return <section className="rounded-xl border bg-card p-6"><h2 className="font-display text-xl font-bold">Tenant reviews</h2><p className="mt-1 text-sm text-muted-foreground">Only tenants with a completed rental at this property can review it. Latest 30 reviews.</p>
 {isLoading?<p className="mt-4">Loading…</p>:isError?<button className="mt-4 text-primary underline" onClick={()=>refetch()}>Could not load reviews. Retry</button>:!reviews.length?<p className="mt-4 text-sm">No eligible reviews yet.</p>:<div className="mt-5 space-y-4">{reviews.map(r=><article key={r.id} className="border-b pb-4"><div className="flex items-center justify-between gap-3"><span className="flex gap-1 items-center font-semibold"><Star size={16} className="fill-amber-400 text-amber-500"/>{r.rating}/5</span><span className="text-xs text-muted-foreground">{String(r.createdAt).slice(0,10)}</span></div>{r.comment&&<p className="mt-2 whitespace-pre-wrap text-sm break-words">{r.comment}</p>}</article>)}</div>}
 {isAuthenticated&&user?.role==="tenant"&&<form onSubmit={submit} className="mt-5 space-y-3"><label className="block text-sm font-medium">Rating<select className="ml-2 rounded border bg-background p-2" value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label><label className="block text-sm font-medium">Your experience<textarea className="mt-1 w-full rounded border bg-background p-3" maxLength={2000} rows={3} value={comment} onChange={e=>setComment(e.target.value)}/></label><Button disabled={busy}>Publish review</Button>{message&&<p role="status" className="text-sm">{message}</p>}</form>}
 </section>;
}
