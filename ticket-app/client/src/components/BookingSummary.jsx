// components/BookingSummary.js — Ticket with QR code using LAN IP for mobile scan
import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import './BookingSummary.css';

export default function BookingSummary({ booking, onBookAnother }) {
  const [qrHovered,  setQrHovered]  = useState(false);
  const [networkUrl, setNetworkUrl] = useState(null);

  // Fetch the machine's LAN IP so mobile devices can reach the ticket page
  useEffect(() => {
    fetch('/api/network-url')
      .then(r => r.json())
      .then(d => setNetworkUrl(d.clientUrl))
      .catch(() => setNetworkUrl(window.location.origin)); // fallback
  }, []);

  // Use LAN IP URL (works on mobile), fallback to origin while loading
  const baseUrl    = networkUrl || window.location.origin;
  const ticketUrl  = `${baseUrl}/ticket/${booking.bookingRef}`;

  return (
    <div className="bs-wrapper">
      <div className="bs-card ticket-card">

        {/* ── TOP: Success ── */}
        <div className="ticket-top">
          <div className="bs-check">✓</div>
          <h2>Booking Confirmed!</h2>
          <p>Your e-ticket has been sent to {booking.email}</p>
        </div>

        <div className="ticket-divider" />

        {/* ── BOTTOM: Details ── */}
        <div className="ticket-bottom">
          {/* Booking Reference */}
          <div className="bs-ref">
            <span className="ref-lbl">Booking Reference</span>
            <span className="ref-val">{booking.bookingRef}</span>
          </div>

          {/* Details rows */}
          <div className="bs-rows">
            {[
              ['👤 Name',       booking.userName],
              ['🏫 Department', booking.department],
              ['🎉 Event',      booking.eventName],
              ['🎟️ Type',       booking.ticketType || 'Regular'],
              ['🎫 Tickets',    booking.numTickets],
              ['💳 Method',     booking.paymentMethod || 'Credit Card'],
            ].map(([l, v]) => (
              <div className="bs-row" key={l}>
                <span className="bs-lbl">{l}</span>
                <span className="bs-val">{v}</span>
              </div>
            ))}
            <div className="bs-row total-row">
              <span className="bs-lbl">💰 Total Paid</span>
              <span className="bs-amount">₹{parseFloat(booking.totalAmount).toFixed(2)}</span>
            </div>
          </div>

          {/* ── QR Code ── */}
          <div
            className={`qr-section ${qrHovered ? 'qr-hovered' : ''}`}
            onMouseEnter={() => setQrHovered(true)}
            onMouseLeave={() => setQrHovered(false)}
          >
            <div className="qr-label">📱 Scan to view full ticket details</div>

            <div className="qr-frame">
              {networkUrl ? (
                <QRCodeSVG
                  value={ticketUrl}
                  size={168}
                  bgColor="transparent"
                  fgColor="#f8fafc"
                  level="H"
                  includeMargin={false}
                  imageSettings={{
                    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ctext y='20' font-size='20'%3E%F0%9F%8E%9F%EF%B8%8F%3C/text%3E%3C/svg%3E",
                    height: 30,
                    width: 30,
                    excavate: true,
                  }}
                />
              ) : (
                <div className="qr-loading">
                  <div className="qr-spinner" />
                </div>
              )}
            </div>

            <div className="qr-ref">{booking.bookingRef}</div>
            {networkUrl && (
              <div className="qr-network-url">{networkUrl}/ticket/…</div>
            )}
            <div className="qr-hint">
              Scan with your phone camera · Works on same Wi-Fi network
            </div>
          </div>
        </div>
      </div>

      {/* Email preview link */}
      {booking.emailPreviewUrl && (
        <div style={{ textAlign: 'center', marginBottom: '15px' }} className="no-print">
          <a href={booking.emailPreviewUrl} target="_blank" rel="noopener noreferrer"
            style={{ color: '#0070f3', textDecoration: 'underline', fontSize: '13px' }}>
            📧 View Email Confirmation
          </a>
        </div>
      )}

      {/* Actions */}
      <div className="bs-actions no-print">
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={onBookAnother}>
          Book Another
        </button>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => window.print()}>
          🖨️ Print Ticket
        </button>
      </div>
    </div>
  );
}
