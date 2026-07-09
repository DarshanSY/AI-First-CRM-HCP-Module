import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { getTheme } from './theme';

// Layouts
import MainLayout from './components/Layout/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Doctors from './pages/Doctors';
import Interactions from './pages/Interactions';
import Products from './pages/Products';
import Admin from './pages/Admin';
import LogInteraction from './pages/LogInteraction';
import AiAssistant from './pages/AiAssistant';
import Settings from './pages/Settings';
import { NotFound, Forbidden } from './pages/ErrorPages';

const App = () => {
  const { themeMode } = useSelector((state) => state.auth);
  const theme = getTheme(themeMode);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/403" element={<Forbidden />} />
          <Route path="/404" element={<NotFound />} />

          {/* Protected Main Layout Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="doctors" element={<Doctors />} />
            <Route path="interactions" element={<Interactions />} />
            <Route path="products" element={<Products />} />
            <Route path="log-interaction" element={<LogInteraction />} />
            <Route path="ai-assistant" element={<AiAssistant />} />
            <Route path="settings" element={<Settings />} />
            
            {/* Role restricted Admin routes */}
            <Route
              path="admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Admin />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Fallback routing */}
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
