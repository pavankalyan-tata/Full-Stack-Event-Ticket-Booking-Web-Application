// App.js — Main router with /ticket/:ref QR scan route
import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage    from './pages/LoginPage';
import Dashboard    from './pages/Dashboard';
import PublicApp    from './pages/PublicApp';
import TicketPage   from './pages/TicketPage';
import './App.css';

function AppInner() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loading">
        <div className="spinner spinner-lg" />
        <p>Loading...</p>
      </div>
    );
  }

  // ── /ticket/:ref  — QR code scan page (always public) ──
  const ticketMatch = window.location.pathname.match(/^\/ticket\/([A-Z0-9\-]+)$/i);
  if (ticketMatch) {
    return <TicketPage bookingRef={ticketMatch[1].toUpperCase()} />;
  }

  // ── Admin routes ──
  const isAdminRoute = window.location.search.includes('admin') ||
                       window.location.pathname.includes('admin');
  if (isAdminRoute) {
    if (!user) return <LoginPage />;
    return <Dashboard />;
  }

  return <PublicApp />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
