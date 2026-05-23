// components/EventModal.js — Add / Edit event modal
import React, { useState, useEffect } from 'react';

const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'MBA / Management',
  'All Departments',
  'Other',
];

const EMPTY = {
  name: '', department: '', description: '',
  date_time: '', venue: '', price: '',
  total_tickets: '', map_lat: '9.9252', map_lng: '78.1198', status: 'active'
};

export default function EventModal({ event, onSave, onClose }) {
  const isEdit = !!event;
  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [saving,  setSaving]  = useState(false);
  const [apiErr,  setApiErr]  = useState('');

  // Pre-fill form if editing
  useEffect(() => {
    if (event) {
      // Format date_time for <input type="datetime-local">
      const dt = event.date_time
        ? new Date(event.date_time).toISOString().slice(0, 16)
        : '';
      setForm({
        name:         event.name         || '',
        department:   event.department   || '',
        description:  event.description  || '',
        date_time:    dt,
        venue:        event.venue        || '',
        price:        event.price        || '',
        total_tickets:event.total_tickets|| '',
        map_lat:      event.map_lat      || '9.9252',
        map_lng:      event.map_lng      || '78.1198',
        status:       event.status       || 'active',
      });
    }
  }, [event]);

  const handle = e => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    if (errors[name]) setErrors(p => ({ ...p, [name]: '' }));
    setApiErr('');
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())         e.name         = 'Event name is required';
    if (!form.department)          e.department    = 'Department is required';
    if (!form.date_time)           e.date_time     = 'Date & time is required';
    if (!form.venue.trim())        e.venue         = 'Venue is required';
    if (!form.price || isNaN(form.price) || +form.price < 0)
                                   e.price         = 'Valid price is required (0 for free)';
    if (!form.total_tickets || isNaN(form.total_tickets) || +form.total_tickets < 1)
                                   e.total_tickets = 'Total tickets must be at least 1';
    return e;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSaving(true);
    try {
      await onSave(form, isEdit ? event.id : null);
    } catch (err) {
      setApiErr(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>{isEdit ? '✏️ Edit Event' : '➕ Add New Event'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <div className="field">
              <label>Event Name *</label>
              <input name="name" value={form.name} onChange={handle} placeholder="e.g. Tech Fest 2025" />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="field">
              <label>Department *</label>
              <select name="department" value={form.department} onChange={handle}>
                <option value="">-- Select Department --</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.department && <span className="field-error">{errors.department}</span>}
            </div>

            <div className="field">
              <label>Description</label>
              <textarea name="description" value={form.description} onChange={handle}
                placeholder="Short description about the event..." rows={3} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="field">
                <label>Date & Time *</label>
                <input type="datetime-local" name="date_time" value={form.date_time} onChange={handle} />
                {errors.date_time && <span className="field-error">{errors.date_time}</span>}
              </div>
              <div className="field">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handle}>
                  <option value="active">Active</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label>Venue *</label>
              <input name="venue" value={form.venue} onChange={handle} placeholder="e.g. Main Auditorium, Block A" />
              {errors.venue && <span className="field-error">{errors.venue}</span>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="field">
                <label>Ticket Price (₹) *</label>
                <input type="number" name="price" min="0" step="0.01"
                  value={form.price} onChange={handle} placeholder="250.00" />
                {errors.price && <span className="field-error">{errors.price}</span>}
              </div>
              <div className="field">
                <label>Total Tickets *</label>
                <input type="number" name="total_tickets" min="1"
                  value={form.total_tickets} onChange={handle} placeholder="100" />
                {errors.total_tickets && <span className="field-error">{errors.total_tickets}</span>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="field">
                <label>Map Latitude</label>
                <input type="number" name="map_lat" step="any"
                  value={form.map_lat} onChange={handle} placeholder="9.9252" />
              </div>
              <div className="field">
                <label>Map Longitude</label>
                <input type="number" name="map_lng" step="any"
                  value={form.map_lng} onChange={handle} placeholder="78.1198" />
              </div>
            </div>

            {apiErr && <div className="alert alert-error">{apiErr}</div>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner" /> Saving...</> : isEdit ? '✅ Update Event' : '➕ Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
