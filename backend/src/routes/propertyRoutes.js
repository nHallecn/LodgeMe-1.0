const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  getPropertiesByLandlord,
  addRoom,
  updateRoom,
  deleteRoom,
  getRoomById,
  checkRoomAvailability,
  getRoomsByProperty,
  updateRoomAvailability,
} = require("../controllers/propertyController");

const { access, ownLandlord, tenantRoom } = require("../middleware/resourceAccess");
const { validatePayment, validateInvoice, validateInvoiceStatus, validateRoom, validateAvailability, validateVisitStatus } = require("../middleware/validation");
const router = express.Router();

// ── Static/specific paths MUST come before dynamic /:id routes ───────────────

// Public
router.get("/", getProperties);

// Landlord-specific — must be before /:id or Express matches "landlord" as the id
router.get("/landlord/:landlordId", protect, authorize("landlord", "admin"), ownLandlord, getPropertiesByLandlord);

// Room sub-routes — must be before /:id
router.get("/rooms/:roomId", getRoomById);
router.get("/rooms/:roomId/availability", checkRoomAvailability);
router.put("/rooms/:roomId", protect, authorize("landlord", "admin"), access("room", "roomId", "owner"), validateRoom, updateRoom);
router.delete("/rooms/:roomId", protect, authorize("landlord", "admin"), access("room", "roomId", "owner"), deleteRoom);
router.patch("/rooms/:roomId/availability", protect, authorize("landlord", "admin"), access("room", "roomId", "owner"), validateAvailability, updateRoomAvailability);

// Dynamic /:id routes — after all static paths
router.get("/:id", getPropertyById);
router.put("/:id", protect, authorize("landlord", "admin"), access("property", "id", "owner"), updateProperty);
router.delete("/:id", protect, authorize("landlord", "admin"), access("property", "id", "owner"), deleteProperty);
router.get("/:propertyId/rooms", getRoomsByProperty);
router.post("/:propertyId/rooms", protect, authorize("landlord", "admin"), access("property", "propertyId", "owner"), validateRoom, addRoom);

// Create property
router.post("/", protect, authorize("landlord", "admin"), createProperty);

module.exports = router;
