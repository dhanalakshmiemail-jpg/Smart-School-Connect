import { Alert, Snackbar } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { clearToast } from '../../app/uiSlice';

export default function ToastHost() {
  const toast = useAppSelector((s) => s.ui.toast);
  const dispatch = useAppDispatch();
  return (
    <Snackbar
      key={toast?.id}
      open={Boolean(toast)}
      autoHideDuration={toast?.severity === 'error' ? 7000 : 4000}
      onClose={(_e, reason) => reason !== 'clickaway' && dispatch(clearToast())}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      {toast ? <Alert severity={toast.severity} variant="filled" onClose={() => dispatch(clearToast())} sx={{ width: '100%' }}>{toast.message}</Alert> : undefined}
    </Snackbar>
  );
}
