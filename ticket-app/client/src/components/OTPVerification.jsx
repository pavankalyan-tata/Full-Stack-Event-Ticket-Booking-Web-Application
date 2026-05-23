// components/OTPVerification.js
import React, { useState, useEffect, useRef } from 'react';
import './OTPVerification.css';

export default function OTPVerification({ email, onVerified, onBack }) {
  const [otp,       setOtp]       = useState(['','','','','','']);
  const [demoOtp,   setDemoOtp]   = useState('');
  const [countdown, setCountdown] = useState(0);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [success,   setSuccess]   = useState('');
  const refs = useRef([]);

  useEffect(() => { sendOTP(); }, []);
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const sendOTP = async () => {
    setLoading(true); setError(''); setSuccess('');
    try {
      const res  = await fetch('/api/otp/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (data.success) {
        setCountdown(60);
        setSuccess('OTP sent! Check server console.');
        if (data.demo_otp) setDemoOtp(data.demo_otp);
      } else { setError(data.error); }
    } catch { setError('Server not reachable'); }
    finally { setLoading(false); }
  };

  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const u = [...otp]; u[i] = val.slice(-1); setOtp(u); setError('');
    if (val && i < 5) refs.current[i+1]?.focus();
  };
  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) refs.current[i-1]?.focus();
  };
  const handlePaste = e => {
    const p = e.clipboardData.getData('text').replace(/\D/g,'').slice(0,6);
    if (p.length === 6) { setOtp(p.split('')); refs.current[5]?.focus(); }
  };

  const verify = async () => {
    const code = otp.join('');
    if (code.length < 6) { setError('Enter all 6 digits'); return; }
    setLoading(true); setError('');
    try {
      const res  = await fetch('/api/otp/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: code })
      });
      const data = await res.json();
      if (data.success) {
        setSuccess('✅ Verified! Confirming booking...');
        setTimeout(onVerified, 900);
      } else {
        setError(data.error); setOtp(['','','','','','']); refs.current[0]?.focus();
      }
    } catch { setError('Verification failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="otp-card card">
      <div className="otp-icon">🔐</div>
      <h2>OTP Verification</h2>
      <p className="otp-sub">OTP sent to <strong>{email}</strong></p>

      {demoOtp && (
        <div className="demo-otp-box">
          🎓 Demo OTP: <strong className="demo-code">{demoOtp}</strong>
        </div>
      )}

      <div className="otp-boxes" onPaste={handlePaste}>
        {otp.map((d, i) => (
          <input key={i} ref={el => refs.current[i] = el}
            type="text" inputMode="numeric" maxLength={1}
            value={d} className={`otp-box ${d ? 'filled' : ''}`}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
          />
        ))}
      </div>

      {error   && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <button className="btn btn-primary btn-full" style={{ marginTop:'14px' }}
        onClick={verify} disabled={loading || otp.join('').length < 6}>
        {loading ? <><span className="spinner" /> Verifying...</> : 'Verify & Confirm Booking'}
      </button>

      <div className="otp-foot">
        {countdown > 0
          ? <span>Resend in {countdown}s</span>
          : <button className="link-btn" onClick={sendOTP} disabled={loading}>Resend OTP</button>
        }
        <button className="link-btn" onClick={onBack}>← Back</button>
      </div>
    </div>
  );
}
