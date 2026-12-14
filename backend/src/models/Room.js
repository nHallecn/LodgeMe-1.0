const pool = require("../config/db");
const { discoveryFilters } = require("../utils/discovery");
const occupancy = "EXISTS (SELECT 1 FROM bookings b WHERE b.roomId = rooms.id AND b.status = 'active' AND b.startDate <= CURRENT_DATE AND (b.endDate IS NULL OR b.endDate > CURRENT_DATE))";

class Room {
  static async create(propertyId, roomNumber, roomType, capacity, monthlyRent, cautionDeposit, isAvailable, description, images) {
    const [result] = await pool.execute(
      `INSERT INTO rooms (propertyId, roomNumber, roomType, capacity, monthlyRent,
                          cautionDeposit, isAvailable, description, images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [propertyId, roomNumber, roomType, capacity, monthlyRent,
       cautionDeposit ?? null, isAvailable ?? true,
       description ?? null,
       JSON.stringify(Array.isArray(images) ? images : [])]
    );
    return result.insertId;
  }

  static async findById(id) {
    const [rows] = await pool.execute("SELECT rooms.*, " + occupancy + " AS occupied FROM rooms WHERE id = ?", [id]);
    const room = rows[0];
    return room && {...room, isAvailable: Boolean(room.isAvailable) && !Boolean(room.occupied)};
  }

  static async findByPropertyId(propertyId) {
    const [rows] = await pool.execute(
      "SELECT rooms.*, " + occupancy + " AS occupied FROM rooms WHERE propertyId = ? ORDER BY roomNumber ASC", [propertyId]
    );
    return rows.map((r) => ({
      id: r.id, _id: String(r.id),
      propertyId: r.propertyId,
      roomNumber: r.roomNumber,
      type: r.roomType, roomType: r.roomType,
      capacity: r.capacity,
      price: parseFloat(r.monthlyRent) || 0,
      monthlyRent: parseFloat(r.monthlyRent) || 0,
      cautionDeposit: r.cautionDeposit,
      isAvailable: Boolean(r.isAvailable) && !Boolean(r.occupied),
      acceptingBookings: Boolean(r.isAvailable),
      description: r.description || "",
      images: (() => { try { return Array.isArray(r.images) ? r.images : JSON.parse(r.images || "[]"); } catch { return []; } })(),
    }));
  }

  static async availability(id, startDate, endDate) {
    const { clauses, params } = discoveryFilters({ startDate, endDate });
    if (!startDate) throw Object.assign(new Error("Move-in date required"), {statusCode:400});
    const [rows] = await pool.execute("SELECT r.id, (" + clauses.join(" AND ") + ") AS available FROM rooms r WHERE r.id = ?", [...params, id]);
    return rows.length ? { available: Boolean(rows[0].available) } : null;
  }

  static async update(id, { roomNumber, roomType, capacity, monthlyRent, cautionDeposit, isAvailable, description, images }) {
    const [result] = await pool.execute(
      `UPDATE rooms SET roomNumber=?, roomType=?, capacity=?, monthlyRent=?,
                        cautionDeposit=?, isAvailable=?, description=?, images=?
       WHERE id=?`,
      [roomNumber, roomType, capacity, monthlyRent,
       cautionDeposit ?? null, isAvailable ?? true,
       description ?? null,
       JSON.stringify(Array.isArray(images) ? images : []),
       id]
    );
    return result.affectedRows;
  }

  static async delete(id) {
    const [result] = await pool.execute("DELETE FROM rooms WHERE id = ? AND NOT EXISTS (SELECT 1 FROM bookings WHERE roomId = rooms.id)", [id]);
    if (!result.affectedRows) throw Object.assign(new Error("Rooms with booking history cannot be deleted"), {statusCode:409});
    return result.affectedRows;
  }

  static async updateAvailability(id, isAvailable) {
    const [result] = await pool.execute(
      "UPDATE rooms SET isAvailable = ? WHERE id = ?", [isAvailable, id]
    );
    return result.affectedRows;
  }
}

module.exports = Room;
