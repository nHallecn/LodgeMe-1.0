const { validateDates, failure } = require("./bookingRules");

function discoveryFilters({ minPrice, maxPrice, roomType, isAvailable, startDate, endDate, capacity } = {}) {
  const clauses = [], params = [];
  const add = (sql, ...values) => { clauses.push(sql); params.push(...values); };
  const number = (value, name, integer = false) => {
    if (value === undefined || value === "") return null;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || (integer && (!Number.isInteger(n) || n < 1 || n > 100))) throw failure("Invalid " + name, 400);
    return n;
  };
  const min = number(minPrice, "minimum rent"), max = number(maxPrice, "maximum rent"), guests = number(capacity, "capacity", true);
  if (min !== null && max !== null && min > max) throw failure("Minimum rent exceeds maximum rent", 400);
  if (min !== null) add("r.monthlyRent >= ?", min);
  if (max !== null) add("r.monthlyRent <= ?", max);
  if (guests !== null) add("r.capacity >= ?", guests);
  if (roomType) {
    if (!["single", "double", "studio", "apartment"].includes(roomType)) throw failure("Invalid room type", 400);
    add("r.roomType = ?", roomType);
  }
  if (startDate || endDate) {
    validateDates(startDate, endDate);
    add("r.isAvailable = TRUE AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.roomId = r.id AND b.status = 'active' AND (? IS NULL OR b.startDate < ?) AND (b.endDate IS NULL OR b.endDate > ?))", endDate || null, endDate || null, startDate);
  } else if (isAvailable !== undefined && isAvailable !== "") {
    if (!["true", "false", "1", "0"].includes(String(isAvailable))) throw failure("Invalid availability filter", 400);
    const available = isAvailable === true || isAvailable === "true" || isAvailable === "1";
    add((available ? "" : "NOT ") + "(r.isAvailable = TRUE AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.roomId = r.id AND b.status = 'active' AND b.startDate <= CURRENT_DATE AND (b.endDate IS NULL OR b.endDate > CURRENT_DATE)))");
  }
  return { clauses, params };
}
module.exports = { discoveryFilters };
