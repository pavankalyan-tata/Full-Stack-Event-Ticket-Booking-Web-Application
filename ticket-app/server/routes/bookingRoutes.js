// routes/bookingRoutes.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const nodemailer = require('nodemailer');

let transporter = null;

if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'pavan0kalyan56@gmail.com',
      pass: 'nwcqblakffeqsrec',

    },
    tls: { rejectUnauthorized: false }
  });
  console.log(`✉️ Real Email Sender Ready: ${process.env.EMAIL_USER}`);
} else {
  nodemailer.createTestAccount((err, account) => {
    if (err) return console.error('Failed to create a testing account. ' + err.message);
    transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
      tls: { rejectUnauthorized: false }
    });
    console.log(`✉️ Mock Email Sender Ready: ${account.user}`);
  });
}

function generateRef() {
  const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return 'TB-' + Array.from({ length: 8 }, () => c[Math.floor(Math.random() * c.length)]).join('');
}

// POST /api/book
router.post('/', async (req, res) => {
  const { eventId, name, email, department, numTickets, paymentMethod = 'Card', ticketType = 'Regular' } = req.body;

  if (!name || !email || !department || !numTickets)
    return res.status(400).json({ error: 'All fields are required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Invalid email address' });

  const tickets = parseInt(numTickets, 10);
  if (isNaN(tickets) || tickets < 1)
    return res.status(400).json({ error: 'Tickets must be at least 1' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [eventRows] = await conn.query(
      'SELECT id, price, total_tickets, booked_tickets, name, date_time, venue FROM events WHERE id = ? AND status="active" FOR UPDATE',
      [eventId]
    );
    if (eventRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Event not found or inactive' });
    }

    const event = eventRows[0];
    const available = event.total_tickets - event.booked_tickets;
    if (tickets > available) {
      await conn.rollback();
      return res.status(400).json({ error: `Only ${available} ticket(s) remaining` });
    }

    const multiplier = ticketType === 'VIP' ? 2 : 1;
    const total = (event.price * tickets * multiplier).toFixed(2);
    const ref = generateRef();

    await conn.query(
      `INSERT INTO bookings (event_id,user_name,user_email,department,num_tickets,total_amount,booking_ref,payment_method,ticket_type)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [event.id, name.trim(), email.trim(), department.trim(), tickets, total, ref, paymentMethod, ticketType]
    );
    await conn.query(
      'UPDATE events SET booked_tickets = booked_tickets + ? WHERE id = ?',
      [tickets, event.id]
    );
    await conn.commit();

    let emailPreviewUrl = null;
    if (transporter) {
      try {
        const info = await transporter.sendMail({
          from: '"TicketDesk Support" <no-reply@ticketdesk.app>',
          to: email.trim(),
          subject: `Ticket Confirmed: ${event.name}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.1); border: 1px solid #eaeaea;">
              <div style="background: #0070f3; padding: 30px 20px; text-align: center; color: white;">
                <h1 style="margin: 0; font-size: 24px;">Booking Confirmed! 🎉</h1>
                <p style="margin: 10px 0 0; opacity: 0.9;">Your e-ticket is ready</p>
              </div>
              <div style="padding: 20px;">
                <p>Hi <strong>${name.trim()}</strong>,</p>
                <p>You're all set! Here is your ticket for <strong>${event.name}</strong>.</p>
                
                <div style="background: #f9f9f9; border: 1px dashed #ccc; border-radius: 8px; padding: 15px; text-align: center; margin: 20px 0;">
                  <span style="font-size: 12px; color: #666; text-transform: uppercase; letter-spacing: 1px;">Booking Reference</span><br/>
                  <strong style="font-size: 24px; color: #0070f3; font-family: monospace; letter-spacing: 2px;">${ref}</strong>
                </div>

                <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;">Date</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">${new Date(event.date_time).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;">Venue</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">${event.venue}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;">Tickets</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">${tickets} (${ticketType})</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #666;">Amount Paid</td>
                    <td style="padding: 10px 0; text-align: right; font-weight: bold; color: #10b981;">₹${total} (${paymentMethod})</td>
                  </tr>
                </table>
              </div>
              <div style="background: #f1f5f9; padding: 15px; text-align: center; font-size: 12px; color: #666;">
                Please present this email at the venue. Thank you for using TicketDesk!
              </div>
            </div>
          `
        });
        if (!process.env.EMAIL_USER) {
          emailPreviewUrl = nodemailer.getTestMessageUrl(info);
          console.log(`✉️ Email sent! Preview URL: ${emailPreviewUrl}`);
        } else {
          console.log(`✉️ Email sent successfully to ${email.trim()}`);
        }
      } catch (err) {
        console.error('Email send failed:', err.message);
      }
    }

    res.json({
      success: true,
      emailPreviewUrl,
      booking: {
        bookingRef: ref,
        userName: name.trim(),
        email: email.trim(),
        department: department.trim(),
        numTickets: tickets,
        totalAmount: total,
        eventName: event.name,
        remainingTickets: available - tickets,
        paymentMethod,
        ticketType
      }
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: 'Booking failed: ' + err.message });
  } finally {
    conn.release();
  }
});

// GET /api/book/all  (admin)
router.get('/all', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.*, e.name AS event_name, e.department AS event_dept
      FROM bookings b JOIN events e ON b.event_id = e.id
      ORDER BY b.booked_at DESC
    `);
    res.json({ success: true, bookings: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/book/stats  (admin dashboard stats)
router.get('/stats', async (req, res) => {
  try {
    const [[totals]] = await db.query(`
      SELECT
        COUNT(*)                                   AS total_bookings,
        COALESCE(SUM(total_amount),0)              AS total_revenue,
        COALESCE(SUM(num_tickets),0)               AS total_tickets_sold
      FROM bookings WHERE status='confirmed'
    `);
    const [[evStats]] = await db.query(`
      SELECT COUNT(*) AS total_events,
        SUM(status='active') AS active_events
      FROM events
    `);
    const [topEvents] = await db.query(`
      SELECT e.name, COUNT(b.id) AS bookings, SUM(b.num_tickets) AS tickets
      FROM events e LEFT JOIN bookings b ON e.id=b.event_id AND b.status='confirmed'
      GROUP BY e.id ORDER BY tickets DESC LIMIT 5
    `);
    res.json({ success: true, stats: { ...totals, ...evStats }, topEvents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/book/ref/:bookingRef  (public — QR code scan lookup)
router.get('/ref/:bookingRef', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        b.booking_ref,
        b.user_name,
        b.user_email,
        b.department,
        b.num_tickets,
        b.total_amount,
        b.payment_method,
        b.ticket_type,
        b.status,
        b.booked_at,
        e.name        AS event_name,
        e.venue,
        e.description AS event_description,
        DATE_FORMAT(e.date_time, '%W, %d %b %Y') AS event_date,
        TIME_FORMAT(e.date_time, '%h:%i %p')      AS event_time,
        e.department  AS event_department,
        e.price,
        e.image_url
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.booking_ref = ?
    `, [req.params.bookingRef]);

    if (!rows.length)
      return res.status(404).json({ error: 'Booking not found' });

    res.json({ success: true, booking: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/book/:id
router.delete('/:id', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT event_id, num_tickets FROM bookings WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Booking not found' });
    }
    const booking = rows[0];
    await conn.query('UPDATE events SET booked_tickets = GREATEST(0, booked_tickets - ?) WHERE id = ?', [booking.num_tickets, booking.event_id]);
    await conn.query('DELETE FROM bookings WHERE id = ?', [req.params.id]);
    await conn.commit();
    res.json({ success: true });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
