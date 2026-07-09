import React from 'react';
import { Box, Typography, Button } from '@mui/material';

const EmptyState = ({
  icon,
  title = 'No Data Found',
  description = 'There are no records to display at this time.',
  actionText,
  onActionClick,
}) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 8,
        px: 3,
        textAlign: 'center',
        bgcolor: 'background.paper',
        borderRadius: 2,
        border: '1px dashed',
        borderColor: 'divider',
        my: 2,
      }}
    >
      {icon && (
        <Box sx={{ color: 'text.secondary', fontSize: '3rem', mb: 2, display: 'flex', justifyContent: 'center' }}>
          {icon}
        </Box>
      )}
      <Typography variant="h6" fontWeight="bold" color="text.primary" gutterBottom>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 400, mb: 3 }}>
        {description}
      </Typography>
      {actionText && onActionClick && (
        <Button variant="contained" onClick={onActionClick} size="small">
          {actionText}
        </Button>
      )}
    </Box>
  );
};

export default EmptyState;
