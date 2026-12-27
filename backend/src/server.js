const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const authRoutes               = require("./routes/authRoutes");
const propertyRoutes           = require("./routes/propertyRoutes");
const bookingRoutes            = require("./routes/bookingRoutes");
const paymentRoutes            = require("./routes/paymentRoutes");
const invoiceRoutes            = require("./routes/invoiceRoutes");
const maintenanceTicketRoutes  = require("./routes/maintenanceTicketRoutes");
const visitRequestRoutes       = require("./routes/visitRequestRoutes");
const errorHandler             = require("./utils/errorHandler");

const app = express();

app.disable("x-powered-by");

// Hosting probes check the Express process without consuming the API request quota.
app.get("/healthz", (_req, res) => {
  res.set("Cache-Control", "no-store").status(200).json({ status: "ok" });
});

const allowedOrigins = new Set((process.env.CORS_ORIGINS || (process.env.NODE_ENV === "production" ? "" : "http://localhost:8081,http://localhost:5173,http://localhost:3000")).split(",").map(s => s.trim()).filter(Boolean));
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)) }));
const { rateLimit } = require("./middleware/rateLimit");
app.use(rateLimit({ limit: 300, windowMs: 60_000 }));
app.use("/api/auth", rateLimit({ limit: 20, windowMs: 60_000 }));
// Increased limit to handle up to 3 base64-encoded images per request (~2MB each → ~8MB encoded)
// Preserve legacy image uploads while bounding other request bodies.
const smallJson = express.json({ limit: "128kb" });
const imageJson = express.json({ limit: "10mb" });
const imagePath = new RegExp("^/api/properties(?:/\\d+(?:/rooms)?|/rooms/\\d+)?/?$");
app.use((req, res, next) => {
  const imageWrite = ["POST", "PUT"].includes(req.method) && imagePath.test(req.path);
  (imageWrite ? imageJson : smallJson)(req, res, next);
});
app.use(express.urlencoded({ extended: false, limit: "128kb" }));

app.use("/api/auth",                authRoutes);
app.use("/api/properties",          propertyRoutes);
app.use("/api/bookings",            bookingRoutes);
app.use("/api/payments",            paymentRoutes);
app.use("/api/invoices",            invoiceRoutes);
app.use("/api/maintenance-tickets", maintenanceTicketRoutes);
app.use("/api/visits",              visitRequestRoutes);


app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (require.main === module) app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
module.exports = app;
