import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import Landing from './pages/Landing';
import RecruiterDashboard from './pages/Dashboard/RecruiterDashboard';
import CandidateList from './pages/Candidates/CandidateList';
import CandidateProfile from './pages/Candidates/CandidateProfile';
import Jobs from './pages/Jobs';
import Schedule from './pages/Schedule';
import Reports from './pages/Reports';
import Shell from './components/Layout/Shell';

import RoleSelection from './pages/Auth/RoleSelection';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  
  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/" />;
  
  // If user is logged in but has no profile/role, redirect to role selection
  if (!profile || !profile.role) {
    return <Navigate to="/select-role" />;
  }
  
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/select-role" element={
            <div className="flex h-screen items-center justify-center bg-[#F5F5F0]">
              <RoleSelection />
            </div>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Shell><RecruiterDashboard /></Shell>
            </ProtectedRoute>
          } />
          <Route path="/candidates" element={
            <ProtectedRoute>
              <Shell><CandidateList /></Shell>
            </ProtectedRoute>
          } />
          <Route path="/candidates/:id" element={
            <ProtectedRoute>
              <Shell><CandidateProfile /></Shell>
            </ProtectedRoute>
          } />
          <Route path="/jobs" element={
            <ProtectedRoute>
              <Shell><Jobs /></Shell>
            </ProtectedRoute>
          } />
          <Route path="/schedule" element={
            <ProtectedRoute>
              <Shell><Schedule /></Shell>
            </ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute>
              <Shell><Reports /></Shell>
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
