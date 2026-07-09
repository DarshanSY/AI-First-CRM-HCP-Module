import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  FormControlLabel,
  Switch,
  Divider,
  Avatar,
  Chip,
  Alert,
  RadioGroup,
  Radio,
  Paper,
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Person as PersonIcon,
  Palette as PaletteIcon,
  Dns as DnsIcon,
  CloudQueue as CloudQueueIcon,
} from '@mui/icons-material';
import { toggleThemeMode } from '../store/authSlice';

const Settings = () => {
  const dispatch = useDispatch();
  const { user, themeMode } = useSelector((state) => state.auth);
  
  // Settings state
  const [demoMode, setDemoMode] = useState(
    localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token')
  );
  const [apiUrl, setApiUrl] = useState(localStorage.getItem('api_url') || 'http://localhost:8000/api/v1');
  const [profileName, setProfileName] = useState(user?.full_name || 'Darshan');
  const [profileEmail, setProfileEmail] = useState(user?.email || 'darshan@hcp.com');
  const [profileTerritory, setProfileTerritory] = useState(localStorage.getItem('user_territory') || 'Mid-Atlantic Area');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSaveSettings = () => {
    localStorage.setItem('offline_demo_mode', demoMode ? 'true' : 'false');
    localStorage.setItem('api_url', apiUrl);
    localStorage.setItem('user_territory', profileTerritory);
    
    // Save to local user object if exists
    if (user) {
      const updatedUser = { ...user, full_name: profileName, email: profileEmail };
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
    
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleThemeChange = () => {
    dispatch(toggleThemeMode());
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="800" gutterBottom>
          CRM Settings
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Configure profile details, theme settings, API endpoints, and mock features.
        </Typography>
      </Box>

      {saveSuccess && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: 1.5 }}>
          Settings saved successfully!
        </Alert>
      )}

      <Grid container spacing={3.5}>
        {/* Profile Details Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <PersonIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="700">Representative Profile</Typography>
                <Typography variant="caption" color="text.secondary">Your profile info inside the CRM</Typography>
              </Box>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Avatar 
                  sx={{ width: 64, height: 64, fontSize: '1.5rem', fontWeight: 'bold', bgcolor: 'secondary.main' }}
                >
                  {profileName.substring(0, 2).toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" fontWeight="700">{profileName}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                    <Chip label={user?.role === 'admin' ? 'Admin' : 'Medical Sales Rep'} size="small" color="primary" />
                    <Chip label={profileTerritory} size="small" variant="outlined" />
                  </Box>
                </Box>
              </Box>

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Full Name"
                    size="small"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Email Address"
                    size="small"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Assigned Territory / Region"
                    size="small"
                    value={profileTerritory}
                    onChange={(e) => setProfileTerritory(e.target.value)}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Theme customization card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <PaletteIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="700">Display Theme & Customization</Typography>
                <Typography variant="caption" color="text.secondary">Tailor user interface aesthetics</Typography>
              </Box>
            </Box>
            
            <CardContent sx={{ p: 3, flexGrow: 1 }}>
              <Typography variant="subtitle2" fontWeight="700" sx={{ mb: 2 }}>Select Color Scheme Mode</Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Paper
                    onClick={() => themeMode === 'dark' && handleThemeChange()}
                    sx={{
                      p: 2,
                      border: '2px solid',
                      borderColor: themeMode === 'light' ? 'primary.main' : 'divider',
                      borderRadius: 1.5,
                      cursor: 'pointer',
                      textAlign: 'center',
                      bgcolor: '#ffffff',
                      color: '#1e293b',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight="bold">Light Mode</Typography>
                    <Typography variant="caption" color="text.secondary">Modern White</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6}>
                  <Paper
                    onClick={() => themeMode === 'light' && handleThemeChange()}
                    sx={{
                      p: 2,
                      border: '2px solid',
                      borderColor: themeMode === 'dark' ? 'primary.main' : 'divider',
                      borderRadius: 1.5,
                      cursor: 'pointer',
                      textAlign: 'center',
                      bgcolor: '#111c32',
                      color: '#f1f5f9',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight="bold">Dark Mode</Typography>
                    <Typography variant="caption" color="text.secondary">Deep Blue Navy</Typography>
                  </Paper>
                </Grid>
              </Grid>
              
              <Divider sx={{ my: 3 }} />
              
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="subtitle2" fontWeight="700">Enable Animations</Typography>
                  <Typography variant="caption" color="text.secondary">Micro-transitions and form glows</Typography>
                </Box>
                <Switch defaultChecked color="primary" />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Connection & Offline Demo Card */}
        <Grid item xs={12}>
          <Card>
            <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <DnsIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="700">Database Connection & Simulation Mode</Typography>
                <Typography variant="caption" color="text.secondary">Control CRM server settings</Typography>
              </Box>
            </Box>
            
            <CardContent sx={{ p: 3 }}>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" fontWeight="700" gutterBottom>API Endpoint URL</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    sx={{ mb: 2 }}
                    placeholder="http://localhost:8000/api/v1"
                  />
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CloudQueueIcon color="success" fontSize="small" />
                    <Typography variant="caption" color="success.main" fontWeight="bold">
                      Active: {apiUrl}
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Box sx={{ p: 2, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)', borderRadius: 1.5, border: '1px dashed', borderColor: 'divider' }}>
                    <FormControlLabel
                      control={
                        <Switch 
                          checked={demoMode} 
                          onChange={(e) => setDemoMode(e.target.checked)} 
                          color="primary" 
                        />
                      }
                      label={<Typography variant="subtitle2" fontWeight="700">Force Local Demo Mode (Mock Data)</Typography>}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      When checked, the CRM bypasses network operations and runs fully on local state. This is perfect for offline demonstrations of AI form-filling, DataGrid operations, and meeting logs.
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
              
              <Divider sx={{ my: 3 }} />
              
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button variant="outlined" color="inherit">
                  Reset Defaults
                </Button>
                <Button variant="contained" onClick={handleSaveSettings}>
                  Save Settings Configuration
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Settings;
