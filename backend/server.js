require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/database");
const { getSecret } = require("./middleware/auth");
const authRoutes = require("./routes/authRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

/* ---------------- CONFIG CHECK ---------------- */
// Stop at once if the login-token secret is missing or too short.
try {
  getSecret();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

/* ---------------- DB CONNECT ---------------- */
connectDB();

/* ---------------- CORS ---------------- */
// Only the sites listed in FRONTEND_URLS (comma separated) may call this API from a browser.
// The old check accepted any address that merely *contained* "vercel.app" or "localhost",
// so anyone could host a page on their own vercel.app site and call the API.
const DEFAULT_FRONTEND_URLS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://movie-ticket-booking-liart-beta.vercel.app",
];

const allowedOrigins = (process.env.FRONTEND_URLS || DEFAULT_FRONTEND_URLS.join(","))
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Requests with no origin (curl, Postman, server-to-server) are not browser cross-site calls
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      console.log("CORS blocked origin:", origin);
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

/* ---------------- MIDDLEWARE ---------------- */
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
// Render puts one proxy in front of the app
app.set("trust proxy", 1);

/* Request logs */
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});

/* ---------------- ROUTES ---------------- */
app.use("/api", authRoutes);
app.use("/api", bookingRoutes);

/* ---------------- HEALTH ---------------- */
app.get("/", (req, res) => {
  res.json({ success: true, message: "Movie Ticket Booking API Running" });
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    env: process.env.NODE_ENV,
  });
});

app.get("/api/test-db", (req, res) => {
  res.json({
    state: mongoose.connection.readyState,
    dbName: mongoose.connection.name,
  });
});

/* ---------------- ERROR HANDLER ---------------- */
app.use((err, req, res, next) => {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(400).json({ success: false, message: "Validation Error" });
  }

  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: "Duplicate record" });
  }

  res.status(500).json({ success: false, message: "Server error" });
});

/* ---------------- 404 ---------------- */
app.use("*", (req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

/* ---------------- SERVER ---------------- */
app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});

/* graceful shutdown */
process.on("SIGINT", async () => {
  await mongoose.connection.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await mongoose.connection.close();
  process.exit(0);
});

module.exports = app;