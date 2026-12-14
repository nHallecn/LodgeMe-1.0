import type { Property, Room } from "@/types";
export function rentText(amount: number) { return new Intl.NumberFormat("en-CM", { maximumFractionDigits: 0 }).format(amount) + " FCFA"; }
export function propertyCardData(p: Property) {
  const rooms: Room[] = p.matchingRooms ?? p.rooms ?? [];
  const prices = rooms.map(r => Number(r.monthlyRent ?? r.price)).filter(n => Number.isFinite(n) && n > 0);
  return { id: String(p._id || p.id), title: p.title || p.name || "Rental property", location: [p.neighborhood || p.address, p.city].filter(Boolean).join(", "), price: prices.length ? Math.min(...prices) : 0, type: p.type, imageUrl: p.images?.[0], rooms: rooms.length, averageRating:p.averageRating, reviewCount:p.reviewCount };
}
export function validRange(start: string, end: string) { return Boolean(start && (!end || end > start)); }
