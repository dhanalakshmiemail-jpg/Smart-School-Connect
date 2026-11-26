import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Mode } from '../theme/theme';

export interface Toast { message: string; severity: 'success' | 'error' | 'info'; id: number }
interface UiState { mode: Mode; toast: Toast | null; selectedChildId: string | null; guideOpen: boolean }

const savedMode = (): Mode => {
  try { return localStorage.getItem('ssc_theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
};
const savedGuide = (): boolean => {
  try { return localStorage.getItem('ssc_guide') !== 'closed'; } catch { return true; }
};

const slice = createSlice({
  name: 'ui',
  initialState: { mode: savedMode(), toast: null, selectedChildId: null, guideOpen: savedGuide() } as UiState,
  reducers: {
    toggleMode(state) {
      state.mode = state.mode === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('ssc_theme', state.mode); } catch { /* ignore */ }
    },
    showToast(state, action: PayloadAction<{ message: string; severity?: Toast['severity'] }>) {
      state.toast = { message: action.payload.message, severity: action.payload.severity ?? 'success', id: Date.now() };
    },
    clearToast(state) { state.toast = null; },
    selectChild(state, action: PayloadAction<string>) { state.selectedChildId = action.payload; },
    toggleGuide(state) {
      state.guideOpen = !state.guideOpen;
      try { localStorage.setItem('ssc_guide', state.guideOpen ? 'open' : 'closed'); } catch { /* ignore */ }
    },
  },
});

export const { toggleMode, showToast, clearToast, selectChild, toggleGuide } = slice.actions;
export default slice.reducer;
