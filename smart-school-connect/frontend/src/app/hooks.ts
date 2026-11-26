import { useDispatch, useSelector } from 'react-redux';
import { useCallback } from 'react';
import { showToast } from './uiSlice';
import type { AppDispatch, RootState } from './store';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const useUser = () => useAppSelector((s) => s.auth.user);

// The signed-in user. Only call inside routes that are behind RequireAuth.
export function useCurrentUser() {
  const user = useAppSelector((s) => s.auth.user);
  if (!user) throw new Error('useCurrentUser used outside an authenticated route');
  return user;
}

// For parents: the child currently selected in the top bar (defaults to the first child).
export function useSelectedChild() {
  const user = useAppSelector((s) => s.auth.user);
  const selected = useAppSelector((s) => s.ui.selectedChildId);
  const kids = user?.children ?? [];
  return kids.find((k) => k.id === selected) ?? kids[0] ?? null;
}

export function useToast() {
  const dispatch = useAppDispatch();
  return useCallback(
    (message: string, severity: 'success' | 'error' | 'info' = 'success') => dispatch(showToast({ message, severity })),
    [dispatch]
  );
}
