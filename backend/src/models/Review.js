const pool = require("../config/db");
// The schema is property-scoped. Only tenants with a completed rental at the
// property can contribute to the public aggregate or write a review.
const eligibility = "EXISTS (SELECT 1 FROM bookings b JOIN rooms r ON r.id=b.roomId WHERE b.guestId=rv.userId AND r.propertyId=rv.propertyId AND b.status='completed' AND b.startDate <= CURRENT_DATE)";
class Review {
  static async create(propertyId, userId, rating, comment) {
    try {
      const [result] = await pool.execute(
        "INSERT INTO reviews (propertyId,userId,rating,comment) SELECT p.id, ?, ?, ? FROM properties p WHERE p.id=? AND EXISTS (SELECT 1 FROM bookings b JOIN rooms r ON r.id=b.roomId WHERE b.guestId=? AND r.propertyId=p.id AND b.status='completed' AND b.startDate <= CURRENT_DATE)",
        [userId,rating,comment||null,propertyId,userId]);
      if(!result.affectedRows) throw Object.assign(new Error("A completed rental at this property is required"),{statusCode:403});
      return result.insertId;
    } catch (error) {
      if(error.code==="ER_DUP_ENTRY") throw Object.assign(new Error("You have already reviewed this property"),{statusCode:409});
      throw error;
    }
  }
  static async list(propertyId) {
    const [rows] = await pool.execute("SELECT rv.id,rv.rating,rv.comment,rv.createdAt FROM reviews rv WHERE rv.propertyId=? AND "+eligibility+" ORDER BY rv.createdAt DESC,rv.id DESC LIMIT 30",[propertyId]);
    return rows;
  }
  static async summaries(ids) {
    if(!ids.length) return [];
    const [rows]=await pool.execute("SELECT rv.propertyId, COUNT(*) AS reviewCount, AVG(rv.rating) AS averageRating FROM reviews rv WHERE rv.propertyId IN ("+ids.map(()=>"?").join(",")+") AND "+eligibility+" GROUP BY rv.propertyId",ids);
    return rows;
  }
}
module.exports=Review;
