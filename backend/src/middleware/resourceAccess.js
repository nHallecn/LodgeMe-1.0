const queries = {
  property: "SELECT landlordId FROM properties WHERE id = ?",
  room: "SELECT p.landlordId FROM rooms r JOIN properties p ON p.id = r.propertyId WHERE r.id = ?",
  booking: "SELECT b.guestId, p.landlordId FROM bookings b JOIN rooms r ON r.id = b.roomId JOIN properties p ON p.id = r.propertyId WHERE b.id = ?",
  payment: "SELECT b.guestId, p.landlordId FROM payments f JOIN bookings b ON b.id = f.bookingId JOIN rooms r ON r.id = b.roomId JOIN properties p ON p.id = r.propertyId WHERE f.id = ? AND f.landlordId = p.landlordId",
  invoice: "SELECT b.guestId, p.landlordId FROM invoices f JOIN bookings b ON b.id = f.bookingId JOIN rooms r ON r.id = b.roomId JOIN properties p ON p.id = r.propertyId WHERE f.id = ? AND f.landlordId = p.landlordId",
  ticket: "SELECT t.reportedByUserId AS guestId, p.landlordId FROM maintenanceTickets t JOIN rooms r ON t.roomId = r.id JOIN properties p ON p.id = r.propertyId WHERE t.id = ?",
  visit: "SELECT v.guestId, p.landlordId FROM visitRequests v JOIN properties p ON p.id = v.propertyId WHERE v.id = ?",
};
function canAccess(user, row, mode = "read") {
  if (!user || !row) return false;
  if (user.role === "admin") return true;
  if (user.role === "landlord" && mode !== "guest") return Number(row.landlordId) === Number(user.id);
  if (user.role === "tenant" && mode !== "owner") return Number(row.guestId) === Number(user.id);
  return false;
}
function validId(value) {
  return (typeof value === "string" || typeof value === "number") && /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value)) && Number(value) <= 2147483647;
}
function access(kind, field = "id", mode = "read", source = "params", db) {
  if (!queries[kind]) throw new Error("Unknown resource");
  return async (req, res, next) => {
    try {
      const id = req[source]?.[field];
      if (!validId(id)) return res.status(400).json({message: "Invalid resource ID"});
      const [rows] = await (db || require("../config/db")).execute(queries[kind], [id]);
      if (!canAccess(req.user, rows[0], mode)) return res.status(404).json({message: "Resource not found"});
      req.resourceOwner = rows[0].landlordId;
      next();
    } catch (err) { next(err); }
  };
}
function ownLandlord(req, res, next) {
  if (!validId(req.params.landlordId)) return res.status(400).json({message: "Invalid landlord ID"});
  if (req.user.role !== "admin" && Number(req.user.id) !== Number(req.params.landlordId)) return res.status(404).json({message: "Resource not found"});
  next();
}
async function tenantRoom(req, res, next) {
  try {
    const id = req.body?.roomId;
    if (!validId(id)) return res.status(400).json({message: "Invalid room ID"});
    const [rows] = await require("../config/db").execute(
      "SELECT id FROM rooms WHERE id = ? AND (? = 'admin' OR EXISTS (SELECT 1 FROM bookings b WHERE b.roomId = rooms.id AND b.guestId = ? AND b.status = 'active' AND b.startDate <= CURRENT_DATE AND (b.endDate IS NULL OR b.endDate > CURRENT_DATE)))",
      [id, req.user.role, req.user.id]);
    if (!rows.length) return res.status(404).json({message: "Room not found"});
    next();
  } catch (err) { next(err); }
}
module.exports = { access, ownLandlord, tenantRoom, canAccess, validId };
