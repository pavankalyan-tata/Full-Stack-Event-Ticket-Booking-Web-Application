require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const os      = require('os');

const authRoutes    = require('./routes/authRoutes');
const eventRoutes   = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const otpRoutes     = require('./routes/otpRoutes');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Get local network IP for QR code scanning from mobile ────────────────────
function getLocalIP() {
  const ifaces = os.networkInterfaces();
  for (const iface of Object.values(ifaces)) {
    for (const alias of iface) {
      if (alias.family === 'IPv4' && !alias.internal) {
        return alias.address;
      }
    }
  }
  return 'localhost';
}
const LOCAL_IP = getLocalIP();

// Allow requests from both localhost AND network IP (for mobile QR scanning)
app.use(cors({
  origin: (origin, cb) => cb(null, true), // allow all origins on local dev
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve AI-generated event images
app.use('/public', express.static(path.join(__dirname, 'public')));

app.use('/api/auth',   authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/book',   bookingRoutes);
app.use('/api/otp',    otpRoutes);

// ── Network info endpoint (used by frontend to build QR code URLs) ───────────
app.get('/api/network-url', (req, res) => {
  res.json({
    clientUrl: `http://${LOCAL_IP}:3000`,
    serverUrl: `http://${LOCAL_IP}:${PORT}`,
    ip: LOCAL_IP,
  });
});

app.get('/', (req, res) => res.json({ message: '🎟️ Ticket Booking API v2.0', status: 'OK' }));

app.use((req, res) => res.status(404).json({ error: `${req.method} ${req.path} not found` }));
app.use((err, req, res, next) => res.status(500).json({ error: 'Internal server error' }));

app.listen(PORT, '0.0.0.0', () => {   // listen on ALL interfaces for mobile access
  console.log(`\n🚀 Server: http://localhost:${PORT}`);
  console.log(`📱 Network: http://${LOCAL_IP}:${PORT}  ← mobile devices use this`);
  console.log(`   POST /api/auth/login`);
  console.log(`   GET  /api/events`);
  console.log(`   GET  /api/events/all`);
  console.log(`   POST /api/events`);
  console.log(`   PUT  /api/events/:id`);
  console.log(`   DELETE /api/events/:id`);
  console.log(`   POST /api/book`);
  console.log(`   GET  /api/book/stats\n`);
});
