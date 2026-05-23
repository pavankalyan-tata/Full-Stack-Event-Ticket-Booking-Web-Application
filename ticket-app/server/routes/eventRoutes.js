// routes/eventRoutes.js — Full CRUD for events + Gemini AI image generation
const express      = require('express');
const router       = express.Router();
const db           = require('../db');
const { generateAndSaveImage } = require('../services/imageService');

// ── GET /api/events  (public: list active events) ──────────────────────────
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        id, name, department, description,
        DATE_FORMAT(date_time, '%W, %M %d %Y') AS date,
        TIME_FORMAT(date_time, '%h:%i %p')      AS time,
        date_time,
        venue, price,
        (total_tickets - booked_tickets)        AS available_tickets,
        total_tickets, booked_tickets,
        map_lat, map_lng, status, image_url
      FROM events
      WHERE status = 'active'
      ORDER BY date_time ASC
    `);
    res.json({ success: true, events: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/events/all  (admin: all events any status) ────────────────────
router.get('/all', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        e.*,
        DATE_FORMAT(e.date_time, '%d %b %Y %h:%i %p') AS formatted_date,
        (e.total_tickets - e.booked_tickets)           AS available_tickets,
        a.name AS created_by_name
      FROM events e
      LEFT JOIN admin_users a ON e.created_by = a.id
      ORDER BY e.created_at DESC
    `);
    res.json({ success: true, events: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/events/:id  (single event) ────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *,
        DATE_FORMAT(date_time, '%W, %M %d %Y') AS date,
        TIME_FORMAT(date_time, '%h:%i %p')      AS time,
        (total_tickets - booked_tickets)        AS available_tickets
      FROM events WHERE id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Event not found' });
    res.json({ success: true, event: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/events  (admin: create event) ────────────────────────────────
router.post('/', async (req, res) => {
  const { name, department, description, date_time, venue, price, total_tickets, map_lat, map_lng, created_by } = req.body;

  if (!name || !department || !date_time || !venue || !price || !total_tickets)
    return res.status(400).json({ error: 'Required fields: name, department, date_time, venue, price, total_tickets' });

  try {
    const [result] = await db.query(
      `INSERT INTO events (name, department, description, date_time, venue, price, total_tickets, map_lat, map_lng, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, department, description || '', date_time, venue,
       parseFloat(price), parseInt(total_tickets), map_lat || 9.9252, map_lng || 78.1198, created_by || null]
    );
    const eventId = result.insertId;
    const [newEvent] = await db.query('SELECT * FROM events WHERE id = ?', [eventId]);

    // Respond immediately, then generate image async
    res.status(201).json({ success: true, event: newEvent[0], message: 'Event created! Generating banner image...' });

    // Fire-and-forget image generation
    generateAndSaveImage(eventId, name, department, description).catch(() => {});

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PUT /api/events/:id  (admin: update event) ─────────────────────────────
router.put('/:id', async (req, res) => {
  const { name, department, description, date_time, venue, price, total_tickets, map_lat, map_lng, status } = req.body;
  const eventId = req.params.id;
  try {
    await db.query(
      `UPDATE events SET
         name=?, department=?, description=?, date_time=?, venue=?,
         price=?, total_tickets=?, map_lat=?, map_lng=?, status=?
       WHERE id=?`,
      [name, department, description || '', date_time, venue,
       parseFloat(price), parseInt(total_tickets),
       map_lat || 9.9252, map_lng || 78.1198, status || 'active',
       eventId]
    );
    res.json({ success: true, message: 'Event updated! Regenerating banner image...' });

    // Regenerate image with new event details (async)
    generateAndSaveImage(eventId, name, department, description).catch(() => {});

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/events/:id/generate-image  (admin: regenerate single image) ──
router.post('/:id/generate-image', async (req, res) => {
  const eventId = req.params.id;
  try {
    const [rows] = await db.query('SELECT name, department, description FROM events WHERE id = ?', [eventId]);
    if (!rows.length) return res.status(404).json({ error: 'Event not found' });

    res.json({ success: true, message: 'Image generation started...' });

    const { name, department, description } = rows[0];
    const imageUrl = await generateAndSaveImage(eventId, name, department, description);
    if (imageUrl) await db.query('UPDATE events SET image_url = ? WHERE id = ?', [imageUrl, eventId]);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/events/generate-all-images  (admin: batch generate for all events without images) ──
router.post('/generate-all-images', async (req, res) => {
  try {
    const [events] = await db.query(
      'SELECT id, name, department, description FROM events WHERE image_url IS NULL OR image_url = ""'
    );
    res.json({ success: true, message: `Generating images for ${events.length} event(s) in background...`, count: events.length });

    // Fire-and-forget: process one at a time with longer delay to avoid rate limits
    (async () => {
      for (const ev of events) {
        const imageUrl = await generateAndSaveImage(ev.id, ev.name, ev.department, ev.description);
        if (imageUrl) await db.query('UPDATE events SET image_url = ? WHERE id = ?', [imageUrl, ev.id]);
        await new Promise(r => setTimeout(r, 20000)); // 20s gap between requests
      }
      console.log('✅ Batch image generation complete');
    })().catch(console.error);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /api/events/:id  (admin: delete event) ──────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const [bookings] = await db.query(
      "SELECT COUNT(*) AS cnt FROM bookings WHERE event_id = ? AND status = 'confirmed'",
      [req.params.id]
    );
    if (bookings[0].cnt > 0)
      return res.status(400).json({
        error: `Cannot delete: ${bookings[0].cnt} confirmed booking(s) exist. Cancel the event instead.`
      });

    // Delete image file if exists
    const [ev] = await db.query('SELECT image_url FROM events WHERE id = ?', [req.params.id]);
    if (ev[0]?.image_url) {
      const fs   = require('fs');
      const path = require('path');
      const filePath = path.join(__dirname, '..', 'public', 'images', `event-${req.params.id}.png`);
      try { fs.unlinkSync(filePath); } catch (_) {}
    }

    await db.query('DELETE FROM events WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
