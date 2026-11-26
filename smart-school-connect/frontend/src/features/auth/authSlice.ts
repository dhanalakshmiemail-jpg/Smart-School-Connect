import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { authApi } from '../../services/endpoints';
import { errorMessage } from '../../services/api';
import type { Profile } from '../../types';

interface AuthState {
  user: Profile | null;
  status: 'loading' | 'ready';
  notice: string | null; // e.g. "session expired"
}

// On first load we ask the server whether the cookie is still valid.
export const restoreSession = createAsyncThunk<Profile | null>('auth/restore', async () => {
  try {
    return (await authApi.me()).user;
  } catch {
    return null;
  }
});

export const loginWithPassword = createAsyncThunk<Profile, { email: string; password: string }, { rejectValue: string }>(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      return (await authApi.login(email, password)).user;
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  }
);

export const loginWithPin = createAsyncThunk<Profile, { studentCode: string; pin: string }, { rejectValue: string }>(
  'auth/studentLogin',
  async ({ studentCode, pin }, { rejectWithValue }) => {
    try {
      return (await authApi.studentLogin(studentCode, pin)).user;
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  }
);

export const logout = createAsyncThunk<void>('auth/logout', async () => {
  try {
    await authApi.logout();
  } catch {
    /* the cookie is cleared locally by the server when reachable; ignore network errors */
  }
});

const slice = createSlice({
  name: 'auth',
  initialState: { user: null, status: 'loading', notice: null } as AuthState,
  reducers: {
    sessionExpired(state) {
      if (state.user) state.notice = 'Your session has expired. Please sign in again.';
      state.user = null;
    },
    setUser(state, action: PayloadAction<Profile>) {
      state.user = action.payload;
    },
    clearNotice(state) {
      state.notice = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(restoreSession.fulfilled, (s, a) => { s.status = 'ready'; s.user = a.payload; })
      .addCase(loginWithPassword.fulfilled, (s, a) => { s.user = a.payload; s.notice = null; })
      .addCase(loginWithPin.fulfilled, (s, a) => { s.user = a.payload; s.notice = null; })
      .addCase(logout.fulfilled, (s) => { s.user = null; });
  },
});

export const { sessionExpired, setUser, clearNotice } = slice.actions;
export default slice.reducer;
