import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  IconButton,
  Grid,
  Chip,
  Alert,
  Paper,
  Drawer,
  Avatar,
  Divider,
  List,
  ListItem,
  ListItemText,
  Snackbar,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import ConfirmationDialog from '../components/ConfirmationDialog';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  Close as CloseIcon,
  MedicalInformation as MedIcon,
  Phone as PhoneIcon,
  Mail as EmailIcon,
  LocationOn as LocIcon,
  History as HistoryIcon,
  PostAdd as LogIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { fetchDoctors, createDoctor, deleteDoctor, updateDoctor } from '../store/doctorSlice';
import axiosInstance from '../api/axiosInstance';

const Doctors = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { user } = useSelector((state) => state.auth);
  const { list: doctors, isLoading, error } = useSelector((state) => state.doctors);

  // States
  const [localDoctors, setLocalDoctors] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [territoryFilter, setTerritoryFilter] = useState('');
  
  // Drawer & Dialog controls
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [doctorInteractions, setDoctorInteractions] = useState([]);

  // Toast notifications & Confirmation modals states
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [doctorToDeleteId, setDoctorToDeleteId] = useState(null);

  const showToast = (message, severity = 'success') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm();

  const getMockDoctors = () => {
    const local = localStorage.getItem('mock_doctors');
    if (local) return JSON.parse(local);
    const defaults = [
      { id: 'd1', first_name: 'Sarah', last_name: 'Connor', specialty: 'Cardiology', hospital_affiliation: 'City Medical Center', email: 'sarah.connor@citymed.com', phone: '555-0192', address: 'Suite 402, 100 Medical Plaza, NY', territory: 'Mid-Atlantic Area' },
      { id: 'd2', first_name: 'Bruce', last_name: 'Banner', specialty: 'Oncology', hospital_affiliation: 'County General Hospital', email: 'bruce.banner@countygen.org', phone: '555-0143', address: 'Lab 4, Gamma Wing, Chicago, IL', territory: 'Midwest Area' },
      { id: 'd3', first_name: 'Charles', last_name: 'Xavier', specialty: 'Neurology', hospital_affiliation: 'Westchester Clinic', email: 'charles.xavier@westchester.edu', phone: '555-0111', address: '1407 Graymalkin Lane, Salem Center, NY', territory: 'Northeast Region' },
      { id: 'd4', first_name: 'Stephen', last_name: 'Strange', specialty: 'Neurosurgery', hospital_affiliation: 'Metro Health Hospital', email: 'stephen.strange@metrohealth.org', phone: '555-0168', address: '177A Bleecker St, New York, NY', territory: 'Northeast Region' },
      { id: 'd5', first_name: 'Gregory', last_name: 'House', specialty: 'Nephrology', hospital_affiliation: 'Princeton Plainsboro', email: 'gregory.house@princeton.edu', phone: '555-0185', address: 'Clinic Wing 1A, Princeton, NJ', territory: 'Mid-Atlantic Area' },
    ];
    localStorage.setItem('mock_doctors', JSON.stringify(defaults));
    return defaults;
  };

  const loadDoctorsList = () => {
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    if (demoMode) {
      setLocalDoctors(getMockDoctors());
    } else {
      dispatch(fetchDoctors()).then((action) => {
        if (action.meta.requestStatus === 'fulfilled') {
          setLocalDoctors(action.payload);
        } else {
          setLocalDoctors(getMockDoctors());
        }
      });
    }
  };

  useEffect(() => {
    loadDoctorsList();
  }, [dispatch]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadDoctorsList();
  };

  // Open Add/Edit Dialog
  const handleOpenDialog = (doc = null) => {
    if (doc) {
      setEditingId(doc.id);
      setValue('first_name', doc.first_name);
      setValue('last_name', doc.last_name);
      setValue('email', doc.email);
      setValue('specialty', doc.specialty);
      setValue('territory', doc.territory || '');
      setValue('hospital_affiliation', doc.hospital_affiliation || '');
      setValue('phone', doc.phone || '');
      setValue('address', doc.address || '');
    } else {
      setEditingId(null);
      reset({
        first_name: '',
        last_name: '',
        email: '',
        specialty: '',
        territory: '',
        hospital_affiliation: '',
        phone: '',
        address: '',
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingId(null);
  };

  const onSubmitDoctor = async (data) => {
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');

    if (demoMode) {
      const current = getMockDoctors();
      if (editingId) {
        // Edit
        const index = current.findIndex(d => d.id === editingId);
        if (index !== -1) {
          current[index] = { ...current[index], ...data };
        }
        showToast('[Demo Mode] Doctor profile updated locally!');
      } else {
        // Create
        current.unshift({
          id: 'doc-' + Math.random().toString(36).substring(2, 9),
          ...data
        });
        showToast('[Demo Mode] Doctor profile registered locally!');
      }
      localStorage.setItem('mock_doctors', JSON.stringify(current));
      setLocalDoctors(current);
      handleCloseDialog();
    } else {
      // API CRUD
      if (editingId) {
        dispatch(updateDoctor({ id: editingId, data })).then((action) => {
          if (action.meta.requestStatus === 'fulfilled') {
            loadDoctorsList();
            handleCloseDialog();
            showToast('Doctor profile updated successfully!');
          } else {
            showToast(action.payload || 'Failed to update doctor profile', 'error');
          }
        });
      } else {
        dispatch(createDoctor(data)).then((action) => {
          if (action.meta.requestStatus === 'fulfilled') {
            loadDoctorsList();
            handleCloseDialog();
            showToast('Doctor profile created successfully!');
          } else {
            showToast(action.payload || 'Failed to create doctor profile', 'error');
          }
        });
      }
    }
  };

  const handleDeleteDoc = (id, e) => {
    e.stopPropagation(); // Avoid triggering row selection drawer
    setDoctorToDeleteId(id);
    setDeleteConfirmOpen(true);
  };

  const executeDelete = () => {
    if (!doctorToDeleteId) return;
    const id = doctorToDeleteId;
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    
    if (demoMode) {
      const current = getMockDoctors().filter(d => d.id !== id);
      localStorage.setItem('mock_doctors', JSON.stringify(current));
      setLocalDoctors(current);
      showToast('[Demo Mode] Doctor profile deleted locally!');
      if (selectedDoctor && selectedDoctor.id === id) {
        setDrawerOpen(false);
      }
    } else {
      dispatch(deleteDoctor(id)).then((action) => {
        if (action.meta.requestStatus === 'fulfilled') {
          loadDoctorsList();
          showToast('Doctor profile deleted successfully!');
          if (selectedDoctor && selectedDoctor.id === id) {
            setDrawerOpen(false);
          }
        } else {
          showToast('Failed to delete doctor profile.', 'error');
        }
      });
    }
  };

  // Profile Drawer display trigger
  const handleRowClick = async (params) => {
    const doc = params.row;
    setSelectedDoctor(doc);
    setDrawerOpen(true);
    
    // Load note specifically for this doctor
    const savedNotes = localStorage.getItem(`notes_${doc.id}`) || '';
    setDoctorNotes(savedNotes);

    // Filter interactions specifically with this doctor
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    let ints = [];
    if (demoMode) {
      const allInts = JSON.parse(localStorage.getItem('mock_interactions') || '[]');
      ints = allInts.filter(i => i.doctor_id === doc.id);
    } else {
      try {
        const response = await axiosInstance.get(`/interactions/?doctor_id=${doc.id}`);
        ints = response.data;
      } catch (err) {
        const allInts = JSON.parse(localStorage.getItem('mock_interactions') || '[]');
        ints = allInts.filter(i => i.doctor_id === doc.id);
      }
    }
    setDoctorInteractions(ints);
  };

  const handleSaveNotes = () => {
    if (selectedDoctor) {
      localStorage.setItem(`notes_${selectedDoctor.id}`, doctorNotes);
      alert('Notes saved successfully.');
    }
  };

  const handleQuickLog = () => {
    setDrawerOpen(false);
    navigate('/log-interaction', { state: { doctorId: selectedDoctor?.id } });
  };

  // DataGrid Columns definition
  const columns = [
    {
      field: 'name',
      headerName: 'Name',
      width: 180,
      fontWeight: 'bold',
      renderCell: (params) => (
        <Typography variant="body2" fontWeight="bold">
          Dr. {params.row.first_name} {params.row.last_name}
        </Typography>
      ),
    },
    {
      field: 'specialty',
      headerName: 'Specialty',
      width: 140,
      renderCell: (params) => (
        <Chip label={params.value} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
      ),
    },
    {
      field: 'hospital_affiliation',
      headerName: 'Hospital Affiliation',
      width: 200,
    },
    {
      field: 'email',
      headerName: 'Email Address',
      width: 180,
    },
    {
      field: 'territory',
      headerName: 'Territory',
      width: 140,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Box display="flex" gap={0.5}>
          <IconButton
            color="primary"
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenDialog(params.row);
            }}
          >
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton
            color="error"
            size="small"
            onClick={(e) => handleDeleteDoc(params.row.id, e)}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ];

  // Client-side filtering for DataGrid rows
  const filteredRows = localDoctors.filter((doc) => {
    const searchLower = searchQuery.toLowerCase();
    const specialtyLower = specialtyFilter.toLowerCase();
    const territoryLower = territoryFilter.toLowerCase();

    const matchesSearch = 
      `${doc.first_name} ${doc.last_name}`.toLowerCase().includes(searchLower) ||
      doc.email.toLowerCase().includes(searchLower);

    const matchesSpecialty = doc.specialty.toLowerCase().includes(specialtyLower);
    const matchesTerritory = doc.territory ? doc.territory.toLowerCase().includes(territoryLower) : true;

    return matchesSearch && matchesSpecialty && matchesTerritory;
  });

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Title */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight="800" gutterBottom>
            Healthcare Professionals (HCPs)
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage target profiles, therapeutic areas, and clinical detailing assignments.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
        >
          Add Doctor
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 1.5 }}>
          {error}
        </Alert>
      )}

      {/* Filter panel */}
      <Card sx={{ mb: 4 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField
              size="small"
              label="Search Name / Email"
              variant="outlined"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ minWidth: 220 }}
              InputProps={{
                startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
              }}
            />
            <TextField
              size="small"
              label="Therapeutic Specialty"
              variant="outlined"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              sx={{ minWidth: 200 }}
            />
            <TextField
              size="small"
              label="Territory Region"
              variant="outlined"
              value={territoryFilter}
              onChange={(e) => setTerritoryFilter(e.target.value)}
              sx={{ minWidth: 200 }}
            />
            <Button
              type="submit"
              variant="outlined"
              sx={{ py: 1 }}
            >
              Apply Filters
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Material UI DataGrid representation */}
      {isLoading ? (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 1.5 }}>
          <SkeletonLoader variant="table" count={5} />
        </Paper>
      ) : (
        <Paper variant="outlined" sx={{ height: 480, width: '100%', borderRadius: 1.5, overflow: 'hidden' }}>
          <DataGrid
            rows={filteredRows}
            columns={columns}
            initialState={{
              pagination: {
                paginationModel: { page: 0, pageSize: 10 },
              },
            }}
            pageSizeOptions={[5, 10, 20]}
            checkboxSelection
            disableRowSelectionOnClick
            onRowClick={handleRowClick}
            slots={{
              noRowsOverlay: () => (
                <EmptyState
                  icon={<MedIcon sx={{ fontSize: '3rem' }} />}
                  title="No Doctors Registered"
                  description="Use the 'Add Doctor' button above or adjust filters to view target profiles."
                />
              )
            }}
            sx={{
              border: 'none',
              '& .MuiDataGrid-row': {
                cursor: 'pointer',
                '&:hover': {
                  bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0, 0, 0, 0.01)',
                }
              },
              '& .MuiDataGrid-cell': {
                borderBottom: '1px solid',
                borderColor: 'divider',
              },
              '& .MuiDataGrid-columnHeaders': {
                bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)',
                borderBottom: '1px solid',
                borderColor: 'divider',
              }
            }}
          />
        </Paper>
      )}

      {/* Slide-out Doctor Profile Drawer (Anchored right) */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sx={{
          '& .MuiDrawer-paper': {
            width: { xs: '100%', sm: 420 },
            borderLeft: '1px solid',
            borderColor: 'divider',
            p: 0,
            display: 'flex',
            flexDirection: 'column',
          }
        }}
      >
        {selectedDoctor && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper' }}>
            {/* Header section */}
            <Box sx={{ p: 3, bgcolor: (theme) => theme.palette.mode === 'dark' ? '#0b1329' : '#0070d2', color: 'white', display: 'flex', flexDirection: 'column', gap: 1.5, position: 'relative' }}>
              <IconButton 
                onClick={() => setDrawerOpen(false)} 
                sx={{ position: 'absolute', right: 8, top: 8, color: 'white' }}
              >
                <CloseIcon />
              </IconButton>
              
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Avatar sx={{ width: 56, height: 56, bgcolor: 'secondary.main', fontSize: '1.5rem', fontWeight: 'bold' }}>
                  {selectedDoctor.first_name.charAt(0)}{selectedDoctor.last_name.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h5" fontWeight="bold">
                    Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.8 }}>
                    {selectedDoctor.specialty}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                <Chip label={selectedDoctor.territory || 'Unassigned'} size="small" variant="filled" sx={{ color: 'white', borderColor: 'white', bgcolor: 'rgba(255,255,255,0.15)' }} />
                <Chip label="Target A" size="small" color="secondary" />
              </Box>
            </Box>

            {/* Profile Info Details Body */}
            <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 3, display: 'flex', flexDirection: 'column', gap: 3.5 }}>
              
              {/* Contact Details */}
              <Box>
                <Typography variant="subtitle2" fontWeight="700" color="primary.main" gutterBottom>
                  Contact Details
                </Typography>
                <List size="small" disablePadding>
                  <ListItem disablePadding sx={{ py: 1, gap: 1.5 }}>
                    <EmailIcon color="disabled" fontSize="small" />
                    <ListItemText primary="Email" secondary={selectedDoctor.email} primaryTypographyProps={{ fontSize: '0.75rem', color: 'text.secondary' }} secondaryTypographyProps={{ fontSize: '0.85rem', color: 'text.primary', fontWeight: 600 }} />
                  </ListItem>
                  <ListItem disablePadding sx={{ py: 1, gap: 1.5 }}>
                    <PhoneIcon color="disabled" fontSize="small" />
                    <ListItemText primary="Phone" secondary={selectedDoctor.phone || 'No phone registered'} primaryTypographyProps={{ fontSize: '0.75rem', color: 'text.secondary' }} secondaryTypographyProps={{ fontSize: '0.85rem', color: 'text.primary', fontWeight: 600 }} />
                  </ListItem>
                  <ListItem disablePadding sx={{ py: 1, gap: 1.5 }}>
                    <LocIcon color="disabled" fontSize="small" />
                    <ListItemText primary="Office Address" secondary={selectedDoctor.address || 'N/A'} primaryTypographyProps={{ fontSize: '0.75rem', color: 'text.secondary' }} secondaryTypographyProps={{ fontSize: '0.85rem', color: 'text.primary', fontWeight: 600 }} />
                  </ListItem>
                  <ListItem disablePadding sx={{ py: 1, gap: 1.5 }}>
                    <MedIcon color="disabled" fontSize="small" />
                    <ListItemText primary="Hospital Affiliation" secondary={selectedDoctor.hospital_affiliation || 'N/A'} primaryTypographyProps={{ fontSize: '0.75rem', color: 'text.secondary' }} secondaryTypographyProps={{ fontSize: '0.85rem', color: 'text.primary', fontWeight: 600 }} />
                  </ListItem>
                </List>
              </Box>

              <Divider />

              {/* Interactions timeline list */}
              <Box>
                <Typography variant="subtitle2" fontWeight="700" color="primary.main" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <HistoryIcon fontSize="small" /> Past Detailing Calls
                </Typography>

                {doctorInteractions.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">No meetings logged yet with this doctor.</Typography>
                ) : (
                  <List disablePadding>
                    {doctorInteractions.map((item, idx) => (
                      <Paper key={item.id || idx} variant="outlined" sx={{ p: 1.5, mb: 1, borderRadius: 1.2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Chip label={item.interaction_type.replace('_', ' ').toUpperCase()} size="small" color="primary" variant="outlined" sx={{ height: 16, fontSize: '0.6rem' }} />
                          <Typography variant="caption" color="text.secondary">
                            {new Date(item.interaction_date).toLocaleDateString()}
                          </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                          {item.summary}
                        </Typography>
                      </Paper>
                    ))}
                  </List>
                )}
              </Box>

              <Divider />

              {/* CRM Representative Note section */}
              <Box>
                <Typography variant="subtitle2" fontWeight="700" color="primary.main" gutterBottom>
                  Personal Target Notes
                </Typography>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  size="small"
                  placeholder="Add target feedback, prescribing behavior details, call strategies..."
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                />
                <Button 
                  variant="outlined" 
                  size="small" 
                  onClick={handleSaveNotes} 
                  sx={{ mt: 1.5, float: 'right' }}
                >
                  Save Notes
                </Button>
              </Box>
            </Box>

            {/* Bottom Actions footer */}
            <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', gap: 2, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)' }}>
              <Button 
                fullWidth 
                variant="contained" 
                startIcon={<LogIcon />} 
                onClick={handleQuickLog}
              >
                Log Call Interaction
              </Button>
            </Box>
          </Box>
        )}
      </Drawer>

      {/* Add / Edit Doctor Modal Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold' }}>
          {editingId ? 'Edit Target HCP Profile' : 'Add Healthcare Professional (HCP)'}
        </DialogTitle>
        <form onSubmit={handleSubmit(onSubmitDoctor)}>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  {...register('first_name', { required: 'First Name is required' })}
                  error={Boolean(errors.first_name)}
                  helperText={errors.first_name?.message}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  {...register('last_name', { required: 'Last Name is required' })}
                  error={Boolean(errors.last_name)}
                  helperText={errors.last_name?.message}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Email Address"
                  type="email"
                  {...register('email', { 
                    required: 'Email is required',
                    pattern: {
                      value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/,
                      message: 'Invalid email address',
                    }
                  })}
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Specialty Area"
                  placeholder="e.g. Cardiology, Oncology"
                  {...register('specialty', { required: 'Specialty is required' })}
                  error={Boolean(errors.specialty)}
                  helperText={errors.specialty?.message}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Territory Region"
                  placeholder="e.g. Mid-Atlantic Area"
                  {...register('territory')}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Hospital Affiliation"
                  placeholder="e.g. City General Center"
                  {...register('hospital_affiliation')}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Phone Number"
                  {...register('phone')}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Office Suite / Address"
                  {...register('address')}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={handleCloseDialog} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              Save Target
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Confirmation Modal for delete actions */}
      <ConfirmationDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={executeDelete}
        title="Delete Target Doctor Profile"
        message="Are you sure you want to delete this healthcare professional target profile from the database? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        severity="error"
      />

      {/* Snackbar notification alert */}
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

export default Doctors;
