import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';

interface Props {
  open: boolean; title: string; text: string; confirmLabel?: string; busy?: boolean;
  onConfirm: () => void; onClose: () => void;
}

// Used before every destructive action.
export default function ConfirmDialog({ open, title, text, confirmLabel = 'Delete', busy, onConfirm, onClose }: Props) {
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><DialogContentText>{text}</DialogContentText></DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button color="error" variant="contained" onClick={onConfirm} disabled={busy}>{busy ? 'Working...' : confirmLabel}</Button>
      </DialogActions>
    </Dialog>
  );
}
