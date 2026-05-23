// pages/TicketPage.js — Public ticket detail page loaded when QR code is scanned
import React, { useEffect, useState } from 'react';
import './TicketPage.css';

export default function TicketPage({ bookingRef }) {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (!bookingRef) { setError('No booking reference provided'); setLoading(false); return; }

    // When accessed from a mobile phone (non-localhost), we need to reach
    // the backend directly using its LAN IP (port 5000), not through CRA proxy.
    const isLocalhost = window.location.hostname === 'localhost' ||
                        window.location.hostname === '127.0.0.1';
    const apiBase = isLocalhost
      ? ''                                              // CRA proxy handles it
      : `http://${window.location.hostname}:5000`;     // direct to backend on LAN

    fetch(`${apiBase}/api/book/ref/${bookingRef}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) setBooking(d.booking);
        else setError(d.error || 'Booking not found');
      })
      .catch(() => setError('Failed to load ticket details. Make sure you are on the same Wi-Fi as the host.'))
      .finally(() => setLoading(false));
  }, [bookingRef]);

  if (loading) return (
    <div className="tp-page">
      <div className="tp-card">
        <div className="tp-loading">
          <div className="tp-spinner" />
          <span>Loading ticket details...</span>
        </div>
      </div>
    </div>
  );

  if (error || !booking) return (
    <div className="tp-page">
      <div className="tp-card">
        <div className="tp-error">
          <div className="tp-error-icon">🚫</div>
          <h2>Ticket Not Found</h2>
          <p>{error || 'This booking reference is invalid or does not exist.'}</p>
        </div>
      </div>
    </div>
  );

  const isConfirmed = booking.status === 'confirmed';
  // On mobile, images must reference the backend's LAN IP directly
  const isLocalhost = window.location.hostname === 'localhost';
  const imgBase     = isLocalhost ? '' : `http://${window.location.hostname}:5000`;
  const imgSrc      = booking.image_url ? `${imgBase}${booking.image_url}` : null;

  return (
    <div className="tp-page">
      <div className="tp-card">

        {/* ── Banner Image ── */}
        {imgSrc
          ? <img src={imgSrc} alt={booking.event_name} className="tp-banner" />
          : <div className="tp-banner-fallback">{getDeptIcon(booking.event_department)}</div>
        }

        {/* ── Status header ── */}
        <div className="tp-header">
          <div className={`tp-badge ${isConfirmed ? '' : 'invalid'}`}>
            {isConfirmed ? '✅' : '❌'}
          </div>
          <div className="tp-header-text">
            <h2>{isConfirmed ? 'Valid Ticket' : 'Invalid / Cancelled'}</h2>
            <p>Scanned on {new Date().toLocaleString('en-IN')}</p>
          </div>
          <span className={`tp-status ${booking.status}`}>{booking.status}</span>
        </div>

        {/* ── Event Details ── */}
        <div className="tp-event">
          <h3 className="tp-event-name">{booking.event_name}</h3>
          <div className="tp-dept-tag">✦ {booking.event_department}</div>
          <div className="tp-event-meta">
            <div className="tp-meta-item">📅 <strong>{booking.event_date}</strong></div>
            <div className="tp-meta-item">⏰ <strong>{booking.event_time}</strong></div>
            <div className="tp-meta-item">📍 <strong>{booking.venue}</strong></div>
          </div>
        </div>

        {/* ── Payment & Booking Details ── */}
        <div className="tp-details">
          <div className="tp-detail-item">
            <div className="tp-detail-label">👤 Name</div>
            <div className="tp-detail-value">{booking.user_name}</div>
          </div>
          <div className="tp-detail-item">
            <div className="tp-detail-label">🏫 Department</div>
            <div className="tp-detail-value">{booking.department}</div>
          </div>
          <div className="tp-detail-item">
            <div className="tp-detail-label">🎟️ Ticket Type</div>
            <div className="tp-detail-value">{booking.ticket_type || 'Regular'}</div>
          </div>
          <div className="tp-detail-item">
            <div className="tp-detail-label">🎫 Qty</div>
            <div className="tp-detail-value">{booking.num_tickets} ticket{booking.num_tickets > 1 ? 's' : ''}</div>
          </div>
          <div className="tp-detail-item">
            <div className="tp-detail-label">💳 Payment</div>
            <div className="tp-detail-value">{booking.payment_method || 'Card'}</div>
          </div>
          <div className="tp-detail-item">
            <div className="tp-detail-label">📧 Email</div>
            <div className="tp-detail-value" style={{ fontSize: '12px', wordBreak: 'break-all' }}>{booking.user_email}</div>
          </div>
          <div className="tp-detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="tp-detail-label">💰 Total Amount Paid</div>
            <div className="tp-detail-value accent">₹{parseFloat(booking.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
          </div>
          <div className="tp-detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="tp-detail-label">📅 Booked On</div>
            <div className="tp-detail-value green">
              {new Date(booking.booked_at).toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* ── Booking Reference ── */}
        <div className="tp-ref">
          <div className="tp-ref-label">Booking Reference</div>
          <div className="tp-ref-value">{booking.booking_ref}</div>
        </div>

        {/* ── Footer ── */}
        <div className="tp-footer">
          <p>🎟️ TicketDesk · Please present this at the venue entrance · Valid ID required</p>
        </div>
      </div>
    </div>
  );
}

function getDeptIcon(dept) {
  const map = {
    'Computer Science & Engineering': '💻',
    'Information Technology':         '🌐',
    'Electronics & Communication':    '📡',
    'Mechanical Engineering':         '⚙️',
    'Civil Engineering':              '🏗️',
    'Electrical Engineering':         '⚡',
    'MBA / Management':               '📊',
    'All Departments':                '🎓',
  };
  return map[dept] || '🎉';
}
