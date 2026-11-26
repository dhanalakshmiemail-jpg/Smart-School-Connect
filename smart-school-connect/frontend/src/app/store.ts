import { configureStore } from '@reduxjs/toolkit';
import auth from '../features/auth/authSlice';
import notifications from '../features/notifications/notificationsSlice';
import ui from './uiSlice';

export const store = configureStore({ reducer: { auth, notifications, ui } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
