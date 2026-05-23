import React, { useState, useEffect } from 'react';
import './OTPVerification.css'; // We can reuse the OTP styles for centered cards

export default function PaymentSimulation({ amount, method, onSuccess, onBack }) {
  const [status, setStatus] = useState('idle'); // idle -> processing -> success -> done

  useEffect(() => {
    let timer1, timer2;
    if (status === 'processing') {
      timer1 = setTimeout(() => setStatus('success'), 2000);
    } else if (status === 'success') {
      timer2 = setTimeout(() => {
        setStatus('done');
        onSuccess();
      }, 1500);
    }
    return () => { clearTimeout(timer1); clearTimeout(timer2); };
  }, [status, onSuccess]);

  const handlePay = () => {
    setStatus('processing');
  };

  return (
    <div className="otp-card card" style={{ textAlign: 'center', padding: '40px 20px' }}>
      <h2>Complete Payment</h2>
      <p style={{ margin: '10px 0', color: '#666' }}>
        You are paying <strong>₹{amount}</strong> via <strong>{method}</strong>
      </p>

      {status === 'idle' && (
        <div style={{ marginTop: '30px', display: 'flex', gap: '15px', justifyContent: 'center' }}>
          <button className="btn btn-ghost" onClick={onBack}>← Back</button>
          <button className="btn btn-primary" onClick={handlePay}>Pay Now</button>
        </div>
      )}

      {status === 'processing' && (
        <div style={{ marginTop: '30px' }}>
          <div className="spinner spinner-lg" style={{ margin: '0 auto' }}></div>
          <p style={{ marginTop: '15px', color: '#0070f3', fontWeight: '500' }}>Processing Payment...</p>
        </div>
      )}

      {status === 'success' && (
        <div style={{ marginTop: '30px' }}>
          <div style={{ fontSize: '48px', color: '#10b981' }}>✅</div>
          <p style={{ marginTop: '15px', color: '#10b981', fontWeight: 'bold' }}>Payment Successful!</p>
          <p style={{ fontSize: '13px', color: '#666' }}>Confirming booking...</p>
        </div>
      )}
    </div>
  );
}
