// pages/LoginPage.js — Admin login + OTP-verified registration
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import './LoginPage.css';

const STEPS = { LOGIN: 'login', REG_FORM: 'reg-form', REG_OTP: 'reg-otp' };

export default function LoginPage() {
  const { login } = useAuth();

  const [step,     setStep]     = useState(STEPS.LOGIN);
  const [form,     setForm]     = useState({ name: '', email: '', password: '' });
  const [otp,      setOtp]      = useState(['', '', '', '', '', '']);
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState('');
  const [loading,  setLoading]  = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [countdown,setCountdown]= useState(0);  // seconds left to resend
  const otpRefs = useRef([]);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleChange = e => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError(''); setSuccess('');
  };

  // Handle 6-box OTP input
  const handleOtpChange = (idx, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    setError('');
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };
  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };
  const handleOtpPaste = e => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text.length === 6) {
      setOtp(text.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  // ── STEP: Login ──────────────────────────────────────────────────────────
  const handleLogin = async e => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('All fields are required'); return; }
    setLoading(true);
    try {
      const res  = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (data.success) login(data.user);
      else setError(data.error || 'Login failed');
    } catch { setError('Cannot connect to server. Is it running?'); }
    finally   { setLoading(false); }
  };

  // ── STEP: Send OTP ───────────────────────────────────────────────────────
  const handleSendOtp = async e => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) { setError('All fields are required'); return; }
    setLoading(true); setError(''); setSuccess('');
    try {
      const res  = await fetch('/api/auth/send-registration-otp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setSuccess(data.message);
        setStep(STEPS.REG_OTP);
        setOtp(['', '', '', '', '', '']);
        setCountdown(120); // 2 min before allow resend
        setTimeout(() => otpRefs.current[0]?.focus(), 200);
      } else {
        setError(data.error || 'Failed to send OTP');
      }
    } catch { setError('Cannot connect to server. Is it running?'); }
    finally   { setLoading(false); }
  };

  // ── STEP: Verify OTP + Register ──────────────────────────────────────────
  const handleVerifyAndRegister = async e => {
    e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length < 6) { setError('Please enter the complete 6-digit code'); return; }
    setLoading(true); setError('');
    try {
      const res  = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, otp: otpCode }),
      });
      const data = await res.json();
      if (data.success) login(data.user);
      else setError(data.error || 'Verification failed');
    } catch { setError('Cannot connect to server. Is it running?'); }
    finally   { setLoading(false); }
  };

  const resetToLogin = () => {
    setStep(STEPS.LOGIN); setError(''); setSuccess('');
    setForm({ name: '', email: '', password: '' }); setOtp(['', '', '', '', '', '']);
  };

  return (
    <div className="login-page">
      <div className="login-grid" />

      <div className="login-box fade-up">
        {/* Logo */}
        <div className="login-logo">
          <div className="logo-icon">🎟️</div>
          <h1>TicketDesk</h1>
          <p>
            {step === STEPS.LOGIN    ? 'Admin Control Panel'          : ''}
            {step === STEPS.REG_FORM ? 'Create Admin Account'         : ''}
            {step === STEPS.REG_OTP  ? 'Verify Your Email'            : ''}
          </p>
        </div>

        {/* ── Progress indicator (register steps only) ── */}
        {step !== STEPS.LOGIN && (
          <div className="reg-progress">
            <div className={`reg-step ${step === STEPS.REG_FORM ? 'active' : 'done'}`}>
              <div className="reg-dot">{step === STEPS.REG_FORM ? '1' : '✓'}</div>
              <span>Details</span>
            </div>
            <div className="reg-line" />
            <div className={`reg-step ${step === STEPS.REG_OTP ? 'active' : ''}`}>
              <div className="reg-dot">2</div>
              <span>Verify Email</span>
            </div>
          </div>
        )}

        {/* ── SUCCESS BANNER ── */}
        {success && (
          <div className="alert alert-success" style={{ marginBottom: '16px' }}>
            ✅ {success}
          </div>
        )}

        {/* ════════════════════ STEP 1: LOGIN ════════════════════ */}
        {step === STEPS.LOGIN && (
          <form onSubmit={handleLogin} noValidate>
            <div className="field">
              <label>Email Address</label>
              <input type="email" name="email" placeholder="admin@domain.com"
                value={form.email} onChange={handleChange} autoComplete="username" />
            </div>
            <div className="field">
              <label>Password</label>
              <div className="pass-wrap">
                <input type={showPass ? 'text' : 'password'} name="password"
                  placeholder="••••••••" value={form.password} onChange={handleChange}
                  autoComplete="current-password" />
                <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading}
              style={{ marginTop: '8px' }}>
              {loading ? <><span className="spinner" /> Signing in...</> : 'Sign In to Dashboard'}
            </button>
          </form>
        )}

        {/* ════════════════ STEP 2: REGISTER FORM ════════════════ */}
        {step === STEPS.REG_FORM && (
          <form onSubmit={handleSendOtp} noValidate>
            <div className="field">
              <label>Full Name</label>
              <input type="text" name="name" placeholder="Admin Name"
                value={form.name} onChange={handleChange} autoFocus />
            </div>
            <div className="field">
              <label>Email Address</label>
              <input type="email" name="email" placeholder="admin@domain.com"
                value={form.email} onChange={handleChange} />
            </div>
            <div className="field">
              <label>Password</label>
              <div className="pass-wrap">
                <input type={showPass ? 'text' : 'password'} name="password"
                  placeholder="Min. 6 characters" value={form.password} onChange={handleChange} />
                <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading}
              style={{ marginTop: '8px' }}>
              {loading ? <><span className="spinner" /> Sending OTP...</> : '📧 Send Verification Code'}
            </button>
          </form>
        )}

        {/* ════════════════ STEP 3: OTP VERIFY ═══════════════════ */}
        {step === STEPS.REG_OTP && (
          <form onSubmit={handleVerifyAndRegister} noValidate>
            <p className="otp-hint">
              We sent a 6-digit code to <strong>{form.email}</strong>.<br />
              Enter it below to complete your registration.
            </p>

            {/* 6-box OTP input */}
            <div className="otp-boxes" onPaste={handleOtpPaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={el => otpRefs.current[i] = el}
                  type="text" inputMode="numeric" maxLength={1}
                  value={digit}
                  className={`otp-box ${digit ? 'filled' : ''}`}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => handleOtpKeyDown(i, e)}
                />
              ))}
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={loading}
              style={{ marginTop: '16px' }}>
              {loading ? <><span className="spinner" /> Verifying...</> : '✅ Verify & Create Account'}
            </button>

            {/* Resend / countdown */}
            <div className="otp-resend">
              {countdown > 0 ? (
                <span className="otp-countdown">
                  Resend available in {Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}
                </span>
              ) : (
                <button type="button" className="btn btn-ghost btn-sm"
                  onClick={handleSendOtp} disabled={loading}>
                  🔄 Resend Code
                </button>
              )}
            </div>

            <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: '6px', width: '100%' }}
              onClick={() => { setStep(STEPS.REG_FORM); setError(''); }}>
              ← Edit Details
            </button>
          </form>
        )}

        {/* ── Bottom switcher ── */}
        <div style={{ textAlign: 'center', marginTop: '16px' }}>
          {step === STEPS.LOGIN && (
            <button type="button" className="btn btn-ghost"
              onClick={() => { setStep(STEPS.REG_FORM); setError(''); setSuccess(''); }}>
              Need an account? Register as Admin
            </button>
          )}
          {(step === STEPS.REG_FORM || step === STEPS.REG_OTP) && (
            <button type="button" className="btn btn-ghost" onClick={resetToLogin}>
              Already have an account? Sign In
            </button>
          )}
        </div>

        <div className="login-footer">
          <a href="/?">← Back to Public Booking Page</a>
        </div>
      </div>
    </div>
  );
}
