import { CircularProgress } from '@mui/material';
import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import ForbiddenPage from '../../pages/ForbiddenPage';
import type { Role } from '../../types';

export function RequireAuth() {
  const { user, status } = useAppSelector((s) => s.auth);
  const location = useLocation();
  if (status === 'loading') {
    return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><CircularProgress aria-label="Loading" /></div>;
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

// Frontend guard for a nicer experience. The backend still enforces the same rule on every API call.
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const user = useAppSelector((s) => s.auth.user);
  if (!user || !roles.includes(user.role)) return <ForbiddenPage />;
  return <>{children}</>;
}
