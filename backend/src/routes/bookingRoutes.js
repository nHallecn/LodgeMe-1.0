
const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createBooking, getBookingById, getBookingsByGuest,
  updateBookingStatus, deleteBooking, getBookingsByLandlord,
} = require("../controllers/bookingController");

const { access, ownLandlord, tenantRoom } = require("../middleware/resourceAccess");
const { validatePayment, validateInvoice, validateInvoiceStatus, validateRoom, validateAvailability, validateVisitStatus } = require("../middleware/validation");
const router = express.Router();

router.post("/",            protect, authorize("tenant","admin"),              createBooking);
router.get("/guest",        protect, authorize("tenant","admin"),              getBookingsByGuest);
router.get("/landlord",     protect, authorize("landlord","admin"),            getBookingsByLandlord);
router.get("/:id",          protect, authorize("tenant","landlord","admin"), access("booking"), getBookingById);
router.patch("/:id/status", protect, authorize("landlord","admin"), access("booking", "id", "owner"), updateBookingStatus);
router.delete("/:id",       protect, authorize("tenant","admin"), access("booking", "id", "guest"), deleteBooking);

module.exports = router;
