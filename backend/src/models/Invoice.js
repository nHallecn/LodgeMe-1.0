const pool = require("../config/db");

class Invoice {
  static async create(bookingId, landlordId, amount, dueDate) {
    const [result] = await pool.execute(
      "INSERT INTO invoices (bookingId, landlordId, amount, dueDate) SELECT b.id,p.landlordId,?,? FROM bookings b JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId WHERE b.id=? AND p.landlordId=?",
      [amount, dueDate, bookingId, landlordId]
    );
    if (!result.affectedRows) throw Object.assign(new Error('Booking not found'), {statusCode:404});
    return result.insertId;
  }

  static async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM invoices WHERE id = ?", [id]);
    return rows[0];
  }

  static async findByLandlordId(landlordId) {
    const [rows] = await pool.execute(
      "SELECT f.* FROM invoices f JOIN bookings b ON b.id=f.bookingId JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId WHERE f.landlordId = ? AND f.landlordId=p.landlordId ORDER BY f.createdAt DESC", [landlordId]
    );
    return rows;
  }

  static async findByGuestId(guestId) {
    const [rows] = await pool.execute(
      `SELECT i.* FROM invoices i
       JOIN bookings b ON i.bookingId = b.id
       JOIN rooms r ON r.id=b.roomId JOIN properties p ON p.id=r.propertyId
       WHERE b.guestId = ? AND i.landlordId=p.landlordId ORDER BY i.createdAt DESC`,
      [guestId]
    );
    return rows;
  }

  static async updateStatus(id, status, paidDate = null) {
    const [result] = await pool.execute(
      "UPDATE invoices SET status = ?, paidDate = ? WHERE id = ? AND status IN ('pending','overdue')",
      [status, status === "paid" ? (paidDate || new Date().toISOString().slice(0, 10)) : null, id]
    );
    return result.affectedRows;
  }

  static async delete(id) {
    const [result] = await pool.execute("UPDATE invoices SET status = 'cancelled', paidDate = NULL WHERE id = ? AND status IN ('pending','overdue')", [id]);
    if (!result.affectedRows) throw Object.assign(new Error("Only unpaid invoices may be cancelled"), {statusCode: 409});
    return result.affectedRows;
  }
}
module.exports = Invoice;
