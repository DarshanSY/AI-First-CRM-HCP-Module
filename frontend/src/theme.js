import { createTheme } from '@mui/material/styles';

export const getTheme = (mode) => createTheme({
  palette: {
    mode,
    primary: {
      main: '#0070d2', // Salesforce Blue
      light: '#58a6f5',
      dark: '#005fb2',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#0176d3', // Light Teal/Blue
      light: '#4fb6f0',
      dark: '#0058a2',
      contrastText: '#ffffff',
    },
    background: {
      default: mode === 'dark' ? '#080f1e' : '#f4f6f9', // Deep navy vs clean clinical grey-white
      paper: mode === 'dark' ? '#111c32' : '#ffffff',   // Dark blue-steel card vs pure white
    },
    text: {
      primary: mode === 'dark' ? '#f1f5f9' : '#1e293b',   // Clean slate text
      secondary: mode === 'dark' ? '#94a3b8' : '#64748b',
    },
    divider: mode === 'dark' ? '#1e293b' : '#e2e8f0',
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Segoe UI", sans-serif',
    h1: {
      fontWeight: 800,
      fontSize: '2rem',
      letterSpacing: '-0.025em',
    },
    h2: {
      fontWeight: 700,
      fontSize: '1.75rem',
      letterSpacing: '-0.025em',
    },
    h3: {
      fontWeight: 700,
      fontSize: '1.375rem',
      letterSpacing: '-0.025em',
    },
    h4: {
      fontWeight: 600,
      fontSize: '1.2rem',
      letterSpacing: '-0.02em',
    },
    h5: {
      fontWeight: 600,
      fontSize: '1.05rem',
    },
    h6: {
      fontWeight: 600,
      fontSize: '0.95rem',
    },
    body1: {
      fontSize: '0.925rem',
      lineHeight: 1.5,
    },
    body2: {
      fontSize: '0.825rem',
      lineHeight: 1.5,
    },
    button: {
      fontWeight: 600,
      textTransform: 'none', // Prevent all caps buttons
    },
  },
  shape: {
    borderRadius: 8, // Sleek, clean borders typical of corporate layouts
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 4, // Salesforce typical styling is slightly more squared
          padding: '6px 16px',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
        containedPrimary: {
          background: 'linear-gradient(180deg, #0084ff 0%, #0070d2 100%)',
          border: '1px solid #005fb2',
          '&:hover': {
            background: 'linear-gradient(180deg, #0070d2 0%, #005fb2 100%)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          boxShadow: mode === 'dark' 
            ? '0 2px 4px 0 rgba(0, 0, 0, 0.4)' 
            : '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
          border: mode === 'dark' ? '1px solid #1e293b' : '1px solid #e2e8f0',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          borderBottom: mode === 'dark' ? '1px solid #1e293b' : '1px solid #e2e8f0',
          background: mode === 'dark' ? '#111c32' : '#ffffff',
          color: mode === 'dark' ? '#f1f5f9' : '#1e293b',
        }
      }
    }
  },
});
