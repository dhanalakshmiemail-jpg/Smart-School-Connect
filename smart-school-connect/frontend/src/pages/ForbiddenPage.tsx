import { Button } from '@mui/material';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';

export default function ForbiddenPage() {
  return (
    <EmptyState
      icon={<ShieldAlert size={26} />}
      title="You do not have access to this page"
      text="This area belongs to a different role. Use the menu to open a page for your account."
      action={<Button component={Link} to="/" variant="contained">Go to overview</Button>}
    />
  );
}
