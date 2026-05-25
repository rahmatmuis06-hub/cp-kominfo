import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import MinbiDashboard from './pages/MinbiDashboard';
import KadivDashboard from './pages/KadivDashboard';
import CrewDashboard from './pages/CrewDashboard';

function App() {
  return (
    <BrowserRouter>
      <div className="h-screen bg-[#0B0E14] text-white">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/minbi" element={<MinbiDashboard />} />
          <Route path="/kadiv" element={<KadivDashboard />} />
          <Route path="/crew" element={<CrewDashboard />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
