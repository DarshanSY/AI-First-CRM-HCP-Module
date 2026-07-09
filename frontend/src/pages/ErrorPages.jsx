import React from 'react';
import { Box, Typography, Button, Container } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { ErrorOutline as ErrorIcon, Block as BlockIcon } from '@mui/icons-material';

export const NotFound = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: (theme) =>
          theme.palette.mode === 'dark'
            ? 'radial-gradient(circle at 10% 20%, rgba(239, 68, 68, 0.1) 0%, rgba(8, 15, 30, 1) 90%)'
            : 'radial-gradient(circle at 10% 20%, rgba(239, 68, 68, 0.05) 0%, rgba(244, 246, 249, 1) 90%)',
        p: 2,
      }}
    >
      <Container maxWidth="xs" sx={{ textAlign: 'center' }}>
        <ErrorIcon sx={{ fontSize: '5rem', color: 'error.main', mb: 3 }} />
        <Typography variant="h3" fontWeight="800" gutterBottom>
          404
        </Typography>
        <Typography variant="h5" fontWeight="700" color="text.secondary" gutterBottom>
          Page Not Found
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          The page you are looking for does not exist or has been moved to a different location.
        </Typography>
        <Button variant="contained" size="large" onClick={() => navigate('/')}>
          Go to Dashboard
        </Button>
      </Container>
    </Box>
  );
};

export const Forbidden = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: (theme) =>
          theme.palette.mode === 'dark'
            ? 'radial-gradient(circle at 10% 20%, rgba(245, 158, 11, 0.1) 0%, rgba(8, 15, 30, 1) 90%)'
            : 'radial-gradient(circle at 10% 20%, rgba(245, 158, 11, 0.05) 0%, rgba(244, 246, 249, 1) 90%)',
        p: 2,
      }}
    >
      <Container maxWidth="xs" sx={{ textAlign: 'center' }}>
        <BlockIcon sx={{ fontSize: '5rem', color: 'warning.main', mb: 3 }} />
        <Typography variant="h3" fontWeight="800" gutterBottom>
          403
        </Typography>
        <Typography variant="h5" fontWeight="700" color="text.secondary" gutterBottom>
          Access Denied
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          You do not have the required permissions to view this resource. Please contact your administrator.
        </Typography>
        <Button variant="contained" size="large" onClick={() => navigate('/')}>
          Go to Dashboard
        </Button>
      </Container>
    </Box>
  );
};
