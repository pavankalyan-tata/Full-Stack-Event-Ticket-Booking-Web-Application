// pages/Dashboard.js — Admin dashboard: stats + event management + bookings
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import EventModal   from '../components/EventModal';
import './Dashboard.css';

const TABS = ['Overview', 'Events', 'Bookings'];

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [tab,          setTab]          = useState('Overview');
  const [events,       setEvents]       = useState([]);
  const [bookings,     setBookings]     = useState([]);
  const [stats,        setStats]        = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [modal,        setModal]        = useState(null);   // null | 'add' | eventObj
  const [deleting,     setDeleting]     = useState(null);
  const [toast,        setToast]        = useState('');
  const [genImgId,     setGenImgId]     = useState(null);  // event id being regenerated
  const [genAllBusy,   setGenAllBusy]   = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, bkRes, stRes] = await Promise.all([
        fetch('/api/events/all'),
        fetch('/api/book/all'),
        fetch('/api/book/stats'),
      ]);
      const [evData, bkData, stData] = await Promise.all([
        evRes.json(), bkRes.json(), stRes.json()
      ]);
      if (evData.success) setEvents(evData.events);
      if (bkData.success) setBookings(bkData.bookings);
      if (stData.success) setStats(stData);
    } catch (err) {
      showToast('❌ Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Event save (add or edit) ──────────────────
  const handleSaveEvent = async (formData, editingId) => {
    const url    = editingId ? `/api/events/${editingId}` : '/api/events';
    const method = editingId ? 'PUT' : 'POST';

    const res  = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, created_by: user.id })
    });
    const data = await res.json();
    if (data.success) {
      showToast(editingId ? '✅ Event updated!' : '✅ Event created!');
      setModal(null);
      fetchAll();
    } else {
      throw new Error(data.error || 'Save failed');
    }
  };

  // ── Generate image for one event ─────────────────
  const handleGenImage = async (ev) => {
    setGenImgId(ev.id);
    try {
      const res  = await fetch(`/api/events/${ev.id}/generate-image`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast('🎨 Image generation started — refresh in ~15s');
      } else {
        showToast('❌ ' + (data.error || 'Failed'));
      }
    } finally {
      setGenImgId(null);
    }
  };

  // ── Generate images for ALL events without images ─
  const handleGenAllImages = async () => {
    setGenAllBusy(true);
    try {
      const res  = await fetch('/api/events/generate-all-images', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(`🎨 Generating images for ${data.count} event(s) — refresh in ~30s`);
      } else {
        showToast('❌ ' + (data.error || 'Failed'));
      }
    } finally {
      setGenAllBusy(false);
    }
  };

  // ── Delete event ──────────────────────────────
  const handleDelete = async (event) => {
    if (!window.confirm(`Delete "${event.name}"?\nThis cannot be undone.`)) return;
    setDeleting(event.id);
    try {
      const res  = await fetch(`/api/events/${event.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('🗑️ Event deleted');
        fetchAll();
      } else {
        showToast('❌ ' + data.error);
      }
    } finally {
      setDeleting(null);
    }
  };

  // ── Delete booking ──────────────────────────────
  const handleDeleteBooking = async (booking) => {
    if (!window.confirm(`Delete booking for "${booking.user_name}"?\nThis cannot be undone.`)) return;
    setDeleting(booking.id);
    try {
      const res  = await fetch(`/api/book/${booking.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('🗑️ Booking deleted');
        fetchAll();
      } else {
        showToast('❌ ' + data.error);
      }
    } finally {
      setDeleting(null);
    }
  };

  // ── Status badge ──────────────────────────────
  const StatusBadge = ({ s }) => {
    const map = { active: 'tag-green', cancelled: 'tag-red', completed: 'tag-gray' };
    return <span className={`tag ${map[s] || 'tag-gray'}`}>{s}</span>;
  };

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-tick">🎟️</span>
          <span>TicketDesk</span>
        </div>
        <nav className="sidebar-nav">
          {TABS.map(t => (
            <button
              key={t}
              className={`nav-item ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}
            >
              <span className="nav-icon">
                {t === 'Overview' ? '📊' : t === 'Events' ? '🗓️' : '🎫'}
              </span>
              {t}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm btn-full" onClick={logout}
            style={{ marginTop: '10px' }}>
            Sign Out
          </button>
          <a href="/" className="back-link">← Public Booking Page</a>
        </div>
      </aside>

      {/* Main content */}
      <main className="dash-main">
        {/* Top bar */}
        <div className="dash-topbar">
          <h1 className="dash-title">{tab}</h1>
          {tab === 'Events' && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="btn btn-ghost"
                onClick={handleGenAllImages}
                disabled={genAllBusy}
                title="Generate AI banner images for all events that don't have one yet"
              >
                {genAllBusy ? <><span className="spinner" /> Generating...</> : '🎨 Generate All Images'}
              </button>
              <button className="btn btn-primary" onClick={() => setModal('add')}>
                + Add New Event
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="dash-loading"><div className="spinner spinner-lg" /></div>
        ) : (
          <>
            {/* ── OVERVIEW TAB ── */}
            {tab === 'Overview' && (
              <div className="fade-up">
                {/* Stat cards */}
                <div className="stats-grid">
                  <StatCard icon="🎟️" label="Total Bookings"    value={stats?.stats?.total_bookings || 0} color="blue" />
                  <StatCard icon="💰" label="Total Revenue"     value={`₹${parseFloat(stats?.stats?.total_revenue || 0).toLocaleString('en-IN')}`} color="yellow" />
                  <StatCard icon="🎫" label="Tickets Sold"      value={stats?.stats?.total_tickets_sold || 0} color="green" />
                  <StatCard icon="🗓️" label="Active Events"     value={stats?.stats?.active_events || 0} color="orange" />
                </div>

                {/* Top events table */}
                <div className="card" style={{ marginTop: '24px' }}>
                  <h2 className="section-title">Top Events by Tickets Sold</h2>
                  <div className="table-wrap" style={{ marginTop: '16px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Event Name</th>
                          <th>Total Bookings</th>
                          <th>Tickets Sold</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(stats?.topEvents || []).map((e, i) => (
                          <tr key={i}>
                            <td><span className="rank">#{i + 1}</span></td>
                            <td><strong>{e.name}</strong></td>
                            <td>{e.bookings}</td>
                            <td><span className="tag tag-green">{e.tickets}</span></td>
                          </tr>
                        ))}
                        {!stats?.topEvents?.length && (
                          <tr><td colSpan={4} className="empty-cell">No bookings yet</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recent bookings */}
                <div className="card" style={{ marginTop: '20px' }}>
                  <h2 className="section-title">Recent Bookings</h2>
                  <div className="table-wrap" style={{ marginTop: '16px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Ref</th><th>Name</th><th>Event</th><th>Type</th><th>Tickets</th><th>Amount</th><th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.slice(0, 8).map(b => (
                          <tr key={b.id}>
                            <td><code className="ref">{b.booking_ref}</code></td>
                            <td>{b.user_name}</td>
                            <td className="text-muted">{b.event_name}</td>
                            <td><span className="tag">{b.ticket_type || 'Regular'}</span></td>
                            <td>{b.num_tickets}</td>
                            <td className="amount">₹{parseFloat(b.total_amount).toLocaleString()}</td>
                            <td className="text-muted">{new Date(b.booked_at).toLocaleDateString('en-IN')}</td>
                          </tr>
                        ))}
                        {!bookings.length && (
                          <tr><td colSpan={6} className="empty-cell">No bookings yet</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ── EVENTS TAB ── */}
            {tab === 'Events' && (
              <div className="fade-up">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Event Name</th>
                        <th>Department</th>
                        <th>Date</th>
                        <th>Price</th>
                        <th>Tickets</th>
                        <th>Image</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {events.map(ev => (
                        <tr key={ev.id}>
                          <td>
                            <div><strong>{ev.name}</strong></div>
                            <div className="text-muted" style={{ fontSize: '12px' }}>{ev.venue?.substring(0, 40)}...</div>
                          </td>
                          <td className="text-muted">{ev.department}</td>
                          <td className="text-muted">{ev.formatted_date}</td>
                          <td className="amount">₹{parseFloat(ev.price).toLocaleString()}</td>
                          <td>
                            <div style={{ fontSize: '13px' }}>
                              <span className="tag tag-green">{ev.available_tickets} left</span>
                            </div>
                            <div className="text-muted" style={{ fontSize: '11px', marginTop: '2px' }}>
                              {ev.booked_tickets}/{ev.total_tickets} sold
                            </div>
                          </td>
                          <td>
                            {ev.image_url
                              ? <span className="tag tag-green" title={ev.image_url}>✅ AI</span>
                              : <span className="tag" style={{ opacity: 0.5 }}>—</span>}
                          </td>
                          <td><StatusBadge s={ev.status} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => setModal(ev)}
                              >✏️ Edit</button>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleGenImage(ev)}
                                disabled={genImgId === ev.id}
                                title="Regenerate AI banner image for this event"
                                style={{ color: '#ffd700', borderColor: 'rgba(255,215,0,0.3)' }}
                              >
                                {genImgId === ev.id ? <span className="spinner" /> : '🎨'}
                              </button>
                              <button
                                className="btn btn-red btn-sm"
                                onClick={() => handleDelete(ev)}
                                disabled={deleting === ev.id}
                              >
                                {deleting === ev.id ? <span className="spinner" /> : '🗑️'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {!events.length && (
                        <tr><td colSpan={7} className="empty-cell">
                          No events found.
                          <button className="btn btn-primary btn-sm" style={{ marginLeft: '12px' }}
                            onClick={() => setModal('add')}>
                            + Add First Event
                          </button>
                        </td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── BOOKINGS TAB ── */}
            {tab === 'Bookings' && (
              <div className="fade-up">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Booking Ref</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Event</th>
                        <th>Type</th>
                        <th>Dept</th>
                        <th>Tickets</th>
                        <th>Amount</th>
                        <th>Method</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map(b => (
                        <tr key={b.id}>
                          <td><code className="ref">{b.booking_ref}</code></td>
                          <td><strong>{b.user_name}</strong></td>
                          <td className="text-muted">{b.user_email}</td>
                          <td>{b.event_name}</td>
                          <td><span className="tag">{b.ticket_type || 'Regular'}</span></td>
                          <td className="text-muted">{b.department}</td>
                          <td style={{ textAlign: 'center' }}>{b.num_tickets}</td>
                          <td className="amount">₹{parseFloat(b.total_amount).toLocaleString()}</td>
                          <td className="text-muted">{b.payment_method || 'Card'}</td>
                          <td className="text-muted">{new Date(b.booked_at).toLocaleDateString('en-IN')}</td>
                          <td><span className={`tag ${b.status==='confirmed' ? 'tag-green' : 'tag-red'}`}>{b.status}</span></td>
                          <td>
                            <button
                              className="btn btn-red btn-sm"
                              onClick={() => handleDeleteBooking(b)}
                              disabled={deleting === b.id}
                            >
                              {deleting === b.id ? <span className="spinner" /> : '🗑️'}
                            </button>
                          </td>
                        </tr>
                      ))}
                      {!bookings.length && (
                        <tr><td colSpan={12} className="empty-cell">No bookings yet</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Toast notification */}
      {toast && <div className="toast fade-in">{toast}</div>}

      {/* Event modal */}
      {modal && (
        <EventModal
          event={modal === 'add' ? null : modal}
          onSave={handleSaveEvent}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

// ── Stat card component ─────────────────────────
function StatCard({ icon, label, value, color }) {
  return (
    <div className={`stat-card stat-card-${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
