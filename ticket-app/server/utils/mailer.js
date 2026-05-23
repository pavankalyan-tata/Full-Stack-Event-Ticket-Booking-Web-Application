// utils/mailer.js — Shared nodemailer transporter
const nodemailer = require('nodemailer');

let transporter = null;

if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: { rejectUnauthorized: false },
  });
}

async function sendMail(options) {
  if (!transporter) throw new Error('Email transporter not configured');
  return transporter.sendMail(options);
}

module.exports = { transporter, sendMail };
