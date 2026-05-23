// components/Chatbot.js — Rule-based chatbot aware of all events
import React, { useState, useRef, useEffect } from 'react';
import './Chatbot.css';

function respond(input, events) {
  const q = input.toLowerCase();
  const ev = events?.[0];

  if (/hello|hi|hey|greet/.test(q))
    return '👋 Hi! I\'m EventBot. Ask me about events, prices, booking, OTP, or venue!';
  if (/how many event|list event|all event/.test(q))
    return `🗓️ There are **${events?.length || 0}** active event(s): ${events?.map(e => e.name).join(', ') || 'none'}.`;
  if (/price|cost|fee|how much/.test(q))
    return events?.length
      ? `💰 Prices: ${events.map(e => `${e.name} – ₹${parseFloat(e.price).toFixed(0)}`).join(' | ')}`
      : '💰 No events available currently.';
  if (/venue|where|location|place/.test(q))
    return events?.length
      ? `📍 Venues: ${events.map(e => `${e.name} → ${e.venue}`).join(' | ')}`
      : '📍 No events found.';
  if (/date|when|time|schedule/.test(q))
    return events?.length
      ? `📅 Dates: ${events.map(e => `${e.name} – ${e.date} at ${e.time}`).join(' | ')}`
      : '📅 No events scheduled.';
  if (/ticket|available|seat|remaining|left/.test(q))
    return events?.length
      ? `🎫 Available: ${events.map(e => `${e.name} – ${e.available_tickets} seats`).join(' | ')}`
      : '🎫 No tickets available.';
  if (/book|register|how to/.test(q))
    return '📝 To book: select an event → fill your details → verify OTP → get booking reference!';
  if (/otp|verify|code/.test(q))
    return '🔐 An OTP is sent to your email after filling the form. Enter it to confirm booking. Valid 10 minutes.';
  if (/cancel|refund/.test(q))
    return '❌ Contact the department office for cancellations. Online refund is not supported.';
  if (/admin|dashboard|login/.test(q))
    return '🔑 Admin panel is at: <strong>http://localhost:3000/?admin</strong>';
  if (/thank|bye|goodbye/.test(q))
    return '😊 You\'re welcome! Enjoy the event! 🎉';
  return "🤔 Try asking: **event list**, **ticket price**, **venue**, **how to book**, **OTP help**.";
}

export default function Chatbot({ events }) {
  const [open,  setOpen]  = useState(false);
  const [msgs,  setMsgs]  = useState([
    { role: 'bot', text: '👋 Hi! I\'m EventBot. Ask me anything about events or booking!' }
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const send = () => {
    const t = input.trim(); if (!t) return;
    const bot = respond(t, events);
    setMsgs(p => [...p, { role:'user', text:t }, { role:'bot', text:bot }]);
    setInput('');
  };

  const QUICK = ['Event list', 'Ticket prices', 'Venue info', 'How to book', 'OTP help'];

  return (
    <>
      <button className={`fab ${open ? 'open' : ''}`} onClick={() => setOpen(!open)}>
        {open ? '✕' : '💬'}
        {!open && <span className="fab-txt">Help</span>}
      </button>

      {open && (
        <div className="chat-win fade-in">
          <div className="chat-head">
            <div className="bot-av">🤖</div>
            <div>
              <div className="bot-nm">EventBot</div>
              <div className="bot-st">● Online</div>
            </div>
            <button className="chat-close" onClick={() => setOpen(false)}>✕</button>
          </div>

          <div className="chat-msgs">
            {msgs.map((m, i) => (
              <div key={i} className={`msg-row ${m.role}`}>
                <div className="bubble"
                  dangerouslySetInnerHTML={{ __html: m.text.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>') }} />
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="quick-btns">
            {QUICK.map(q => (
              <button key={q} className="q-btn" onClick={() => {
                setMsgs(p => [...p, { role:'user', text:q }, { role:'bot', text:respond(q, events) }]);
              }}>{q}</button>
            ))}
          </div>

          <div className="chat-inp">
            <input value={input} onChange={e => setInput(e.target.value)}
              onKeyPress={e => e.key==='Enter' && send()}
              placeholder="Type a message..." />
            <button className="send" onClick={send}>➤</button>
          </div>
        </div>
      )}
    </>
  );
}
