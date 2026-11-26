import { CssBaseline, ThemeProvider } from '@mui/material';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useAppSelector } from '../app/hooks';
import { buildTheme } from './theme';
import './tokens.css';

export default function ThemeRoot({ children }: { children: ReactNode }) {
  const mode = useAppSelector((s) => s.ui.mode);
  const theme = useMemo(() => buildTheme(mode), [mode]);
  // CSS Modules read colours from CSS variables, which switch with this attribute.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode);
  }, [mode]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  );
}
