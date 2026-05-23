// routes/otpRoutes.js
const express = require('express');
const router  = express.Router();
const db      = require('../db');

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// POST /api/otp/generate
router.post('/generate', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  try {
    await db.query('UPDATE otp_verifications SET is_used=1 WHERE email=? AND is_used=0', [email]);
    const otp = generateOTP();
    await db.query(
      `INSERT INTO otp_verifications (email, otp_code, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`,
      [email, otp]
    );
    console.log(`\n📱 OTP for ${email}: ${otp}\n`);
    res.json({ success: true, message: 'OTP sent (check server console)', demo_otp: otp });
  } catch (err) {
    res.status(500).json({ error: 'OTP generate failed' });
  }
});

// POST /api/otp/verify
router.post('/verify', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ error: 'Email and OTP required' });

  try {
    const [rows] = await db.query(
      `SELECT id FROM otp_verifications
       WHERE email=? AND otp_code=? AND is_used=0 AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [email, otp.toString().trim()]
    );
    if (rows.length === 0)
      return res.status(400).json({ error: 'Invalid or expired OTP' });

    await db.query('UPDATE otp_verifications SET is_used=1 WHERE id=?', [rows[0].id]);
    res.json({ success: true, message: 'OTP verified' });
  } catch (err) {
    res.status(500).json({ error: 'Verification failed' });
  }
});

module.exports = router;
