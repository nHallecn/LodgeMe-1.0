const { date } = require("../middleware/validation");
function failure(message, statusCode = 409) { return Object.assign(new Error(message), {statusCode}); }
function validateDates(start, end) {
  if (!date(start) || (end != null && end !== "" && (!date(end) || end <= start))) {
    throw failure("Invalid booking date range", 400);
  }
}
const transitions = { pending: ["active", "cancelled"], active: ["completed", "cancelled"], completed: [], cancelled: [] };
function validateTransition(from, to) {
  if (!Object.hasOwn(transitions, to)) throw failure("Invalid booking status", 400);
  if (from !== to && !transitions[from]?.includes(to)) throw failure("Invalid booking status transition");
}
module.exports = { failure, validateDates, validateTransition };
