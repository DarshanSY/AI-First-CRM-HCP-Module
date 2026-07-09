import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm, Controller } from 'react-hook-form';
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
  MenuItem,
  CircularProgress,
  Grid,
  Alert,
  Paper,
  Chip,
  IconButton,
  ButtonGroup,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Autocomplete,
  Snackbar,
} from '@mui/material';
import ConfirmationDialog from '../components/ConfirmationDialog';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import {
  Add as AddIcon,
  Timeline as TimelineIcon,
  TableRows as TableIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CalendarToday as DateIcon,
  ChatBubbleOutline as ChatIcon,
  LocalPharmacy as DrugIcon,
  LocationOn as LocIcon,
  People as PeopleIcon,
  Phone as PhoneIcon,
  Mail as EmailIcon,
  VideoCameraFront as VirtualIcon,
} from '@mui/icons-material';
import { fetchDoctors } from '../store/doctorSlice';
import axiosInstance from '../api/axiosInstance';

const Interactions = () => {
  const dispatch = useDispatch();
  const { list: doctors } = useSelector((state) => state.doctors);

  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // View mode: 'timeline' or 'table'
  const [viewMode, setViewMode] = useState('timeline');

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');

  // Dialog control
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Snackbar notifications & Confirmation modal states
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [interactionToDeleteId, setInteractionToDeleteId] = useState(null);

  const showToast = (message, severity = 'success') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };

  const productOptions = ['Cardioguard Forte', 'Vaxshield Pro', 'Neurorelax XR', 'Indigomed Vaccine', 'PulmoClear'];

  // Form hooks
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      doctor_id: '',
      interaction_type: 'in_person',
      summary: '',
      next_steps: '',
      products_discussed: [],
      interaction_date: new Date().toISOString().substring(0, 16),
    }
  });

  // Load targets
  const getMockDoctors = () => {
    return JSON.parse(localStorage.getItem('mock_doctors') || '[]');
  };

  const getMockInteractions = () => {
    return JSON.parse(localStorage.getItem('mock_interactions') || '[]');
  };

  const fetchInteractions = async () => {
    setLoading(true);
    setError(null);

    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');

    if (demoMode) {
      setTimeout(() => {
        setInteractions(getMockInteractions());
        setLoading(false);
      }, 500);
    } else {
      try {
        const response = await axiosInstance.get('/interactions/');
        setInteractions(response.data);
      } catch (err) {
        // Failover to local storage
        setInteractions(getMockInteractions());
        setError("Database is offline. Running on local mock data fallback.");
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    dispatch(fetchDoctors());
    fetchInteractions();
  }, [dispatch]);

  const handleOpenDialog = (item = null) => {
    if (item) {
      // Edit mode
      setEditingId(item.id);
      setValue('doctor_id', item.doctor_id);
      setValue('interaction_type', item.interaction_type);
      setValue('summary', item.summary);
      setValue('next_steps', item.next_steps || '');
      setValue('products_discussed', item.products_discussed || []);
      // Datetime formatting
      setValue('interaction_date', new Date(item.interaction_date).toISOString().substring(0, 16));
    } else {
      // Add mode
      setEditingId(null);
      reset({
        doctor_id: '',
        interaction_type: 'in_person',
        summary: '',
        next_steps: '',
        products_discussed: [],
        interaction_date: new Date().toISOString().substring(0, 16),
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingId(null);
  };

  const onSubmitInteraction = async (data) => {
    setLoading(true);
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    
    const payload = {
      ...data,
      products_discussed: data.products_discussed,
      interaction_date: new Date(data.interaction_date).toISOString(),
    };

    if (demoMode) {
      setTimeout(() => {
        const local = getMockInteractions();
        const activeDocs = doctors.length > 0 ? doctors : getMockDoctors();
        const matchingDoc = activeDocs.find(d => d.id === data.doctor_id);
        
        if (editingId) {
          // Update
          const index = local.findIndex(i => i.id === editingId);
          if (index !== -1) {
            local[index] = {
              ...local[index],
              ...payload,
              doctor: matchingDoc || { first_name: 'Unknown', last_name: 'Doctor' },
            };
          }
          showToast('[Demo Mode] Interaction log updated locally!');
        } else {
          // Create
          local.unshift({
            id: 'int-' + Math.random().toString(36).substring(2, 9),
            ...payload,
            doctor: matchingDoc || { first_name: 'Unknown', last_name: 'Doctor' },
            user: { full_name: 'Representative' },
            created_at: new Date().toISOString(),
          });
          showToast('[Demo Mode] Interaction log saved locally!');
        }
        localStorage.setItem('mock_interactions', JSON.stringify(local));
        setInteractions(local);
        setLoading(false);
        handleCloseDialog();
      }, 500);
    } else {
      // Actual server CRUD
      try {
        if (editingId) {
          await axiosInstance.put(`/interactions/${editingId}`, payload);
          showToast('Interaction log updated successfully!');
        } else {
          await axiosInstance.post('/interactions/', payload);
          showToast('Interaction log saved successfully!');
        }
        fetchInteractions();
        handleCloseDialog();
      } catch (err) {
        showToast("Failed to save interaction. Check database connection.", "error");
        setLoading(false);
      }
    }
  };

  const handleDeleteInteraction = (id) => {
    setInteractionToDeleteId(id);
    setDeleteConfirmOpen(true);
  };

  const executeDeleteInteraction = async () => {
    if (!interactionToDeleteId) return;
    const id = interactionToDeleteId;
    setLoading(true);
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');

    if (demoMode) {
      setTimeout(() => {
        const local = getMockInteractions().filter(i => i.id !== id);
        localStorage.setItem('mock_interactions', JSON.stringify(local));
        setInteractions(local);
        setLoading(false);
        showToast('[Demo Mode] Interaction log deleted locally!');
      }, 500);
    } else {
      try {
        await axiosInstance.delete(`/interactions/${id}`);
        showToast('Interaction log deleted successfully!');
        fetchInteractions();
      } catch (err) {
        showToast("Failed to delete interaction.", "error");
        setLoading(false);
      }
    }
  };

  // Get matching icons for meeting types
  const getInteractionIcon = (type) => {
    switch (type) {
      case 'in_person': return <PeopleIcon />;
      case 'virtual': return <VirtualIcon />;
      case 'phone': return <PhoneIcon />;
      case 'email': return <EmailIcon />;
      default: return <ChatIcon />;
    }
  };

  const getInteractionColor = (type) => {
    switch (type) {
      case 'in_person': return '#0070d2'; // Blue
      case 'virtual': return '#00a1e0';   // Light Blue
      case 'phone': return '#f59e0b';     // Amber
      case 'email': return '#64748b';     // Slate
      default: return '#1e293b';
    }
  };

  // Filtering Logic
  const filteredInteractions = interactions.filter((item) => {
    // 1. Search Query
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      item.summary.toLowerCase().includes(searchLower) ||
      (item.next_steps && item.next_steps.toLowerCase().includes(searchLower)) ||
      (item.doctor && `${item.doctor.first_name} ${item.doctor.last_name}`.toLowerCase().includes(searchLower));

    // 2. Doctor Filter
    const matchesDoctor = selectedDoctorId ? item.doctor_id === selectedDoctorId : true;

    // 3. Date Filter
    let matchesDate = true;
    if (selectedDate) {
      const selectedStr = new Date(selectedDate).toDateString();
      const itemStr = new Date(item.interaction_date).toDateString();
      matchesDate = selectedStr === itemStr;
    }

    return matchesSearch && matchesDoctor && matchesDate;
  });

  const activeDocs = doctors.length > 0 ? doctors : getMockDoctors();

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Header Panel */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight="800" gutterBottom>
            Interaction History
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Timeline and tabular reports of all clinical detailing meetings.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {/* Timeline vs Table Toggles */}
          <ButtonGroup variant="outlined" size="small">
            <Button 
              variant={viewMode === 'timeline' ? 'contained' : 'outlined'} 
              onClick={() => setViewMode('timeline')}
              startIcon={<TimelineIcon />}
            >
              Timeline
            </Button>
            <Button 
              variant={viewMode === 'table' ? 'contained' : 'outlined'} 
              onClick={() => setViewMode('table')}
              startIcon={<TableIcon />}
            >
              Table View
            </Button>
          </ButtonGroup>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Log Call
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 3, borderRadius: 1.5 }}>
          {error}
        </Alert>
      )}

      {/* Filter panel */}
      <Card sx={{ mb: 4 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Grid container spacing={2} alignItems="center">
            {/* Search */}
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                label="Search interactions..."
                variant="outlined"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            </Grid>

            {/* Doctor Filter */}
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                select
                size="small"
                label="Filter by Doctor"
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
              >
                <MenuItem value="">All Doctors / HCPs</MenuItem>
                {activeDocs.map((doc) => (
                  <MenuItem key={doc.id} value={doc.id}>
                    Dr. {doc.first_name} {doc.last_name} ({doc.specialty})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Date Filter */}
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Filter by Date"
                InputLabelProps={{ shrink: true }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Main Content Area */}
      {loading ? (
        <Box sx={{ width: '100%' }}>
          <SkeletonLoader variant={viewMode === 'timeline' ? 'list' : 'table'} count={4} />
        </Box>
      ) : filteredInteractions.length === 0 ? (
        <EmptyState
          icon={<TimelineIcon sx={{ fontSize: '3.5rem' }} />}
          title="No Interactions Found"
          description="There are no medical detailing meetings registered matching these filter terms. Clear search filters or click 'Log Call' to log one."
        />
      ) : viewMode === 'timeline' ? (
        /* TIMELINE VIEW (Veeva Chronological Style) */
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, pl: { xs: 2, sm: 4 }, position: 'relative' }}>
          {/* Vertical central bar */}
          <Box 
            sx={{ 
              position: 'absolute', 
              left: { xs: 24, sm: 40 }, 
              top: 10, 
              bottom: 10, 
              width: 3, 
              bgcolor: 'divider' 
            }} 
          />

          {filteredInteractions.map((item) => {
            const color = getInteractionColor(item.interaction_type);
            return (
              <Box key={item.id} sx={{ display: 'flex', gap: 3, position: 'relative' }}>
                {/* Timeline Icon Node */}
                <Avatar
                  sx={{
                    bgcolor: color,
                    width: 36,
                    height: 36,
                    zIndex: 2,
                    boxShadow: '0 0 0 4px ' + (theme => theme.palette.background.default),
                  }}
                >
                  {getInteractionIcon(item.interaction_type)}
                </Avatar>

                {/* Timeline Card */}
                <Card sx={{ flexGrow: 1 }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={4}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                          <Chip 
                            label={item.interaction_type.replace('_', ' ').toUpperCase()} 
                            size="small"
                            sx={{ alignSelf: 'flex-start', fontWeight: 'bold', bgcolor: color + '15', color: color }} 
                          />
                          <Typography variant="subtitle1" fontWeight="800">
                            Dr. {item.doctor?.first_name} {item.doctor?.last_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" fontWeight="700">
                            {item.doctor?.specialty}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: 'text.secondary', mt: 1 }}>
                            <DateIcon fontSize="small" />
                            <Typography variant="caption">
                              {new Date(item.interaction_date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>

                      <Grid item xs={12} sm={8}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, height: '100%', justifyContent: 'space-between' }}>
                          <Box>
                            <Typography variant="body1">
                              {item.summary}
                            </Typography>

                            {item.next_steps && (
                              <Box sx={{ mt: 1.5, p: 1.5, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)', borderLeft: '3px solid #0070d2', borderRadius: 1 }}>
                                <Typography variant="caption" fontWeight="bold" color="primary">ACTION ITEM</Typography>
                                <Typography variant="body2" color="text.secondary">{item.next_steps}</Typography>
                              </Box>
                            )}

                            {item.products_discussed && item.products_discussed.length > 0 && (
                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2, alignItems: 'center' }}>
                                <DrugIcon fontSize="small" color="disabled" />
                                {item.products_discussed.map((p, idx) => (
                                  <Chip key={idx} label={p} size="small" variant="outlined" />
                                ))}
                              </Box>
                            )}
                          </Box>

                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid', borderColor: 'divider', pt: 1.5, gap: 1 }}>
                            <IconButton color="primary" onClick={() => handleOpenDialog(item)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton color="error" onClick={() => handleDeleteInteraction(item.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </Box>
            );
          })}
        </Box>
      ) : (
        /* TABLE VIEW (Standard tabular report format) */
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
          <Table>
            <TableHead sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }}>
              <TableRow>
                <TableCell style={{ fontWeight: '700' }}>Doctor</TableCell>
                <TableCell style={{ fontWeight: '700' }}>Type</TableCell>
                <TableCell style={{ fontWeight: '700' }}>Date & Time</TableCell>
                <TableCell style={{ fontWeight: '700' }}>Summary</TableCell>
                <TableCell style={{ fontWeight: '700' }}>Products</TableCell>
                <TableCell style={{ fontWeight: '700' }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredInteractions.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    Dr. {item.doctor?.first_name} {item.doctor?.last_name}
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={item.interaction_type.replace('_', ' ').toUpperCase()} 
                      size="small" 
                      color="primary"
                      variant="outlined" 
                    />
                  </TableCell>
                  <TableCell>
                    {new Date(item.interaction_date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{item.summary}</Typography>
                    {item.next_steps && (
                      <Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 0.5 }}>
                        Next: {item.next_steps}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {item.products_discussed?.join(', ') || 'N/A'}
                  </TableCell>
                  <TableCell align="right">
                    <Box display="flex" justifyContent="flex-end" gap={0.5}>
                      <IconButton color="primary" onClick={() => handleOpenDialog(item)} size="small">
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton color="error" onClick={() => handleDeleteInteraction(item.id)} size="small">
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Log Call Modal Dialog (used for Add and Edit) */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold' }}>
          {editingId ? 'Edit Detailing Interaction' : 'Log Target Interaction'}
        </DialogTitle>
        <form onSubmit={handleSubmit(onSubmitInteraction)}>
          <DialogContent dividers sx={{ p: 3 }}>
            <Grid container spacing={2.5}>
              {/* Doctor */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  select
                  size="small"
                  label="Select Doctor / HCP"
                  {...register('doctor_id', { required: 'Please select a doctor' })}
                  error={Boolean(errors.doctor_id)}
                  helperText={errors.doctor_id?.message}
                >
                  {activeDocs.map((doc) => (
                    <MenuItem key={doc.id} value={doc.id}>
                      Dr. {doc.first_name} {doc.last_name} ({doc.specialty})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              {/* Type */}
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  size="small"
                  label="Interaction Type"
                  {...register('interaction_type')}
                >
                  <MenuItem value="in_person">In Person Meeting</MenuItem>
                  <MenuItem value="virtual">Virtual Call</MenuItem>
                  <MenuItem value="phone">Phone Call</MenuItem>
                  <MenuItem value="email">Email Followup</MenuItem>
                </TextField>
              </Grid>

              {/* Date */}
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  type="datetime-local"
                  label="Date & Time"
                  InputLabelProps={{ shrink: true }}
                  {...register('interaction_date', { required: 'Date is required' })}
                  error={Boolean(errors.interaction_date)}
                  helperText={errors.interaction_date?.message}
                />
              </Grid>

              {/* Summary */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  size="small"
                  label="Discussion Summary"
                  {...register('summary', { required: 'Summary is required' })}
                  error={Boolean(errors.summary)}
                  helperText={errors.summary?.message}
                />
              </Grid>

              {/* Next Steps */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  label="Action Items / Next Steps"
                  placeholder="e.g. deliver files, schedule meeting"
                  {...register('next_steps')}
                />
              </Grid>

              {/* Products Discussed */}
              <Grid item xs={12}>
                <Controller
                  name="products_discussed"
                  control={control}
                  render={({ field: { value, onChange } }) => (
                    <Autocomplete
                      multiple
                      size="small"
                      options={productOptions}
                      value={value}
                      onChange={(e, newVal) => onChange(newVal)}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Products Discussed"
                          placeholder="Select products"
                        />
                      )}
                      renderTags={(tagValue, getTagProps) =>
                        tagValue.map((option, index) => (
                          <Chip label={option} size="small" color="primary" {...getTagProps({ index })} />
                        ))
                      }
                    />
                  )}
                />
              </Grid>
            </Grid>
          </DialogContent>
          
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={handleCloseDialog} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              Save Log
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Confirmation Modal Dialog for delete actions */}
      <ConfirmationDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={executeDeleteInteraction}
        title="Delete Interaction Log"
        message="Are you sure you want to delete this medical detailing call log? This will remove all action items and products discussed list. This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        severity="error"
      />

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

export default Interactions;
