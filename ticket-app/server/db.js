const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 3306,
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || 'vtu@24943',
  database: process.env.DB_NAME     || 'ticket_booking_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

pool.getConnection()
  .then(async conn => { 
    console.log('✅ MySQL connected'); 
    try {
      await conn.query("ALTER TABLE bookings ADD COLUMN payment_method VARCHAR(50) DEFAULT 'Card'");
      console.log('Added payment_method column.');
    } catch(e) {}
    try {
      await conn.query("ALTER TABLE bookings ADD COLUMN ticket_type VARCHAR(50) DEFAULT 'Regular'");
      console.log('Added ticket_type column.');
    } catch(e) {}
    try {
      await conn.query('ALTER TABLE events ADD COLUMN image_url TEXT');
      console.log('Added image_url column to events.');
    } catch(e) {}
    conn.release(); 
  })
  .catch(err  => console.error('❌ MySQL error:', err.message));

module.exports = pool;
