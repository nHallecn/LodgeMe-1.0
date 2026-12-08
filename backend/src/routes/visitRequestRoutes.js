
const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createVisitRequest, getVisitRequestById,
  getGuestVisits, updateVisitStatus, getLandlordVisits,
} = require("../controllers/visitRequestController");

const { access, ownLandlord, tenantRoom } = require("../middleware/resourceAccess");
const { validatePayment, validateInvoice, validateInvoiceStatus, validateRoom, validateAvailability, validateVisitStatus } = require("../middleware/validation");
const router = express.Router();

router.post("/",            protect, authorize("tenant","admin"),   createVisitRequest);
router.get("/my-visits",    protect, authorize("tenant","admin"),   getGuestVisits);
router.get("/landlord",     protect, authorize("landlord","admin"), getLandlordVisits);
router.get("/:id",          protect, access("visit"), getVisitRequestById);
router.patch("/:id/status", protect, authorize("landlord","admin"), access("visit", "id", "owner"), validateVisitStatus, updateVisitStatus);

module.exports = router;
