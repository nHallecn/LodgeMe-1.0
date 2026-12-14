const pool = require("../config/db");
const { validId } = require("../middleware/resourceAccess");
const { failure, validateDates, validateTransition } = require("../utils/bookingRules");
async function transaction(run) {
  const conn = await pool.getConnection();
  try { await conn.beginTransaction(); const result = await run(conn); await conn.commit(); return result; }
  catch (err) { await conn.rollback(); throw err; }
  finally { conn.release(); }
}
async function lockRoom(conn, id) {
  const [rooms] = await conn.execute("SELECT id, isAvailable FROM rooms WHERE id = ? FOR UPDATE", [id]);
  if (!rooms.length) throw failure("Room not found", 404);
  return rooms[0];
}
// Half-open date intervals [start, end); NULL means an open-ended rental.
// A pending request is not a reservation. Activation serializes on the room row.
async function assertNoOverlap(conn, roomId, start, end, excludedId = 0) {
  const [rows] = await conn.execute(
    "SELECT id FROM bookings WHERE roomId = ? AND id <> ? AND status = 'active' AND (? IS NULL OR startDate < ?) AND (endDate IS NULL OR endDate > ?) LIMIT 1 FOR UPDATE",
    [roomId, excludedId, end, end, start]);
  if (rows.length) throw failure("Room is already booked for the requested dates");
}

class Booking {
  static async create(guestId, roomId, startDate, endDate) {
    if (!validId(roomId)) throw failure("Invalid room ID", 400);
    validateDates(startDate, endDate);
    return transaction(async conn => {
      const room = await lockRoom(conn, roomId);
      if (!room.isAvailable) throw failure("Room is not accepting bookings");
      await assertNoOverlap(conn, roomId, startDate, endDate || null);
      const [existing] = await conn.execute("SELECT id FROM bookings WHERE roomId=? AND guestId=? AND status='pending' AND startDate=? AND endDate <=> ? LIMIT 1 FOR UPDATE",[roomId,guestId,startDate,endDate||null]);
      if(existing.length) return existing[0].id;
      const [result] = await conn.execute(
        "INSERT INTO bookings (guestId, roomId, startDate, endDate) VALUES (?, ?, ?, ?)",
        [guestId, roomId, startDate, endDate || null]);
      return result.insertId;
    });
  }

  static async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM bookings WHERE id = ?", [id]);
    return rows[0];
  }

  static async findByGuestId(guestId) {
    const [rows] = await pool.execute(
      "SELECT b.*, p.name AS propertyName, r.roomNumber FROM bookings b JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId WHERE b.guestId = ? ORDER BY b.createdAt DESC", [guestId]
    );
    return rows;
  }

  static async findByRoomId(roomId) {
    const [rows] = await pool.execute("SELECT * FROM bookings WHERE roomId = ?", [roomId]);
    return rows;
  }

  static async findByLandlordId(landlordId) {
    const [rows] = await pool.execute(
      `SELECT b.*, p.name AS propertyName, r.roomNumber FROM bookings b
       JOIN rooms r ON b.roomId = r.id
       JOIN properties p ON r.propertyId = p.id
       WHERE p.landlordId = ?
       ORDER BY b.createdAt DESC`,
      [landlordId]
    );
    return rows;
  }

  static async updateStatus(id, status) {
    if (!validId(id)) throw failure("Invalid booking ID", 400);
    return transaction(async conn => {
      // Always acquire room lock first to serialize activation and creation.
      const [initial] = await conn.execute("SELECT roomId FROM bookings WHERE id = ?", [id]);
      if (!initial.length) return 0;
      const room = await lockRoom(conn, initial[0].roomId);
      const [rows] = await conn.execute("SELECT id, roomId, status, DATE_FORMAT(startDate, '%Y-%m-%d') AS startDate, DATE_FORMAT(endDate, '%Y-%m-%d') AS endDate FROM bookings WHERE id = ? FOR UPDATE", [id]);
      if (!rows.length) return 0;
      const booking = rows[0];
      validateTransition(booking.status, status);
      if (booking.status === status) return 1;
      if (status === "completed" && booking.startDate > new Date().toISOString().slice(0,10)) throw failure("A rental cannot be completed before move-in");
      if (status === "active") {
        if (!room.isAvailable) throw failure("Room is not accepting bookings");
        validateDates(booking.startDate, booking.endDate);
        await assertNoOverlap(conn, booking.roomId, booking.startDate, booking.endDate, id);
      }
      const [result] = await conn.execute("UPDATE bookings SET status = ? WHERE id = ?", [status, id]);
      return result.affectedRows;
    });
  }

  static async delete(id) {
    // Preserve history; only pending requests may be cancelled through DELETE.
    const [result] = await pool.execute("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'pending'", [id]);
    if (!result.affectedRows) throw failure("Only pending bookings can be cancelled this way");
    return result.affectedRows;
  }
}

module.exports = Booking;
