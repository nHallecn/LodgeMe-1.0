import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { propertiesAPI, bookingsAPI, visitsAPI } from "@/lib/api";
import { Property, Room } from "@/types";
import PropertyReviews from "@/components/PropertyReviews";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Heart, ArrowLeft, Loader2, CheckCircle, Images } from "lucide-react";
import { useSaved } from "@/context/SavedContext";
import { rentText, validRange } from "@/lib/listings";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";

function safeJson(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(x => typeof x === "string");
  try { const parsed = JSON.parse(val as string); return Array.isArray(parsed) ? parsed.filter(x => typeof x === "string") : []; } catch { return []; }
}

function normaliseRoom(r: Record<string, unknown>): Room {
  return {
    _id:           String(r.id ?? r._id ?? ""),
    id:            String(r.id ?? r._id ?? ""),
    property:      String(r.propertyId ?? r.property ?? ""),
    roomNumber:    String(r.roomNumber ?? ""),
    type:          String(r.roomType ?? r.type ?? ""),
    roomType:      String(r.roomType ?? r.type ?? ""),
    capacity:      Number(r.capacity) || 0,
    price:         parseFloat(String(r.monthlyRent ?? r.price ?? 0)),
    monthlyRent:   parseFloat(String(r.monthlyRent ?? r.price ?? 0)),
    cautionDeposit:Number(r.cautionDeposit) || 0,
    isAvailable:   Boolean(r.isAvailable ?? true),
    acceptingBookings: Boolean(r.acceptingBookings ?? r.isAvailable ?? false),
    description:   String(r.description ?? ""),
    amenities:     safeJson(r.amenities),
    images:        safeJson(r.images),
  };
}

// ── Book Room Modal ────────────────────────────────────────────────────────
const BookRoomModal = ({ room, propertyTitle, open, onClose, initialStart, initialEnd }:
  { room: Room; propertyTitle: string; open: boolean; onClose: () => void; initialStart?: string; initialEnd?: string }) => {
  const { toast } = useToast();
  const navigate  = useNavigate();
  const [startDate, setStartDate] = useState(initialStart || "");
  const [endDate,   setEndDate]   = useState(initialEnd || "");
  const [loading,   setLoading]   = useState(false);

  const [availability,setAvailability] = useState<"idle"|"checking"|"available"|"unavailable"|"error">("idle");
  useEffect(() => {
    let active=true;
    if (!validRange(startDate,endDate)) { setAvailability("idle"); return; }
    setAvailability("checking");
    const timer=window.setTimeout(()=>{
      propertiesAPI.availability(room._id,startDate,endDate).then(({data})=>{if(active)setAvailability(data.available?"available":"unavailable");}).catch(()=>{if(active)setAvailability("error");});
    },250);
    return ()=>{active=false;window.clearTimeout(timer);};
  },[room._id,startDate,endDate]);
  const handleSubmit = async () => {
    if (!validRange(startDate,endDate) || availability !== "available") { toast({ title: "Choose valid available dates", variant: "destructive" }); return; }
    const roomId = room._id || String(room.id ?? "");
    if (!roomId) { toast({ title: "Invalid room, please try again", variant: "destructive" }); return; }
    setLoading(true);
    try {
      await bookingsAPI.create({ roomId, startDate, endDate: endDate || null });
      toast({ title: "Booking request sent!", description: "The landlord will confirm shortly." });
      onClose();
      navigate("/tenant/bookings");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast({ title: "Booking failed", description: e.response?.data?.message ?? "Please try again.", variant: "destructive" });
    } finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Book Room {room.roomNumber}</DialogTitle>
          <DialogDescription>{propertyTitle}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="rounded-lg bg-secondary p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground capitalize">{room.type}</p>
              <p className="text-lg font-bold text-primary">
                XAF {room.price.toLocaleString()}<span className="text-xs font-normal text-muted-foreground">/month</span>
              </p>
            </div>
            <Badge>Room {room.roomNumber}</Badge>
          </div>
          <div className="space-y-2">
            <Label>Move-in Date <span className="text-destructive">*</span></Label>
            <Input type="date" value={startDate} min={new Date().toISOString().split("T")[0]}
              onChange={(e) => {setAvailability("idle");setStartDate(e.target.value);}} />
          </div>
          <div className="space-y-2">
            <Label>Move-out Date <span className="text-xs text-muted-foreground">(optional)</span></Label>
            <Input type="date" value={endDate} min={startDate}
              onChange={(e) => {setAvailability("idle");setEndDate(e.target.value);}} />
          </div>
          <div className="rounded-lg border p-3 text-sm space-y-2">
            <div className="flex justify-between"><span>Monthly rent</span><strong>{rentText(room.price)}</strong></div>
            <div className="flex justify-between"><span>Security deposit</span><strong>{rentText(room.cautionDeposit || 0)}</strong></div>
            <div className="border-t pt-2 flex justify-between"><span>First month + deposit</span><strong>{rentText(room.price + (room.cautionDeposit || 0))}</strong></div>
            <p className="text-xs text-muted-foreground">Estimate only. Confirm payment schedule and any additional costs with the landlord. No payment is collected now.</p>
          </div>
          <p role="status" className="text-sm">{({idle:"Choose your rental dates.",checking:"Checking availability…",available:"Available for these dates. Subject to landlord approval.",unavailable:"This room is not available for the selected dates.",error:"Availability could not be checked. Change dates or try again."})[availability]}</p>
        </div>
        <DialogFooter className="gap-2">
          <button onClick={onClose} disabled={loading}
            className="inline-flex items-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={loading || availability !== "available"}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} Send booking request
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ── Visit Request Modal ────────────────────────────────────────────────────
const VisitModal = ({ propertyId, propertyTitle, open, onClose }:
  { propertyId: string; propertyTitle: string; open: boolean; onClose: () => void }) => {
  const { toast } = useToast();
  const navigate  = useNavigate();
  const [date,    setDate]    = useState("");
  const [time,    setTime]    = useState("");
  const [notes,   setNotes]   = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!date || !time) { toast({ title: "Please select a date and time", variant: "destructive" }); return; }
    setLoading(true);
    try {
      await visitsAPI.create({ propertyId, requestedDate: date, requestedTime: time, notes });
      toast({ title: "Visit request sent!", description: "The landlord will contact you to confirm." });
      onClose();
      navigate("/tenant/visits");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast({ title: "Failed to send request", description: e.response?.data?.message ?? "Please try again.", variant: "destructive" });
    } finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request a Visit</DialogTitle>
          <DialogDescription>{propertyTitle}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Preferred Date <span className="text-destructive">*</span></Label>
            <Input type="date" value={date} min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Preferred Time <span className="text-destructive">*</span></Label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Notes <span className="text-xs text-muted-foreground">(optional)</span></Label>
            <Textarea placeholder="e.g. Coming with my family, interested in ground floor..."
              maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <button onClick={onClose} disabled={loading}
            className="inline-flex items-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={loading}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} Send Request
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ── Main Page ──────────────────────────────────────────────────────────────
const PropertyDetailPage = () => {
  const { id }    = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const {ids, toggle}=useSaved();
  const [galleryOpen,setGalleryOpen]=useState(false);
  const [photo,setPhoto]=useState(0);
  const navigate  = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [property,       setProperty]       = useState<Property | null>(null);
  const [rooms,          setRooms]          = useState<Room[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [selectedRoom,   setSelectedRoom]   = useState<Room | null>(null);
  const [bookModalOpen,  setBookModalOpen]  = useState(false);
  const [visitModalOpen, setVisitModalOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active=true; setLoading(true); setProperty(null); setRooms([]);
    (async () => {
      try {
        const propRes = await propertiesAPI.getById(id);
        const prop = propRes.data;
        if (!active) return;
        setProperty(prop);
        const embedded = (prop.rooms || []) as Record<string, unknown>[];
        if (embedded.length > 0) {
          setRooms(embedded.map(normaliseRoom));
        } else {
          try {
            const r = await propertiesAPI.getRooms(id);
            const raw = Array.isArray(r.data) ? r.data : r.data?.rooms || [];
            if(active) setRooms(raw.map(normaliseRoom));
          } catch { if(active) setRooms([]); }
        }
      } catch { if(active) setProperty(null); }
      finally { if(active) setLoading(false); }
    })();
    return ()=>{active=false;};
  }, [id]);

  const isTenant = isAuthenticated && user?.role === "tenant";
  const propTitle = property?.title || property?.name || "";
  const propId    = String(property?._id ?? property?.id ?? "");
  const images    = safeJson(property?.images);
  const amenities = safeJson(property?.amenities);

  if (loading) return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    </div>
  );

  if (!property) return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold">Property Not Found</h2>
        <button onClick={() => navigate("/properties")}
          className="mt-4 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Back to Properties
        </button>
      </div>
      <Footer />
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <button onClick={() => navigate("/properties")}
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Properties
        </button>

        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="font-display text-3xl font-bold md:text-4xl">{propTitle}</h1><p className="mt-2 flex items-center gap-1 text-muted-foreground"><MapPin size={16}/>{property.neighborhood ?? property.address}, {property.city}</p>{Boolean(property.reviewCount)&&property.averageRating!=null&&<p className="mt-2 text-sm font-semibold">{property.averageRating.toFixed(1)} / 5 · {property.reviewCount} tenant reviews</p>}</div>
          <button onClick={()=>toggle(propId)} aria-pressed={ids.includes(propId)} className="flex items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm font-semibold"><Heart size={18} fill={ids.includes(propId)?"currentColor":"none"}/>{ids.includes(propId)?"Saved":"Save home"}</button>
        </div>
        <div className="relative mb-8 overflow-hidden rounded-2xl bg-muted">
          {images.length ? <button onClick={()=>{setPhoto(0);setGalleryOpen(true);}} className="block w-full text-left" aria-label="Open photo gallery"><img src={images[0]} alt={propTitle} className="max-h-[520px] w-full object-cover aspect-[16/9]"/><span className="absolute bottom-4 right-4 flex items-center gap-2 rounded-lg bg-white px-4 py-2 font-medium text-slate-900"><Images size={18}/> All {images.length} photos</span></button> : <div className="aspect-[16/9] grid place-items-center text-muted-foreground">No property photos provided</div>}
        </div>
        <Dialog open={galleryOpen} onOpenChange={setGalleryOpen}><DialogContent className="max-w-4xl"><DialogHeader><DialogTitle>Property photos</DialogTitle><DialogDescription>{photo+1} of {images.length}</DialogDescription></DialogHeader>{images[photo]&&<img src={images[photo]} alt={propTitle+" photo "+(photo+1)} className="max-h-[65vh] w-full object-contain"/>}<div className="flex justify-between"><button disabled={photo===0} onClick={()=>setPhoto(i=>i-1)} className="rounded border px-4 py-2 disabled:opacity-40">Previous</button><button disabled={photo>=images.length-1} onClick={()=>setPhoto(i=>i+1)} className="rounded border px-4 py-2 disabled:opacity-40">Next</button></div></DialogContent></Dialog>
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card><CardContent className="p-6">
              <h3 className="font-display text-lg font-semibold mb-3">Description</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{property.description}</p>
            </CardContent></Card>

            {amenities.length > 0 && (
              <Card><CardContent className="p-6">
                <h3 className="font-display text-lg font-semibold mb-3">Amenities</h3>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {amenities.map((a) => (
                    <div key={a} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" /> {a}
                    </div>
                  ))}
                </div>
              </CardContent></Card>
            )}

            {/* Rooms */}
            <div>
              <h3 className="font-display text-lg font-semibold mb-4">Rooms & monthly rent</h3>
              {rooms.length === 0
                ? <p className="text-sm text-muted-foreground">No rooms listed yet.</p>
                : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {rooms.map((room) => (
                      <Card key={room._id} className={!room.acceptingBookings ? "opacity-60" : ""}>
                        <CardContent className="p-5">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-display font-semibold">Room {room.roomNumber}</span>
                            <Badge variant={room.isAvailable ? "default" : "secondary"}>
                              {room.isAvailable ? "Available" : room.acceptingBookings ? "Occupied today" : "Not accepting requests"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground capitalize mb-2">{room.type} · Up to {room.capacity || 1} people</p>
                          {room.images?.[0] && <img src={room.images[0]} alt={"Room "+room.roomNumber} loading="lazy" className="mb-3 aspect-[16/10] w-full rounded-lg object-cover"/>}
                          <p className="text-sm text-muted-foreground mb-2">Deposit: {rentText(room.cautionDeposit||0)}</p>
                          <p className="font-display text-xl font-bold text-primary">
                            XAF {room.price.toLocaleString()}
                            <span className="text-xs font-normal text-muted-foreground">/month</span>
                          </p>
                          {room.acceptingBookings && isTenant && (
                            <button onClick={() => { setSelectedRoom(room); setBookModalOpen(true); }}
                              className="mt-3 w-full inline-flex justify-center items-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                              Check dates & book
                            </button>
                          )}
                          {room.acceptingBookings && !isAuthenticated && (
                            <button onClick={() => navigate("/login?returnTo="+encodeURIComponent(window.location.pathname+window.location.search))}
                              className="mt-3 w-full inline-flex justify-center items-center rounded-md border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent">
                              Sign in to Book
                            </button>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
            </div>
            <PropertyReviews propertyId={propId} onPosted={()=>propertiesAPI.getById(propId).then(({data})=>setProperty(data)).catch(()=>{})}/>
          </div>

          {/* Sidebar */}
          <div>
            <Card className="sticky top-24">
              <CardContent className="p-6 space-y-3">
                <h3 className="font-display text-lg font-semibold">Interested?</h3>
                {isTenant ? (
                  <>
                    <button onClick={() => setVisitModalOpen(true)}
                      className="w-full inline-flex justify-center items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                      Request a Visit
                    </button>
                    <p className="text-xs text-center text-muted-foreground">
                      Or pick a specific room above and click "Book This Room"
                    </p>
                  </>
                ) : isAuthenticated ? (
                  <p className="text-sm text-muted-foreground">
                    Only tenants can book or request visits. You are logged in as a {user?.role}.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">Sign in as a tenant to book or visit.</p>
                    <button onClick={() => navigate("/login?returnTo="+encodeURIComponent(window.location.pathname+window.location.search))}
                      className="w-full inline-flex justify-center items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                      Sign In
                    </button>
                    <button onClick={() => navigate("/register")}
                      className="w-full inline-flex justify-center items-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent">
                      Create Account
                    </button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {selectedRoom && (
        <BookRoomModal room={selectedRoom} propertyTitle={propTitle}
          initialStart={params.get("startDate")||""} initialEnd={params.get("endDate")||""} open={bookModalOpen} onClose={() => { setBookModalOpen(false); setSelectedRoom(null); }} />
      )}
      <VisitModal propertyId={propId} propertyTitle={propTitle}
        open={visitModalOpen} onClose={() => setVisitModalOpen(false)} />

      <Footer />
    </div>
  );
};

export default PropertyDetailPage;
