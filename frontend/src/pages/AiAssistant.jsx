import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Avatar,
  Paper,
  Divider,
  Chip,
  IconButton,
  CircularProgress,
  List,
  ListItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  SmartToy as RobotIcon,
  Send as SendIcon,
  HelpOutline as HelpIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  MedicalInformation as MedIcon,
  CheckCircle as DoneIcon,
} from '@mui/icons-material';
import axiosInstance from '../api/axiosInstance';

const AiAssistant = () => {
  const { user } = useSelector((state) => state.auth);
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: `Hello ${user?.full_name || 'Representative'}! I am your clinical CRM Co-Pilot. Ask me about doctors, summaries of interactions, or tips.`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  const suggestedPrompts = [
    "Find Cardiology doctors in the area",
    "List doctors in Oncology specialty",
    "Summarize meetings about Vaxshield Pro",
    "Draft a follow-up action plan",
  ];

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (textToSend) => {
    const queryText = textToSend || input;
    if (!queryText.trim()) return;

    if (!textToSend) {
      setInput('');
    }

    // Add user message
    const userMsg = {
      sender: 'user',
      text: queryText,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    // Check offline demo mode setting
    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');

    if (demoMode) {
      // Simulate intelligent answer based on localStorage CRM state
      setTimeout(() => {
        const queryLower = queryText.toLowerCase();
        let responseObj = { text: "" };

        const localDocs = JSON.parse(localStorage.getItem('mock_doctors') || '[]');
        const localInteractions = JSON.parse(localStorage.getItem('mock_interactions') || '[]');

        if (queryLower.includes('cardio') || (queryLower.includes('doctor') && queryLower.includes('cardiology'))) {
          const cardios = localDocs.filter(d => d.specialty?.toLowerCase().includes('cardio'));
          if (cardios.length > 0) {
            responseObj.text = `Here are the Cardiology specialists I found in your target database:`;
            responseObj.type = 'doctor_table';
            responseObj.data = cardios;
          } else {
            responseObj.text = `I searched for Cardiology specialists in the local database but couldn't find any. You can add them under the Doctors tab.`;
          }
        } else if (queryLower.includes('onco') || (queryLower.includes('doctor') && queryLower.includes('oncology'))) {
          const oncos = localDocs.filter(d => d.specialty?.toLowerCase().includes('onco'));
          if (oncos.length > 0) {
            responseObj.text = `I found the following Oncology specialists registered:`;
            responseObj.type = 'doctor_table';
            responseObj.data = oncos;
          } else {
            responseObj.text = `I couldn't find any Oncology specialists in the database. You can register new HCPs easily under the Doctors section.`;
          }
        } else if (queryLower.includes('summarize') || queryLower.includes('meeting') || queryLower.includes('interaction')) {
          if (localInteractions.length > 0) {
            const count = localInteractions.length;
            const inPerson = localInteractions.filter(i => i.interaction_type === 'in_person').length;
            const virtual = localInteractions.filter(i => i.interaction_type === 'virtual').length;
            
            responseObj.text = `Here is a summary of your interactions:\n- **Total Meetings Logged**: ${count}\n- **In-Person**: ${inPerson}\n- **Virtual**: ${virtual}\n\n**Key takeaways**: Most doctors expressed positive feedback. Product Vaxshield Pro had high engagement. Action items are primarily set for next week follow-ups.`;
          } else {
            responseObj.text = `No interactions have been logged yet. To get started, log a new call or meeting in the "Log Interaction" tab.`;
          }
        } else if (queryLower.includes('vaxshield') || queryLower.includes('vaccine') || queryLower.includes('product')) {
          responseObj.text = `Regarding Vaxshield Pro: Clinical data suggests an efficacy rate of 94.2% in preventing respiratory viral infections in adults over 65. The feedback from Dr. Sarah Connor was positive; she requested additional trial data on stability.`;
        } else if (queryLower.includes('draft') || queryLower.includes('email') || queryLower.includes('follow-up')) {
          responseObj.text = `Here is a drafted follow-up email for your physician:\n\n**Subject**: Clinical trial updates regarding Vaxshield Pro / Follow-up\n\n*Dear Doctor,*\n\n*Thank you for taking the time to meet with me today at the Hospital. As promised, I have attached the detailed Phase 3 efficacy reports and safety profiles for Vaxshield Pro. Please let me know if you would like me to schedule a scientific liaison discussion for your department next month.*\n\n*Best regards,*\n*${user?.full_name || 'Representative'}*`;
        } else {
          responseObj.text = `I've analyzed your request: "${queryText}". As a clinical AI-First CRM companion, I can help you retrieve doctors, count pending items, or draft notes. Try typing 'show cardio doctors' or 'summarize interactions'.`;
        }

        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            text: responseObj.text,
            type: responseObj.type,
            data: responseObj.data,
            timestamp: new Date(),
          },
        ]);
        setIsLoading(false);
      }, 1000);
    } else {
      // Query actual LangGraph CRM Agent Backend
      try {
        const response = await axiosInstance.post('/ai/query', { query: queryText });
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            text: response.data.response,
            timestamp: new Date(),
          },
        ]);
      } catch (error) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            text: 'I ran into a network error while connecting to the LangGraph AI service. Please make sure the backend server is running, or toggle "Offline Demo Mode" in the Settings tab.',
            timestamp: new Date(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        sender: 'ai',
        text: 'Chat history cleared. Ask me anything about doctors, meetings, or pharmaceutical targets.',
        timestamp: new Date(),
      },
    ]);
  };

  return (
    <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
      {/* Header Banner */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight="800" gutterBottom>
            AI Copilot
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Query CRM data, draft email follow-ups, and get instant summaries using clinical assistant intelligence.
          </Typography>
        </Box>
        <IconButton color="error" onClick={handleClearChat} title="Clear Chat History">
          <DeleteIcon />
        </IconButton>
      </Box>

      {/* Main Chat Layout Container */}
      <Card sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Chat Conversation Area */}
        <Box sx={{ flexGrow: 1, p: 3, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {messages.map((msg, idx) => (
            <Box
              key={idx}
              sx={{
                alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                display: 'flex',
                gap: 1.5,
                flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row',
              }}
            >
              <Avatar
                sx={{
                  bgcolor: msg.sender === 'user' ? 'primary.main' : 'secondary.main',
                  width: 36,
                  height: 36,
                }}
              >
                {msg.sender === 'user' ? 'U' : <RobotIcon fontSize="small" />}
              </Avatar>
              <Box>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: msg.sender === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                    bgcolor: msg.sender === 'user' ? 'primary.main' : 'background.default',
                    color: msg.sender === 'user' ? '#fff' : 'text.primary',
                    border: msg.sender === 'user' ? 'none' : '1px solid',
                    borderColor: 'divider',
                    whiteSpace: 'pre-line',
                  }}
                >
                  <Typography variant="body2">{msg.text}</Typography>
                  
                  {/* Custom Rich Elements Render inside Chat bubbles */}
                  {msg.type === 'doctor_table' && msg.data && (
                    <TableContainer component={Paper} variant="outlined" sx={{ mt: 2, maxHeight: 200, maxWidth: 550 }}>
                      <Table size="small" stickyHeader>
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Name</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Specialty</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}>Hospital</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {msg.data.map((doc) => (
                            <TableRow key={doc.id || doc.email}>
                              <TableCell sx={{ fontSize: '0.725rem' }}>Dr. {doc.first_name} {doc.last_name}</TableCell>
                              <TableCell sx={{ fontSize: '0.725rem' }}><Chip label={doc.specialty} size="small" color="primary" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} /></TableCell>
                              <TableCell sx={{ fontSize: '0.725rem' }}>{doc.hospital_affiliation || 'Clinic'}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Paper>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, textAlign: msg.sender === 'user' ? 'right' : 'left' }}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Typography>
              </Box>
            </Box>
          ))}

          {/* Chat Loading indicator */}
          {isLoading && (
            <Box sx={{ display: 'flex', gap: 1.5, alignSelf: 'flex-start' }}>
              <Avatar sx={{ bgcolor: 'secondary.main', width: 36, height: 36 }}>
                <RobotIcon fontSize="small" />
              </Avatar>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '12px 12px 12px 2px',
                  bgcolor: 'background.default',
                  border: '1px solid',
                  borderColor: 'divider',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                }}
              >
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">
                  Copilot is writing message...
                </Typography>
              </Paper>
            </Box>
          )}
        </Box>

        <Divider />

        {/* Suggested Prompts Area */}
        <Box sx={{ p: 2, display: 'flex', gap: 1, flexWrap: 'wrap', bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)' }}>
          {suggestedPrompts.map((prompt, idx) => (
            <Chip
              key={idx}
              label={prompt}
              onClick={() => handleSend(prompt)}
              variant="outlined"
              size="small"
              icon={<HelpIcon style={{ fontSize: 14 }} />}
              sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'primary.light', color: 'white' } }}
            />
          ))}
        </Box>

        <Divider />

        {/* Chat Input controls */}
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          sx={{ p: 2, display: 'flex', gap: 1.5, alignItems: 'center' }}
        >
          <TextField
            fullWidth
            placeholder="Type your question for the AI-CRM copilot..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            size="small"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
              },
            }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={isLoading || !input.trim()}
            endIcon={<SendIcon />}
            sx={{ px: 3, borderRadius: 2 }}
          >
            Send
          </Button>
        </Box>
      </Card>
    </Box>
  );
};

export default AiAssistant;
