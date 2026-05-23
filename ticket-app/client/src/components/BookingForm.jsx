// components/BookingForm.js
import React, { useState } from 'react';
import './BookingForm.css';

const DEPTS = [
  'Computer Science & Engineering','Information Technology',
  'Electronics & Communication','Mechanical Engineering',
  'Civil Engineering','Electrical Engineering','MBA / Management','Other',
];

export default function BookingForm({ event, onSubmit, onBack }) {
  const [form, setForm] = useState({ name:'', email:'', department:'', numTickets:1, paymentMethod: 'Credit Card', ticketType: 'Regular' });
  const [errs, setErrs] = useState({});

  const handle = e => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    if (errs[name]) setErrs(p => ({ ...p, [name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())    e.name = 'Name required';
    if (!form.email.trim())   e.email = 'Email required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email';
    if (!form.department)     e.department = 'Select department';
    const n = parseInt(form.numTickets, 10);
    if (isNaN(n) || n < 1)   e.numTickets = 'Minimum 1 ticket';
    else if (n > event.available_tickets) e.numTickets = `Only ${event.available_tickets} left`;
    else if (n > 10)          e.numTickets = 'Max 10 tickets';
    return e;
  };

  const handleSubmit = e => {
    e.preventDefault();
    const v = validate();
    if (Object.keys(v).length) { setErrs(v); return; }
    onSubmit({ ...form, numTickets: parseInt(form.numTickets, 10), totalAmount: total });
  };

  const getMultiplier = () => form.ticketType === 'VIP' ? 2 : 1;
  const total = (parseFloat(event.price) * parseInt(form.numTickets || 0, 10) * getMultiplier()).toFixed(2);

  return (
    <div className="bf-card card">
      <h2 className="bf-title">Your Details</h2>
      <p className="bf-sub">For: <strong>{event.name}</strong></p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label>Full Name</label>
          <input name="name" value={form.name} onChange={handle} placeholder="Arjun Krishnamurthy" />
          {errs.name && <span className="field-error">{errs.name}</span>}
        </div>
        <div className="field">
          <label>Email Address</label>
          <input type="email" name="email" value={form.email} onChange={handle} placeholder="arjun@college.edu" />
          {errs.email && <span className="field-error">{errs.email}</span>}
        </div>
        <div className="field">
          <label>Department</label>
          <select name="department" value={form.department} onChange={handle}>
            <option value="">-- Select --</option>
            {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          {errs.department && <span className="field-error">{errs.department}</span>}
        </div>
        <div className="field">
          <label>Number of Tickets</label>
          <div className="ticket-row">
            <button type="button" className="tc-btn" onClick={() =>
              setForm(p => ({ ...p, numTickets: Math.max(1, parseInt(p.numTickets||1,10)-1) }))}>−</button>
            <input type="number" name="numTickets" value={form.numTickets} onChange={handle}
              min="1" max={event.available_tickets} style={{ textAlign:'center' }} />
            <button type="button" className="tc-btn" onClick={() =>
              setForm(p => ({ ...p, numTickets: Math.min(event.available_tickets, parseInt(p.numTickets||0,10)+1) }))}>+</button>
          </div>
          {errs.numTickets && <span className="field-error">{errs.numTickets}</span>}
        </div>
        <div className="field">
          <label>Ticket Type</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            {['Regular', 'VIP'].map(t => (
              <label key={t} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <input type="radio" name="ticketType" value={t} checked={form.ticketType === t} onChange={handle} />
                {t} {t === 'VIP' && <span style={{ fontSize: '0.8em', color: '#ffb347' }}>(x2 Price)</span>}
              </label>
            ))}
          </div>
        </div>
        <div className="field">
          <label>Payment Method</label>
          <select name="paymentMethod" value={form.paymentMethod} onChange={handle}>
            <option value="Credit Card">Credit/Debit Card</option>
            <option value="UPI">UPI</option>
            <option value="PayPal">PayPal</option>
            <option value="Net Banking">Net Banking</option>
          </select>
        </div>

        <div className="bf-total">
          <span>Total</span>
          <span className="bf-amount">₹{total}</span>
        </div>

        <div style={{ display:'flex', gap:'10px', marginTop:'8px' }}>
          <button type="button" className="btn btn-ghost" onClick={onBack}>← Back</button>
          <button type="submit" className="btn btn-primary" style={{ flex:1 }}>
            Proceed to Payment →
          </button>
        </div>
      </form>
    </div>
  );
}
