import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isFirebaseConfigured, isLocalDevSandbox } from '../../lib/firebase';
import { LoadingSpinner } from './LoadingSpinner';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (!isFirebaseConfigured && !isLocalDevSandbox) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (loading) {
    return <LoadingSpinner label="Checking admin session..." />;
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
