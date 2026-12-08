
const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createTicket, getTicketById, getTicketsByUser,
  getTicketsByRoom, updateTicket, deleteTicket, getTicketsByLandlord,
} = require("../controllers/maintenanceTicketController");

const { access, ownLandlord, tenantRoom } = require("../middleware/resourceAccess");
const { validatePayment, validateInvoice, validateInvoiceStatus, validateRoom, validateAvailability, validateVisitStatus } = require("../middleware/validation");
const router = express.Router();

router.post("/",            protect, authorize("tenant","admin"), tenantRoom, createTicket);
router.get("/user",         protect, authorize("tenant","admin"),             getTicketsByUser);
router.get("/landlord",     protect, authorize("landlord","admin"),           getTicketsByLandlord);
router.get("/room/:roomId", protect, authorize("tenant","landlord","admin"), access("room", "roomId", "owner"), getTicketsByRoom);
router.get("/:id",          protect, authorize("tenant","landlord","admin"), access("ticket"), getTicketById);
router.put("/:id",          protect, authorize("tenant","landlord","admin"), access("ticket"), updateTicket);
router.delete("/:id",       protect, authorize("tenant","admin"), access("ticket", "id", "guest"), deleteTicket);

module.exports = router;
