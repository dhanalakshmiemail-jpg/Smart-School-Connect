import { createTheme } from '@mui/material/styles';

export type Mode = 'light' | 'dark';

const font = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
const display = '"Sora", "Plus Jakarta Sans", system-ui, sans-serif';

// Same hex values as tokens.css so MUI components and CSS Modules always match.
export const buildTheme = (mode: Mode) => {
  const dark = mode === 'dark';
  const border = dark ? '#263050' : '#e1e5f1';
  return createTheme({
    palette: {
      mode,
      primary: { main: dark ? '#8c92ff' : '#4f46e5', contrastText: dark ? '#0b1020' : '#ffffff' },
      secondary: { main: dark ? '#b497ff' : '#7c3aed' },
      success: { main: dark ? '#4ade80' : '#15803d' },
      warning: { main: dark ? '#fbbf24' : '#b45309' },
      error: { main: dark ? '#ff8a80' : '#c62828' },
      info: { main: dark ? '#8fb2ff' : '#1d4ed8' },
      background: { default: dark ? '#0b1020' : '#f3f5fb', paper: dark ? '#131a2e' : '#ffffff' },
      text: { primary: dark ? '#e9ecfa' : '#141a33', secondary: dark ? '#a0a9cb' : '#566082' },
      divider: border,
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: font,
      h1: { fontFamily: display, fontWeight: 700 },
      h2: { fontFamily: display, fontWeight: 700 },
      h3: { fontFamily: display, fontWeight: 700 },
      h4: { fontFamily: display, fontWeight: 700, letterSpacing: '-0.02em' },
      h5: { fontFamily: display, fontWeight: 700, letterSpacing: '-0.01em' },
      h6: { fontFamily: display, fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 10, minHeight: 40 } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 10 } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 18 } } },
      MuiTableCell: { styleOverrides: { head: { fontWeight: 700, whiteSpace: 'nowrap' } } },
    },
  });
};
