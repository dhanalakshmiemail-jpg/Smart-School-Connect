import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { notificationApi } from '../../services/endpoints';

export const refreshUnread = createAsyncThunk<number>('notifications/unread', async () => (await notificationApi.list()).unreadCount);

const slice = createSlice({
  name: 'notifications',
  initialState: { unread: 0 },
  reducers: {
    setUnread(state, action: { payload: number }) {
      state.unread = action.payload;
    },
  },
  extraReducers: (b) => {
    b.addCase(refreshUnread.fulfilled, (s, a) => { s.unread = a.payload; });
  },
});

export const { setUnread } = slice.actions;
export default slice.reducer;
