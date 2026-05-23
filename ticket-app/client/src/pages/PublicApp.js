// pages/PublicApp.js — Public booking experience
import React, { useState, useEffect } from 'react';
import EventCard      from '../components/EventCard';
import BookingForm    from '../components/BookingForm';
import PaymentSimulation from '../components/PaymentSimulation';
import BookingSummary from '../components/BookingSummary';
import Chatbot        from '../components/Chatbot';
import './PublicApp.css';

const STEPS = { LIST: 'list', FORM: 'form', PAYMENT: 'payment', DONE: 'done' };

export default function PublicApp() {
  const [events,    setEvents]    = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [step,      setStep]      = useState(STEPS.LIST);
  const [selected,  setSelected]  = useState(null);  // chosen event
  const [formData,  setFormData]  = useState(null);
  const [booking,   setBooking]   = useState(null);

  useEffect(() => {
    fetch('/api/events')
      .then(r => r.json())
      .then(d => { if (d.success) setEvents(d.events); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSelectEvent = (ev) => { setSelected(ev); setStep(STEPS.FORM); };

  const handleFormSubmit  = (data) => { setFormData(data); setStep(STEPS.PAYMENT); };

  const handlePaymentSuccess = async () => {
    const res  = await fetch('/api/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId:    selected.id,
        name:       formData.name,
        email:      formData.email,
        department: formData.department,
        numTickets: formData.numTickets,
        paymentMethod: formData.paymentMethod,
        ticketType: formData.ticketType
      })
    });
    const data = await res.json();
    if (data.success) {
      setBooking({ ...data.booking, emailPreviewUrl: data.emailPreviewUrl });
      setStep(STEPS.DONE);
      // Update local available count
      setEvents(prev => prev.map(e =>
        e.id === selected.id
          ? { ...e, available_tickets: data.booking.remainingTickets }
          : e
      ));
    } else {
      alert(data.error || 'Booking failed');
      setStep(STEPS.LIST);
    }
  };

  const handleReset = () => {
    setStep(STEPS.LIST); setSelected(null); setFormData(null); setBooking(null);
  };

  return (
    <div className="public-app">
      {/* Header */}
      <header className="pub-header">
        <div className="pub-header-inner">
          <div className="pub-logo">🎟️ <span>TicketDesk</span></div>
          <a href="/?admin" className="admin-link">Admin Panel →</a>
        </div>
      </header>

      {/* Progress steps */}
      {step !== STEPS.LIST && (
        <div className="pub-progress">
          {['Choose Event', 'Your Details', 'Payment', 'Confirmed'].map((s, i) => {
            const stepIdx = [STEPS.LIST, STEPS.FORM, STEPS.PAYMENT, STEPS.DONE].indexOf(step);
            const done    = i < stepIdx;
            const active  = i === stepIdx;
            return (
              <React.Fragment key={s}>
                {i > 0 && <div className={`prog-line ${done ? 'done' : ''}`} />}
                <div className={`prog-step ${active ? 'active' : ''} ${done ? 'done' : ''}`}>
                  <div className="prog-dot">{done ? '✓' : i + 1}</div>
                  <span>{s}</span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}

      <main className="pub-main">
        {/* Event list */}
        {step === STEPS.LIST && (
          <div className="fade-up">
            <div className="events-hero">
              <h1>Upcoming Events</h1>
              <p>Select an event below to book your tickets instantly</p>
            </div>
            {loading ? (
              <div className="events-loading">
                {[1,2,3].map(i => (
                  <div key={i} className="skeleton" style={{ height: '260px', borderRadius: '16px' }} />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="no-events">
                <div style={{ fontSize: '48px' }}>🎭</div>
                <h2>No Events Available</h2>
                <p>Check back soon or contact the admin team.</p>
              </div>
            ) : (
              <div className="events-grid">
                {events.map(ev => (
                  <EventCard key={ev.id} event={ev} onSelect={handleSelectEvent} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Booking form */}
        {step === STEPS.FORM && selected && (
          <div className="two-col fade-up">
            <EventCard event={selected} compact />
            <BookingForm event={selected} onSubmit={handleFormSubmit} onBack={() => setStep(STEPS.LIST)} />
          </div>
        )}

        {/* Payment Simulation */}
        {step === STEPS.PAYMENT && formData && (
          <div className="centered fade-up">
            <PaymentSimulation
              amount={formData.totalAmount}
              method={formData.paymentMethod}
              onSuccess={handlePaymentSuccess}
              onBack={() => setStep(STEPS.FORM)}
            />
          </div>
        )}

        {/* Summary */}
        {step === STEPS.DONE && booking && (
          <div className="centered fade-up">
            <BookingSummary booking={booking} onBookAnother={handleReset} />
          </div>
        )}
      </main>

      <Chatbot events={events} />
    </div>
  );
}
