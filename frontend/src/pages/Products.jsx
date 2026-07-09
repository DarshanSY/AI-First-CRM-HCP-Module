import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Alert,
  Paper,
  Snackbar,
} from '@mui/material';
import { Add as AddIcon, MedicalServices as RxIcon } from '@mui/icons-material';
import axiosInstance from '../api/axiosInstance';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';

const Products = () => {
  const { user } = useSelector((state) => state.auth);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Dialog state
  const [openDialog, setOpenDialog] = useState(false);

  // Snackbar notifications state
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');

  const showToast = (message, severity = 'success') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };

  const getMockProducts = () => {
    const local = localStorage.getItem('mock_products');
    if (local) return JSON.parse(local);
    const defaults = [
      { id: 'p1', name: 'Cardioguard Forte', description: 'Advanced beta-blocker formulation for severe hypertension and coronary arterial spasms.', indication: 'Cardiology / Hypertension' },
      { id: 'p2', name: 'Vaxshield Pro', description: 'Recombinant subunit vaccine indicating high antibody counts in pediatric clinical trials.', indication: 'Immunization / Pulmonology' },
      { id: 'p3', name: 'Neurorelax XR', description: 'Extended release selective GABA-reuptake inhibitor targeting acute neuropathic distress.', indication: 'Neurology / Neuropathic Pain' },
      { id: 'p4', name: 'Indigomed Vaccine', description: 'Bivalent viral replication vector targeted for tropical endemic pathogens.', indication: 'Immunology / Travel Clinic' },
      { id: 'p5', name: 'PulmoClear', description: 'Aerosolized corticosteroid formulation designed for chronic obstructive bronchospasms.', indication: 'Respiratory / Asthma' },
    ];
    localStorage.setItem('mock_products', JSON.stringify(defaults));
    return defaults;
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    setError(null);
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    
    if (demoMode) {
      setTimeout(() => {
        setProducts(getMockProducts());
        setIsLoading(false);
      }, 500);
    } else {
      try {
        const response = await axiosInstance.get('/products/');
        setProducts(response.data);
      } catch (err) {
        setProducts(getMockProducts());
        setError("Database is offline. Running on local mock data fallback.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleOpenDialog = () => {
    reset();
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const onSubmitProduct = async (data) => {
    setIsLoading(true);
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    
    if (demoMode) {
      setTimeout(() => {
        const local = getMockProducts();
        local.unshift({
          id: 'prod-' + Math.random().toString(36).substring(2, 9),
          ...data
        });
        localStorage.setItem('mock_products', JSON.stringify(local));
        setProducts(local);
        setIsLoading(false);
        handleCloseDialog();
        showToast('[Demo Mode] Product registered locally!');
      }, 500);
    } else {
      try {
        await axiosInstance.post('/products/', data);
        showToast('Product registered successfully!');
        handleCloseDialog();
        fetchProducts();
      } catch (err) {
        showToast(err.response?.data?.detail || 'Failed to create product.', 'error');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" fontWeight="800" gutterBottom>
            Product Catalog
          </Typography>
          <Typography variant="body1" color="text.secondary">
            View details, indications, and details of marketed pharmaceutical drugs.
          </Typography>
        </Box>
        {isAdmin && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenDialog}
          >
            Add Product
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {isLoading ? (
        <Box sx={{ width: '100%' }}>
          <SkeletonLoader variant="cards" count={3} />
        </Box>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<RxIcon sx={{ fontSize: '3.5rem' }} />}
          title="No Products Registered"
          description="There are no pharmaceutical drug records inside the CRM catalog yet."
          actionText={isAdmin ? "Add First Product" : undefined}
          onActionClick={isAdmin ? handleOpenDialog : undefined}
        />
      ) : (
        <Grid container spacing={3}>
          {products.map((product) => (
            <Grid item xs={12} sm={6} md={4} key={product.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ p: 3, flexGrow: 1 }}>
                  <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                    <Avatar sx={{ bgcolor: 'secondary.main' }}>
                      <RxIcon />
                    </Avatar>
                    <Typography variant="h6" fontWeight="700">
                      {product.name}
                    </Typography>
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 60 }}>
                    {product.description || 'No description provided.'}
                  </Typography>
                  
                  {product.indication && (
                    <Box sx={{ mt: 'auto', pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 'bold' }}>
                        INDICATION
                      </Typography>
                      <Typography variant="caption" color="primary" fontWeight="600">
                        {product.indication}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add Product Modal Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold' }}>Add Pharmaceutical Product</DialogTitle>
        <form onSubmit={handleSubmit(onSubmitProduct)}>
          <DialogContent dividers>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Product Name"
                  {...register('name', { required: 'Product Name is required' })}
                  error={Boolean(errors.name)}
                  helperText={errors.name?.message}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Description"
                  placeholder="Detail drug mechanisms, therapeutic class, packaging..."
                  {...register('description')}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Therapeutic Indication"
                  placeholder="e.g. Treatment of Type II Diabetes"
                  {...register('indication')}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={handleCloseDialog} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              Save Product
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Snackbar alerts */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert
          onClose={() => setSnackbarOpen(false)}
          severity={snackbarSeverity}
          sx={{ width: '100%', borderRadius: 1.5 }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Products;
