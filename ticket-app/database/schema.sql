-- ================================================================
--  Ticket Booking App - Full MySQL Schema
--  Run this entire file in MySQL Workbench before starting server
-- ================================================================

CREATE DATABASE IF NOT EXISTS ticket_booking_db;
USE ticket_booking_db;

-- -----------------------------------------------
-- Table: admin_users  (login system)
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100)  NOT NULL,
  email        VARCHAR(255)  NOT NULL UNIQUE,
  password     VARCHAR(255)  NOT NULL,  -- plain text for academic demo
  role         ENUM('superadmin','admin') DEFAULT 'admin',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- Table: events
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS events (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(255)   NOT NULL,
  department      VARCHAR(255)   NOT NULL,
  description     TEXT,
  date_time       DATETIME       NOT NULL,
  venue           VARCHAR(255)   NOT NULL,
  price           DECIMAL(10,2)  NOT NULL DEFAULT 0,
  total_tickets   INT            NOT NULL DEFAULT 100,
  booked_tickets  INT            DEFAULT 0,
  map_lat         DECIMAL(10,7)  DEFAULT 9.9252,
  map_lng         DECIMAL(10,7)  DEFAULT 78.1198,
  status          ENUM('active','cancelled','completed') DEFAULT 'active',
  created_by      INT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES admin_users(id) ON DELETE SET NULL
);

-- -----------------------------------------------
-- Table: bookings
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  event_id      INT            NOT NULL,
  user_name     VARCHAR(255)   NOT NULL,
  user_email    VARCHAR(255)   NOT NULL,
  department    VARCHAR(255)   NOT NULL,
  num_tickets   INT            NOT NULL,
  total_amount  DECIMAL(10,2)  NOT NULL,
  booking_ref   VARCHAR(20)    NOT NULL UNIQUE,
  status        ENUM('confirmed','cancelled') DEFAULT 'confirmed',
  booked_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- -----------------------------------------------
-- Table: otp_verifications
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS otp_verifications (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  email       VARCHAR(255) NOT NULL,
  otp_code    VARCHAR(6)   NOT NULL,
  is_used     TINYINT(1)   DEFAULT 0,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  expires_at  TIMESTAMP    DEFAULT (CURRENT_TIMESTAMP + INTERVAL 10 MINUTE)
);

-- -----------------------------------------------
-- Seed: Default admin accounts
-- -----------------------------------------------
INSERT INTO admin_users (name, email, password, role) VALUES
  ('Super Admin', 'admin@techfest.com',  'admin123',   'superadmin'),
  ('Event Manager','manager@techfest.com','manager123', 'admin');

-- -----------------------------------------------
-- Seed: Sample events
-- -----------------------------------------------
INSERT INTO events (name, department, description, date_time, venue, price, total_tickets, map_lat, map_lng, created_by) VALUES
(
  'Tech Fest 2025',
  'Computer Science & Engineering',
  'Annual technical festival featuring hackathons, paper presentations, coding contests and tech talks by industry experts.',
  '2025-07-15 10:00:00',
  'Main Auditorium, Anna University Regional Campus, Madurai',
  250.00, 100, 9.9252, 78.1198, 1
),
(
  'AI & ML Symposium',
  'Information Technology',
  'A full-day symposium on Artificial Intelligence and Machine Learning trends, with hands-on workshops.',
  '2025-08-10 09:00:00',
  'Seminar Hall B, Block 3',
  150.00, 60, 9.9310, 78.1220, 1
),
(
  'Cultural Night 2025',
  'All Departments',
  'Annual cultural extravaganza with music, dance, drama and fine arts competition open to all students.',
  '2025-09-05 17:00:00',
  'Open Air Theatre, Main Campus',
  100.00, 200, 9.9252, 78.1198, 2
);

-- -----------------------------------------------
-- Verify setup
-- -----------------------------------------------
SELECT 'admin_users' AS tbl, COUNT(*) AS rows FROM admin_users
UNION SELECT 'events', COUNT(*) FROM events
UNION SELECT 'bookings', COUNT(*) FROM bookings;
