import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  History as HistoryIcon,
  PostAdd as LogIcon,
  SmartToy as CopilotIcon,
  Settings as SettingsIcon,
  Shield as AdminIcon
} from '@mui/icons-material';

const DRAWER_WIDTH = 260;

const Sidebar = ({ mobileOpen, handleDrawerToggle }) => {
  const { user } = useSelector((state) => state.auth);

  const getNavLinks = () => {
    const links = [
      { text: 'Dashboard', path: '/', icon: <DashboardIcon /> },
      { text: 'Doctors', path: '/doctors', icon: <PeopleIcon /> },
      { text: 'Interaction History', path: '/interactions', icon: <HistoryIcon /> },
      { text: 'Log Interaction', path: '/log-interaction', icon: <LogIcon /> },
      { text: 'AI Assistant', path: '/ai-assistant', icon: <CopilotIcon /> },
      { text: 'Settings', path: '/settings', icon: <SettingsIcon /> },
    ];

    if (user?.role === 'admin') {
      links.push({
        text: 'Admin Portal',
        path: '/admin',
        icon: <AdminIcon />,
      });
    }

    return links;
  };

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper' }}>
      <Box sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: 1.5,
            background: 'linear-gradient(135deg, #0084ff 0%, #0070d2 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            color: '#fff',
            fontSize: '1.1rem',
          }}
        >
          V
        </Box>
        <Typography variant="h6" fontWeight="800" sx={{ background: 'linear-gradient(135deg, #0084ff 0%, #0070d2 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Veeva CRM AI
        </Typography>
      </Box>
      <Divider />
      <List sx={{ px: 2, py: 3, flexGrow: 1 }}>
        {getNavLinks().map((link) => (
          <ListItem key={link.text} disablePadding sx={{ mb: 1 }}>
            <ListItemButton
              component={NavLink}
              to={link.path}
              end={link.path === '/'}
              onClick={handleDrawerToggle}
              sx={{
                borderRadius: 1,
                py: 1,
                color: 'text.secondary',
                '&.active': {
                  color: 'primary.main',
                  bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(0, 112, 210, 0.15)' : 'rgba(0, 112, 210, 0.08)',
                  borderLeft: '4px solid #0070d2',
                  '& .MuiListItemIcon-root': {
                    color: 'primary.main',
                  },
                },
                '&:hover': {
                  bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)',
                }
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary', transition: 'color 0.2s' }}>
                {link.icon}
              </ListItemIcon>
              <ListItemText 
                primary={link.text} 
                primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 600 }} 
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      
      <Box sx={{ p: 2 }}>
        <Divider sx={{ mb: 2 }} />
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 2, pb: 2, fontWeight: 500 }}>
          Logged in as: <span style={{ fontWeight: 700 }}>{user?.role === 'admin' ? 'Admin' : 'Sales Rep'}</span>
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box
      component="nav"
      sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}
    >
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }} // Better open performance on mobile
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, borderRight: '1px solid', borderColor: 'divider' },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Desktop Drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, borderRight: '1px solid', borderColor: 'divider' },
        }}
        open
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
};

export default Sidebar;
export { DRAWER_WIDTH };
