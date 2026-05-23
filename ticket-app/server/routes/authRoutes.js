// routes/authRoutes.js  — Admin login / register with email OTP verification
const express    = require('express');
const router     = express.Router();
const db         = require('../db');
const { sendMail } = require('../utils/mailer');

// ── Helpers ──────────────────────────────────────────────────────────────────
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function otpEmailHtml(name, otp) {
  return `
  <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;background:#0a0a0f;border-radius:16px;overflow:hidden;border:1px solid #2a2a3e;">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:32px 24px;text-align:center;">
      <div style="font-size:40px;margin-bottom:8px;">🎟️</div>
      <h1 style="color:#fff;margin:0;font-size:22px;font-weight:800;letter-spacing:-0.5px;">TicketDesk Admin</h1>
      <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;font-size:13px;">Admin Registration Verification</p>
    </div>

    <!-- Body -->
    <div style="padding:32px 24px;">
      <p style="color:#e2e8f0;font-size:15px;margin:0 0 20px;">Hi <strong style="color:#a78bfa;">${name}</strong>,</p>
      <p style="color:#94a3b8;font-size:14px;line-height:1.6;margin:0 0 28px;">
        You're registering as an admin on <strong style="color:#e2e8f0;">TicketDesk</strong>.
        Use the verification code below to complete your registration.
        This code expires in <strong style="color:#f59e0b;">10 minutes</strong>.
      </p>

      <!-- OTP Box -->
      <div style="background:#1a1a2e;border:2px dashed #7c3aed;border-radius:12px;padding:24px;text-align:center;margin:0 0 28px;">
        <p style="color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 10px;">Your Verification Code</p>
        <div style="font-size:42px;font-weight:900;letter-spacing:12px;color:#a78bfa;font-family:'Courier New',monospace;">${otp}</div>
      </div>

      <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0;">
        ⚠️ If you didn't request this, please ignore this email. Do not share this code with anyone.
      </p>
    </div>

    <!-- Footer -->
    <div style="background:#0f0f1a;padding:16px 24px;text-align:center;border-top:1px solid #1e1e30;">
      <p style="color:#475569;font-size:11px;margin:0;">© 2025 TicketDesk Admin Portal · This is an automated message</p>
    </div>
  </div>`;
}

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required' });

  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role FROM admin_users WHERE email = ? AND password = ?',
      [email.trim(), password]
    );
    if (rows.length === 0)
      return res.status(401).json({ error: 'Invalid email or password' });

    res.json({ success: true, user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Login failed', details: err.message });
  }
});

// ── POST /api/auth/verify ─────────────────────────────────────────────────────
router.post('/verify', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'No user id' });
  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role FROM admin_users WHERE id = ?', [userId]
    );
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' });
    res.json({ success: true, user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Verify failed' });
  }
});

// ── POST /api/auth/send-registration-otp ─────────────────────────────────────
// Step 1 of registration: validate details + send OTP to admin's email
router.post('/send-registration-otp', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name?.trim() || !email?.trim() || !password)
    return res.status(400).json({ error: 'Name, email, and password are required' });

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Invalid email address' });

  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters' });

  try {
    // Check email not already taken
    const [existing] = await db.query(
      'SELECT id FROM admin_users WHERE email = ?', [email.trim()]
    );
    if (existing.length > 0)
      return res.status(400).json({ error: 'An admin with this email already exists' });

    // Invalidate any existing OTPs for this email
    await db.query(
      'UPDATE otp_verifications SET is_used=1 WHERE email=? AND is_used=0',
      [email.trim()]
    );

    // Generate and store new OTP (10 min expiry)
    const otp = generateOTP();
    await db.query(
      `INSERT INTO otp_verifications (email, otp_code, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`,
      [email.trim(), otp]
    );

    console.log(`\n🔐 Admin Registration OTP for ${email}: ${otp}\n`);

    // Send OTP email
    try {
      await sendMail({
        from: '"TicketDesk Admin" <no-reply@ticketdesk.app>',
        to: email.trim(),
        subject: `🔐 Your Admin Registration OTP — ${otp}`,
        html: otpEmailHtml(name.trim(), otp),
      });
      console.log(`✉️ OTP email sent to ${email.trim()}`);
    } catch (mailErr) {
      console.error('Email send failed:', mailErr.message);
      // Still return success — OTP is in the console as fallback
    }

    res.json({
      success: true,
      message: `Verification code sent to ${email.trim()}. Check your inbox (and spam folder).`,
    });

  } catch (err) {
    res.status(500).json({ error: 'Failed to send OTP', details: err.message });
  }
});

// ── POST /api/auth/register ───────────────────────────────────────────────────
// Step 2 of registration: verify OTP + create admin account
router.post('/register', async (req, res) => {
  const { name, email, password, otp } = req.body;

  if (!name?.trim() || !email?.trim() || !password || !otp)
    return res.status(400).json({ error: 'All fields including OTP are required' });

  try {
    // Verify OTP
    const [otpRows] = await db.query(
      `SELECT id FROM otp_verifications
       WHERE email=? AND otp_code=? AND is_used=0 AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [email.trim(), otp.toString().trim()]
    );

    if (otpRows.length === 0)
      return res.status(400).json({ error: 'Invalid or expired verification code. Please request a new one.' });

    // Mark OTP as used
    await db.query('UPDATE otp_verifications SET is_used=1 WHERE id=?', [otpRows[0].id]);

    // Re-check email uniqueness (race condition safety)
    const [existing] = await db.query(
      'SELECT id FROM admin_users WHERE email = ?', [email.trim()]
    );
    if (existing.length > 0)
      return res.status(400).json({ error: 'An admin with this email already exists' });

    // Create admin account
    const [result] = await db.query(
      'INSERT INTO admin_users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name.trim(), email.trim(), password, 'admin']
    );

    console.log(`✅ New admin registered: ${name.trim()} <${email.trim()}>`);

    res.json({
      success: true,
      user: { id: result.insertId, name: name.trim(), email: email.trim(), role: 'admin' },
    });

  } catch (err) {
    res.status(500).json({ error: 'Registration failed', details: err.message });
  }
});

module.exports = router;
