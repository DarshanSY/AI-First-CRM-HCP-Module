import React from 'react';
import { Box, Skeleton, Grid, Paper } from '@mui/material';

const SkeletonLoader = ({ variant = 'table', count = 3 }) => {
  if (variant === 'table') {
    return (
      <Box sx={{ width: '100%', py: 1 }}>
        <Skeleton variant="rectangular" height={52} sx={{ mb: 2, borderRadius: 1 }} />
        {Array.from(new Array(count)).map((_, idx) => (
          <Skeleton key={idx} variant="rectangular" height={40} sx={{ mb: 1, borderRadius: 0.5 }} />
        ))}
      </Box>
    );
  }

  if (variant === 'cards') {
    return (
      <Grid container spacing={3}>
        {Array.from(new Array(count)).map((_, idx) => (
          <Grid item xs={12} sm={6} md={4} key={idx}>
            <Paper variant="outlined" sx={{ p: 3, height: '100%', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Skeleton variant="circular" width={40} height={40} />
                <Skeleton variant="text" width="60%" height={24} />
              </Box>
              <Skeleton variant="text" width="90%" sx={{ mb: 1 }} />
              <Skeleton variant="text" width="75%" sx={{ mb: 2 }} />
              <Skeleton variant="rectangular" height={20} width="40%" sx={{ borderRadius: 1 }} />
            </Paper>
          </Grid>
        ))}
      </Grid>
    );
  }

  if (variant === 'list') {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {Array.from(new Array(count)).map((_, idx) => (
          <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Skeleton variant="rectangular" width={100} height={20} sx={{ borderRadius: 1 }} />
              <Skeleton variant="text" width={80} />
            </Box>
            <Skeleton variant="text" width="95%" />
            <Skeleton variant="text" width="60%" />
          </Paper>
        ))}
      </Box>
    );
  }

  return <Skeleton variant="rectangular" height={200} />;
};

export default SkeletonLoader;
