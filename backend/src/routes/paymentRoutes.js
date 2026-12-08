
const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  recordPayment, getPaymentById, getPaymentsByLandlord,
  getPaymentsByGuest, updatePayment, deletePayment,
} = require("../controllers/paymentController");

const { access, ownLandlord, tenantRoom } = require("../middleware/resourceAccess");
const { validatePayment, validateInvoice, validateInvoiceStatus, validateRoom, validateAvailability, validateVisitStatus } = require("../middleware/validation");
const router = express.Router();

router.post("/",        protect, authorize("landlord","admin"), access("booking", "bookingId", "owner", "body"), validatePayment, recordPayment);
router.get("/landlord", protect, authorize("landlord","admin"),            getPaymentsByLandlord);
router.get("/guest",    protect, authorize("tenant","admin"),              getPaymentsByGuest);
router.get("/:id",      protect, authorize("landlord","tenant","admin"), access("payment"), getPaymentById);
router.put("/:id",      protect, authorize("landlord","admin"), access("payment", "id", "owner"), validatePayment, updatePayment);
router.delete("/:id",   protect, authorize("landlord","admin"), access("payment", "id", "owner"), deletePayment);

module.exports = router;
