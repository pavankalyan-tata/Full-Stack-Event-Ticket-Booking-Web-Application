// components/EventCard.js — Displays one event with AI-generated banner image
import React, { useState } from 'react';
import './EventCard.css';

// Fallback gradient banners per department (shown while AI image loads / if none)
const DEPT_GRADIENTS = {
  'Computer Science & Engineering': 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
  'Information Technology':         'linear-gradient(135deg, #0f2027, #203a43, #2c5364)',
  'Electronics & Communication':    'linear-gradient(135deg, #16213e, #0f3460, #533483)',
  'Mechanical Engineering':         'linear-gradient(135deg, #1a1a2e, #16213e, #0f3460)',
  'Civil Engineering':              'linear-gradient(135deg, #0d0d0d, #1a1a2e, #2d2d44)',
  'Electrical Engineering':         'linear-gradient(135deg, #1c1c2e, #2d1b69, #11023e)',
  'MBA / Management':               'linear-gradient(135deg, #0f0c29, #1a0533, #2d1b69)',
  'All Departments':                'linear-gradient(135deg, #12002e, #1f0044, #2a0062)',
};
const DEFAULT_GRADIENT = 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)';

export default function EventCard({ event, onSelect, compact }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError]   = useState(false);

  const avail   = event.available_tickets;
  const pct     = Math.round((avail / event.total_tickets) * 100);
  const urgency = pct < 20 ? 'low' : pct < 50 ? 'med' : 'hi';

  // AI-generated image URL (served from backend) or fallback gradient
  const hasImage  = event.image_url && !imgError;
  const imgSrc    = event.image_url || null;   // CRA proxy → localhost:5000
  const bgStyle   = DEPT_GRADIENTS[event.department] || DEFAULT_GRADIENT;

  return (
    <div className={`event-card ${compact ? 'compact' : ''}`}>

      {/* ── Banner Image ── */}
      {!compact && (
        <div className="ec-img-wrap" style={!hasImage || !imgLoaded ? { background: bgStyle } : {}}>
          {/* Overlay shimmer while loading */}
          {imgSrc && !imgLoaded && !imgError && (
            <div className="ec-img-shimmer">
              <div className="ec-img-shimmer-bar" />
            </div>
          )}

          {/* AI Generated Image */}
          {imgSrc && (
            <img
              src={imgSrc}
              alt={event.name}
              className={imgLoaded ? 'loaded' : ''}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
            />
          )}

          {/* Gradient overlay on image for readability */}
          {hasImage && imgLoaded && <div className="ec-img-overlay" />}

          {/* Fallback: department icon when no image */}
          {(!imgSrc || imgError) && (
            <div className="ec-img-fallback">
              <div className="ec-dept-icon">
                {getDeptIcon(event.department)}
              </div>
            </div>
          )}

          {/* AI badge when image is generated */}
          {hasImage && imgLoaded && (
            <div className="ec-ai-badge">✨ AI</div>
          )}

          {/* Department tag */}
          <div className="ec-img-badge">
            <span className="tag tag-yellow">✦ {event.department}</span>
          </div>
        </div>
      )}

      <div className="ec-body">
        {compact && (
          <span className="tag tag-yellow" style={{ marginBottom: '10px', display: 'inline-flex' }}>
            {event.department}
          </span>
        )}
        <h2 className="ec-title">{event.name}</h2>
        {!compact && event.description && (
          <p className="ec-desc">{event.description}</p>
        )}

        <div className="ec-meta">
          <div className="ec-meta-item"><span>📅</span>{event.date}</div>
          <div className="ec-meta-item"><span>⏰</span>{event.time}</div>
          <div className="ec-meta-item ec-meta-venue"><span>📍</span>{event.venue}</div>
        </div>

        {/* Google Maps iframe (compact / detail view) */}
        {compact && (
          <div className="ec-map">
            <iframe
              title="map"
              src={`https://maps.google.com/maps?q=${event.map_lat},${event.map_lng}&z=15&output=embed`}
              allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}

        <div className="ec-footer">
          <div className="ec-price">₹{parseFloat(event.price).toFixed(0)}<span>/ticket</span></div>
          <div className="ec-avail">
            <div className="avail-bar">
              <div className={`avail-fill ${urgency}`} style={{ width: `${pct}%` }} />
            </div>
            <span className={`avail-txt ${urgency}`}>{avail} left</span>
          </div>
        </div>

        {avail === 0 ? (
          <button className="btn btn-ghost btn-full" disabled>Sold Out</button>
        ) : onSelect ? (
          <button className="btn btn-primary btn-full" onClick={() => onSelect(event)}>
            Book Tickets →
          </button>
        ) : null}
      </div>
    </div>
  );
}

// Department icon map for fallback banner
function getDeptIcon(dept) {
  const icons = {
    'Computer Science & Engineering': '💻',
    'Information Technology':         '🌐',
    'Electronics & Communication':    '📡',
    'Mechanical Engineering':         '⚙️',
    'Civil Engineering':              '🏗️',
    'Electrical Engineering':         '⚡',
    'MBA / Management':               '📊',
    'All Departments':                '🎓',
  };
  return icons[dept] || '🎉';
}
