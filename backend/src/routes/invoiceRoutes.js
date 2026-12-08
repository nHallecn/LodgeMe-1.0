const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createInvoice,
  getInvoiceById,
  getInvoicesByLandlord,
  getInvoicesByGuest,
  updateInvoiceStatus,
  deleteInvoice,
} = require("../controllers/invoiceController");

const { access, ownLandlord, tenantRoom } = require("../middleware/resourceAccess");
const { validatePayment, validateInvoice, validateInvoiceStatus, validateRoom, validateAvailability, validateVisitStatus } = require("../middleware/validation");
const router = express.Router();

router.post("/", protect, authorize("landlord", "admin"), access("booking", "bookingId", "owner", "body"), validateInvoice, createInvoice);
router.get("/landlord", protect, authorize("landlord", "admin"), getInvoicesByLandlord);
router.get("/guest", protect, authorize("tenant", "admin"), getInvoicesByGuest);
router.get("/:id", protect, authorize("landlord", "tenant", "admin"), access("invoice"), getInvoiceById);
router.patch("/:id/status", protect, authorize("landlord", "admin"), access("invoice", "id", "owner"), validateInvoiceStatus, updateInvoiceStatus);
router.delete("/:id", protect, authorize("landlord", "admin"), access("invoice", "id", "owner"), deleteInvoice);

module.exports = router;
