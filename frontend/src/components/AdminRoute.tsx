import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { isAdmin, isAuthenticated } from '@/lib/auth';

export function AdminRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (!isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}
