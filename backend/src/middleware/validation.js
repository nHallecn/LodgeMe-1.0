function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value && Number(value.slice(0,4)) >= 1000;
}
function money(value) {
  return (typeof value === "number" || typeof value === "string") &&
    /^\d{1,8}(\.\d{1,2})?$/.test(String(value)) && Number(value) > 0;
}
function check(predicate, message) {
  return (req, res, next) => predicate(req.body || {}) ? next() : res.status(400).json({message});
}
const validatePayment = check(b => money(b.amount) && date(b.paymentDate) &&
  ["cash","mobile_money","bank_transfer","other"].includes(b.paymentMethod) &&
  (b.receiptNumber == null || (typeof b.receiptNumber === "string" && b.receiptNumber.length <= 100)) &&
  (b.notes == null || typeof b.notes === "string"), "Invalid payment details");
const validateInvoice = check(b => money(b.amount) && date(b.dueDate), "Invalid invoice details");
const validateInvoiceStatus = check(b => ["pending","paid","overdue","cancelled"].includes(b.status) &&
  (b.paidDate == null || (b.status === "paid" && date(b.paidDate))), "Invalid invoice status or payment date");
const validateRoom = check(b => typeof b.roomNumber === "string" && b.roomNumber.trim().length > 0 && b.roomNumber.length <= 50 &&
  ["single","double","studio","apartment"].includes(b.roomType) &&
  (typeof b.capacity === "number" || typeof b.capacity === "string") && Number.isSafeInteger(Number(b.capacity)) && Number(b.capacity) > 0 && Number(b.capacity) <= 2147483647 &&
  money(b.monthlyRent) && (b.cautionDeposit == null || money(b.cautionDeposit) || b.cautionDeposit === 0 || b.cautionDeposit === "0") &&
  (b.isAvailable === undefined || typeof b.isAvailable === "boolean"), "Invalid room details");
const validateAvailability = check(b => typeof b.isAvailable === "boolean", "isAvailable must be boolean");
const validateVisitStatus = check(b => ["approved","rejected","pending"].includes(b.status), "Invalid visit status");
module.exports = { date, money, validatePayment, validateInvoice, validateInvoiceStatus, validateRoom, validateAvailability, validateVisitStatus };
