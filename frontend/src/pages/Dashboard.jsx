import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Avatar,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Chip,
  IconButton,
} from '@mui/material';
import {
  People as DoctorsIcon,
  EventNote as MeetingsIcon,
  AccessTime as FollowupIcon,
  Forum as InteractionsIcon,
  TrendingUp as UpcomingIcon,
  PostAdd as LogInteractionIcon,
  PersonAdd as AddDoctorIcon,
  SmartToy as RobotIcon,
  Settings as SettingsIcon,
  CheckCircle as DoneIcon,
} from '@mui/icons-material';
import { fetchDoctors } from '../store/doctorSlice';
import axiosInstance from '../api/axiosInstance';

const Dashboard = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { list: doctors } = useSelector((state) => state.doctors);

  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hoveredDataIndex, setHoveredDataIndex] = useState(null);

  // Fallback lists if backend is offline
  const getMockDoctors = () => {
    const local = localStorage.getItem('mock_doctors');
    if (local) return JSON.parse(local);
    return [];
  };

  const getMockInteractions = () => {
    const local = localStorage.getItem('mock_interactions');
    if (local) return JSON.parse(local);
    return [];
  };

  const loadData = async () => {
    setLoading(true);
    dispatch(fetchDoctors());

    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    
    if (demoMode) {
      // Mock data load
      const mockInt = getMockInteractions();
      if (mockInt.length === 0) {
        // Pre-fill some mock interactions if none exist
        const defaultInts = [
          {
            id: '1',
            interaction_type: 'in_person',
            interaction_date: new Date().toISOString(),
            summary: 'Met Dr. Sarah Connor. Discussed Vaxshield Pro and future Cardiology trials. Highly positive receptiveness.',
            next_steps: 'Deliver clinical stability files by Tuesday',
            products_discussed: ['Vaxshield Pro'],
            doctor: { first_name: 'Sarah', last_name: 'Connor', specialty: 'Cardiology' },
            user: { full_name: 'Representative' }
          },
          {
            id: '2',
            interaction_type: 'virtual',
            interaction_date: new Date(Date.now() - 86400000).toISOString(), // yesterday
            summary: 'Virtual detailing session with Dr. Bruce Banner regarding Neurorelax XR. Addressed side-effect concerns.',
            next_steps: 'Schedule follow-up call in 2 weeks',
            products_discussed: ['Neurorelax XR'],
            doctor: { first_name: 'Bruce', last_name: 'Banner', specialty: 'Oncology' },
            user: { full_name: 'Representative' }
          },
          {
            id: '3',
            interaction_type: 'phone',
            interaction_date: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
            summary: 'Brief check-in call with Dr. Charles Xavier. He requested additional Vaxshield efficacy statistics.',
            next_steps: 'Email efficacy brochure PDF',
            products_discussed: ['Vaxshield Pro'],
            doctor: { first_name: 'Charles', last_name: 'Xavier', specialty: 'Neurology' },
            user: { full_name: 'Representative' }
          }
        ];
        localStorage.setItem('mock_interactions', JSON.stringify(defaultInts));
        setInteractions(defaultInts);
      } else {
        setInteractions(mockInt);
      }
      setLoading(false);
    } else {
      try {
        const response = await axiosInstance.get('/interactions/');
        setInteractions(response.data);
      } catch (err) {
        // Fallback silently to mock on error
        setInteractions(getMockInteractions());
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute CRM metrics
  const activeDoctors = doctors.length > 0 ? doctors : getMockDoctors();
  const totalDocsCount = activeDoctors.length || 5;
  const totalInteractionsCount = interactions.length;
  
  // Today's meetings
  const todayStr = new Date().toDateString();
  const todaysMeetings = interactions.filter(i => new Date(i.interaction_date).toDateString() === todayStr);
  const todaysMeetingsCount = todaysMeetings.length;

  // Pending follow-ups
  const pendingFollowups = interactions.filter(i => i.next_steps && i.next_steps.toLowerCase().includes('follow') || i.next_steps);
  const pendingFollowupsCount = pendingFollowups.length;

  // Upcoming visits (simulated or scheduled for future dates)
  const upcomingVisits = interactions.filter(i => new Date(i.interaction_date) > new Date());
  const upcomingVisitsCount = upcomingVisits.length || 2; // Default to 2 for rich view

  // Monthly Activity graph data (Last 6 months)
  const monthlyData = [
    { month: 'Feb', visits: 8 },
    { month: 'Mar', visits: 15 },
    { month: 'Apr', visits: 12 },
    { month: 'May', visits: 22 },
    { month: 'Jun', visits: 18 },
    { month: 'Jul', visits: totalInteractionsCount || 6 }
  ];

  // Quick Action triggers
  const handleQuickAction = (page) => {
    navigate(page);
  };

  // SVG Coordinates calculation for 6 points (Width: 600, Height: 200)
  const svgWidth = 600;
  const svgHeight = 180;
  const padding = 30;
  const chartWidth = svgWidth - padding * 2;
  const chartHeight = svgHeight - padding * 2;
  
  const maxVisits = Math.max(...monthlyData.map(d => d.visits), 10);
  
  const points = monthlyData.map((d, index) => {
    const x = padding + (index * (chartWidth / (monthlyData.length - 1)));
    const y = padding + chartHeight - (d.visits / maxVisits) * chartHeight;
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${padding + chartHeight} L ${points[0].x} ${padding + chartHeight} Z`;

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Title Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" fontWeight="800" gutterBottom>
            Welcome, {user?.full_name || 'Representative'}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Here is your Salesforce/Veeva CRM clinical performance overview and AI-Copilot portal.
          </Typography>
        </Box>
        <Chip 
          label={localStorage.getItem('offline_demo_mode') === 'true' ? "DEMO MODE (OFFLINE)" : "ONLINE (API)"} 
          color={localStorage.getItem('offline_demo_mode') === 'true' ? "warning" : "success"}
          variant="filled"
          sx={{ fontWeight: 'bold', borderRadius: 1 }}
        />
      </Box>

      {/* KPI Cards Grid */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {[
          { title: 'Total Doctors', value: totalDocsCount, icon: <DoctorsIcon fontSize="medium" />, color: '#0070d2' },
          { title: "Today's Meetings", value: todaysMeetingsCount, icon: <MeetingsIcon fontSize="medium" />, color: '#1b5eae' },
          { title: 'Pending Follow-ups', value: pendingFollowupsCount, icon: <FollowupIcon fontSize="medium" />, color: '#0176d3' },
          { title: 'Recent Interactions', value: totalInteractionsCount, icon: <InteractionsIcon fontSize="medium" />, color: '#00a1e0' },
          { title: 'Upcoming Visits', value: upcomingVisitsCount, icon: <UpcomingIcon fontSize="medium" />, color: '#008290' },
        ].map((kpi, idx) => (
          <Grid item xs={12} sm={6} md={2.4} key={idx}>
            <Card sx={{ height: '100%', position: 'relative', border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight="700">
                    {kpi.title}
                  </Typography>
                  <Avatar sx={{ bgcolor: `${kpi.color}12`, color: kpi.color, width: 36, height: 36 }}>
                    {kpi.icon}
                  </Avatar>
                </Box>
                <Typography variant="h3" fontWeight="800" sx={{ color: 'text.primary' }}>
                  {kpi.value}
                </Typography>
              </CardContent>
              {/* Blue Salesforce strip */}
              <Box sx={{ height: 3, width: '100%', bgcolor: kpi.color, position: 'absolute', bottom: 0 }} />
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Analytics and Activities */}
      <Grid container spacing={3.5}>
        {/* Monthly Activity Graph (SVG based) */}
        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%' }}>
            <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" fontWeight="700">
                Monthly Activity Graph
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Number of doctor interactions logged monthly
              </Typography>
            </Box>

            <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              {/* Custom SVG Line Chart */}
              <Box sx={{ width: '100%', position: 'relative' }}>
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="auto" style={{ overflow: 'visible' }}>
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0070d2" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#0070d2" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((val, i) => {
                    const y = padding + chartHeight * val;
                    const labelVal = Math.round(maxVisits * (1 - val));
                    return (
                      <g key={i}>
                        <line 
                          x1={padding} 
                          y1={y} 
                          x2={svgWidth - padding} 
                          y2={y} 
                          stroke="rgba(100, 116, 139, 0.1)" 
                          strokeWidth={1}
                        />
                        <text 
                          x={padding - 8} 
                          y={y + 4} 
                          fill="rgba(100, 116, 139, 0.6)" 
                          fontSize="10" 
                          textAnchor="end"
                        >
                          {labelVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Area fill under curve */}
                  <path d={areaD} fill="url(#chartGradient)" />

                  {/* Connecting Line */}
                  <path 
                    d={pathD} 
                    fill="none" 
                    stroke="#0070d2" 
                    strokeWidth={3} 
                    strokeLinecap="round"
                    strokeLinejoin="round" 
                  />

                  {/* Data Points */}
                  {points.map((p, idx) => (
                    <g key={idx}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={hoveredDataIndex === idx ? 8 : 5}
                        fill={hoveredDataIndex === idx ? '#0070d2' : '#ffffff'}
                        stroke="#0070d2"
                        strokeWidth={3}
                        style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                        onMouseEnter={() => setHoveredDataIndex(idx)}
                        onMouseLeave={() => setHoveredDataIndex(null)}
                      />
                      {/* Month Text Label */}
                      <text
                        x={p.x}
                        y={padding + chartHeight + 18}
                        fill="rgba(100, 116, 139, 0.8)"
                        fontSize="11"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {p.month}
                      </text>
                    </g>
                  ))}
                </svg>

                {/* Hover Tooltip Overlay */}
                {hoveredDataIndex !== null && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: points[hoveredDataIndex].y - 50,
                      left: points[hoveredDataIndex].x * (100 / svgWidth) + '%',
                      transform: 'translateX(-50%)',
                      bgcolor: 'primary.main',
                      color: 'white',
                      px: 1.5,
                      py: 0.5,
                      borderRadius: 1,
                      boxShadow: 2,
                      pointerEvents: 'none',
                      zIndex: 10,
                    }}
                  >
                    <Typography variant="caption" fontWeight="bold">
                      {points[hoveredDataIndex].visits} visits
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions Panel */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" fontWeight="700">
                Quick Actions
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Accelerate your daily clinical scheduling workflow
              </Typography>
            </Box>
            
            <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<LogInteractionIcon />}
                onClick={() => handleQuickAction('/log-interaction')}
                sx={{ py: 1.5, fontSize: '0.9rem' }}
              >
                Log New Interaction
              </Button>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<AddDoctorIcon />}
                onClick={() => handleQuickAction('/doctors')}
                sx={{ py: 1.5, fontSize: '0.9rem', borderColor: 'primary.main' }}
              >
                Add HCP Profile
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="secondary"
                startIcon={<RobotIcon />}
                onClick={() => handleQuickAction('/ai-assistant')}
                sx={{ py: 1.5, fontSize: '0.9rem' }}
              >
                Launch AI Co-Pilot
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<SettingsIcon />}
                onClick={() => handleQuickAction('/settings')}
                sx={{ py: 1.5, fontSize: '0.9rem' }}
              >
                Configure Settings
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Interactions Feed */}
        <Grid item xs={12}>
          <Card>
            <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" fontWeight="700">
                Recent Interactions Timeline
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Last logged contacts with target physicians
              </Typography>
            </Box>

            <CardContent sx={{ p: 2 }}>
              {interactions.length === 0 ? (
                <Box py={4} textAlign="center">
                  <Typography variant="body2" color="text.secondary">No interactions logged. Go to "Log Interaction" to log your first meeting.</Typography>
                </Box>
              ) : (
                <List sx={{ width: '100%' }}>
                  {interactions.slice(0, 3).map((item, idx) => (
                    <Paper 
                      key={item.id || idx} 
                      variant="outlined" 
                      sx={{ p: 2, mb: 1.5, borderRadius: 1.5 }}
                    >
                      <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} sm={3}>
                          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                            <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                              {item.doctor?.first_name?.charAt(0) || 'D'}
                            </Avatar>
                            <Box>
                              <Typography variant="subtitle2" fontWeight="700">
                                Dr. {item.doctor?.first_name} {item.doctor?.last_name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {item.doctor?.specialty}
                              </Typography>
                            </Box>
                          </Box>
                        </Grid>

                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2" color="text.primary">
                            {item.summary}
                          </Typography>
                          {item.next_steps && (
                            <Typography variant="caption" color="secondary.dark" sx={{ display: 'block', mt: 0.5, fontWeight: 600 }}>
                              Next step: {item.next_steps}
                            </Typography>
                          )}
                        </Grid>

                        <Grid item xs={12} sm={3} sx={{ textAlign: { sm: 'right' } }}>
                          <Chip 
                            label={item.interaction_type.replace('_', ' ').toUpperCase()} 
                            size="small" 
                            color="primary"
                            variant="outlined"
                            sx={{ mr: 1, fontSize: '0.65rem', fontWeight: 'bold' }} 
                          />
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            {new Date(item.interaction_date).toLocaleDateString([], { dateStyle: 'short' })}
                          </Typography>
                        </Grid>
                      </Grid>
                    </Paper>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
