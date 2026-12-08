
const pool = require("../config/db");

class Payment {
  static async create(bookingId, landlordId, amount, paymentDate, paymentMethod, receiptNumber, notes) {
    const [result] = await pool.execute(
      "INSERT INTO payments (bookingId, landlordId, amount, paymentDate, paymentMethod, receiptNumber, notes) SELECT b.id, p.landlordId, ?, ?, ?, ?, ? FROM bookings b JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId WHERE b.id=? AND p.landlordId=?",
      [amount, paymentDate, paymentMethod, receiptNumber || null, notes || null, bookingId, landlordId]
    );
    if (!result.affectedRows) throw Object.assign(new Error('Booking not found'), {statusCode:404});
    return result.insertId;
  }
  static async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM payments WHERE id = ?", [id]);
    return rows[0];
  }
  static async findByBookingId(bookingId) {
    const [rows] = await pool.execute("SELECT * FROM payments WHERE bookingId = ?", [bookingId]);
    return rows;
  }
  static async findByLandlordId(landlordId) {
    const [rows] = await pool.execute("SELECT f.* FROM payments f JOIN bookings b ON b.id=f.bookingId JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId WHERE f.landlordId = ? AND f.landlordId=p.landlordId ORDER BY f.paymentDate DESC", [landlordId]);
    return rows;
  }
  static async findByGuestId(guestId) {
    const [rows] = await pool.execute(
      `SELECT p.* FROM payments p
       JOIN bookings b ON p.bookingId = b.id
       JOIN rooms r ON r.id=b.roomId JOIN properties prop ON prop.id=r.propertyId
       WHERE b.guestId = ? AND p.landlordId=prop.landlordId ORDER BY p.paymentDate DESC`,
      [guestId]
    );
    return rows;
  }
  static async update(id, { amount, paymentDate, paymentMethod, receiptNumber, notes }) {
    throw Object.assign(new Error("Payment records cannot be edited; use an audited correction workflow"), {statusCode: 409});
  }
  static async delete(id) {
    throw Object.assign(new Error("Payment records cannot be deleted; use an audited correction workflow"), {statusCode: 409});
  }
}
module.exports = Payment;
