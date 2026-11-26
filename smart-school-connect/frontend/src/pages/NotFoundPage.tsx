import { Button } from '@mui/material';
import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';

export default function NotFoundPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <EmptyState
        icon={<Compass size={26} />}
        title="We could not find that page"
        text="The link may be old, or the page may have moved."
        action={<Button component={Link} to="/" variant="contained">Back to start</Button>}
      />
    </div>
  );
}
