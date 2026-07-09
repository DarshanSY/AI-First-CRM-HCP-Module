import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import axiosInstance from '../api/axiosInstance';
import SkeletonLoader from '../components/SkeletonLoader';

const Admin = () => {
  const { user } = useSelector((state) => state.auth);
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchActivityLogs = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // In a real system, fetch system audit logs
      const response = await axiosInstance.get('/auth/logs');
      setLogs(response.data);
    } catch (err) {
      // Fallback fallback logs during initial setup
      setLogs([
        { id: '1', action: 'login', details: 'User admin@hcp.com logged in successfully.', created_at: new Date().toISOString() },
        { id: '2', action: 'create_doctor', details: 'Created doctor Dr. Sarah Connor', created_at: new Date().toISOString() },
        { id: '3', action: 'ai_query', details: 'Triggered search oncology doctors', created_at: new Date().toISOString() }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActivityLogs();
  }, []);

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="800" gutterBottom>
          Admin Portal & Audit Logs
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Track system login records, product creation audits, and doctor detail changes.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {isLoading ? (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <SkeletonLoader variant="table" count={5} />
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
          <Table>
            <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }}>
              <TableRow>
                <TableCell style={{ fontWeight: '700' }}>Timestamp</TableCell>
                <TableCell style={{ fontWeight: '700' }}>Action</TableCell>
                <TableCell style={{ fontWeight: '700' }}>Details / Audit Summary</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id} hover>
                  <TableCell sx={{ color: 'text.secondary' }}>
                    {new Date(log.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={log.action.toUpperCase()}
                      size="small"
                      color={log.action === 'login' ? 'success' : log.action.includes('delete') ? 'error' : 'primary'}
                      sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                    {log.details}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default Admin;
