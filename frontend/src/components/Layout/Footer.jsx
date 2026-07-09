import React from 'react';
import { Box, Typography, Link } from '@mui/material';

const Footer = () => {
  return (
    <Box
      component="footer"
      sx={{
        py: 2.5,
        px: 3,
        mt: 'auto',
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <Typography variant="body2" color="text.secondary">
        &copy; {new Date().getFullYear()} HCP Copilot CRM. All rights reserved.
      </Typography>
      <Box sx={{ display: 'flex', gap: 2.5, alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <Box 
            sx={{ 
              width: 8, 
              height: 8, 
              borderRadius: '50%', 
              bgcolor: 'success.main', 
              animation: 'pulse 2s infinite' 
            }} 
          />
          <Typography variant="caption" color="text.secondary" fontWeight="600">
            System Online
          </Typography>
        </Box>
        <Link 
          href="/docs" 
          underline="hover" 
          variant="body2" 
          color="text.secondary"
          sx={{ fontWeight: 500 }}
        >
          Documentation
        </Link>
      </Box>
      
      {/* CSS animation keyframe for pulse status green dot */}
      <style>
        {`
          @keyframes pulse {
            0% { transform: scale(0.95); opacity: 0.8; }
            50% { transform: scale(1.15); opacity: 1; }
            100% { transform: scale(0.95); opacity: 0.8; }
          }
        `}
      </style>
    </Box>
  );
};

export default Footer;
