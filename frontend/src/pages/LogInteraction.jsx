import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm, Controller } from 'react-hook-form';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  TextField,
  Button,
  MenuItem,
  Avatar,
  Chip,
  Paper,
  Divider,
  CircularProgress,
  IconButton,
  Alert,
  Autocomplete,
  Select,
  InputLabel,
  FormControl,
} from '@mui/material';
import {
  SmartToy as RobotIcon,
  Send as SendIcon,
  CheckCircle as DoneIcon,
  AutoAwesome as SparkIcon,
  RestorePage as ResetIcon,
  MedicalInformation as MedIcon,
  Timeline as TimelineIcon,
} from '@mui/icons-material';
import { fetchDoctors } from '../store/doctorSlice';
import axiosInstance from '../api/axiosInstance';

const LogInteraction = () => {
  const dispatch = useDispatch();
  const { list: doctors } = useSelector((state) => state.doctors);
  const { user } = useSelector((state) => state.auth);

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null); // 'success' or 'error'
  const [glowFields, setGlowFields] = useState({}); // Track fields that should flash/glow
  
  // AI assistant states
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'ai',
      text: "Hello! Describe your doctor meeting here, and I will parse the information to pre-fill the form on the left.\n\n*Example: 'I had an in-person meeting with Dr. Sarah Connor today at City Medical. We discussed Vaxshield Pro and she was very positive. Action item: send safety dossier on July 15th.'*",
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Standard Products list
  const productOptions = ['Cardioguard Forte', 'Vaxshield Pro', 'Neurorelax XR', 'Indigomed Vaccine', 'PulmoClear'];
  
  // Form setup
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      doctor_id: '',
      interaction_type: 'in_person',
      interaction_date: new Date().toISOString().substring(0, 10),
      interaction_time: '14:00',
      hospital: '',
      attendees: '1',
      products_discussed: [],
      samples_distributed: '',
      topics_discussed: '',
      observed_sentiment: 'positive',
      outcome: 'successful_detail',
      action_items: '',
      follow_up_date: '',
    },
  });

  const watchedValues = watch();

  useEffect(() => {
    dispatch(fetchDoctors());
    // Auto-scroll chat to bottom
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dispatch, chatMessages, isAiLoading]);

  // Extract mock lists from localStorage if backend is offline
  const getDoctorsList = () => {
    if (doctors && doctors.length > 0) return doctors;
    const local = localStorage.getItem('mock_doctors');
    if (local) return JSON.parse(local);
    // Pre-fill local storage mock targets if empty
    const defaults = [
      { id: 'd1', first_name: 'Sarah', last_name: 'Connor', specialty: 'Cardiology', hospital_affiliation: 'City Medical Center' },
      { id: 'd2', first_name: 'Bruce', last_name: 'Banner', specialty: 'Oncology', hospital_affiliation: 'County General Hospital' },
      { id: 'd3', first_name: 'Charles', last_name: 'Xavier', specialty: 'Neurology', hospital_affiliation: 'Westchester Clinic' },
      { id: 'd4', first_name: 'Stephen', last_name: 'Strange', specialty: 'Neurosurgery', hospital_affiliation: 'Metro Health Hospital' },
      { id: 'd5', first_name: 'Gregory', last_name: 'House', specialty: 'Nephrology', hospital_affiliation: 'Princeton Plainsboro' },
    ];
    localStorage.setItem('mock_doctors', JSON.stringify(defaults));
    return defaults;
  };

  const currentDoctors = getDoctorsList();

  const handleSave = async (data) => {
    setIsSaving(true);
    setSaveStatus(null);

    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');
    
    // Combine Date and Time
    const combinedDate = new Date(`${data.interaction_date}T${data.interaction_time}:00`);

    const payload = {
      doctor_id: data.doctor_id,
      interaction_type: data.interaction_type,
      summary: `Meeting at ${data.hospital || 'Hospital'} with ${data.attendees} attendee(s). Sentiment: ${data.observed_sentiment}. Topics: ${data.topics_discussed || 'General Detail'}. Outcome: ${data.outcome.replace('_', ' ')}.`,
      next_steps: data.action_items + (data.follow_up_date ? ` (Follow up on ${data.follow_up_date})` : ''),
      products_discussed: data.products_discussed,
      interaction_date: combinedDate.toISOString(),
    };

    if (demoMode) {
      // Offline simulation log save
      setTimeout(() => {
        const localInteractions = JSON.parse(localStorage.getItem('mock_interactions') || '[]');
        const matchingDoc = currentDoctors.find(d => d.id === data.doctor_id);
        const newInteraction = {
          id: 'int-' + Math.random().toString(36).substring(2, 9),
          ...payload,
          doctor: matchingDoc || { first_name: 'Unknown', last_name: 'Doctor', specialty: 'General' },
          user: { full_name: user?.full_name || 'Representative' },
          created_at: new Date().toISOString(),
        };
        localInteractions.unshift(newInteraction);
        localStorage.setItem('mock_interactions', JSON.stringify(localInteractions));
        
        setIsSaving(false);
        setSaveStatus('success');
        reset();
      }, 1000);
    } else {
      // Call actual backend endpoint
      try {
        await axiosInstance.post('/interactions/', payload);
        setIsSaving(false);
        setSaveStatus('success');
        reset();
      } catch (err) {
        setIsSaving(false);
        setSaveStatus('error');
      }
    }
  };

  // Generate AI Summary button click
  const handleGenerateSummary = () => {
    const sentiment = watchedValues.observed_sentiment;
    const products = watchedValues.products_discussed.join(', ') || 'no specific products';
    const topics = watchedValues.topics_discussed || 'general clinical discussion';
    const outcome = watchedValues.outcome.replace('_', ' ');
    const actions = watchedValues.action_items || 'none registered';
    const hospital = watchedValues.hospital || 'the clinic';

    const generated = `Conducted meeting at ${hospital}. Detailed clinical efficacy and safety data regarding: ${products}. Observed physician sentiment was highly ${sentiment}. Discussed: ${topics}. Target outcome achieved: ${outcome}. Follow-up actions: ${actions}.`;
    
    setValue('action_items', actions + `\nGenerated Summary: ${generated}`);
    triggerGlow('action_items');
  };

  const triggerGlow = (field) => {
    setGlowFields(prev => ({ ...prev, [field]: true }));
    setTimeout(() => {
      setGlowFields(prev => ({ ...prev, [field]: false }));
    }, 2000);
  };

  // Natural Language Form Populator AI Parser (highly interactive client-side logic)
  const parseNlText = (text) => {
    const textLower = text.toLowerCase();
    const updates = {};
    const glows = [];

    // 1. Doctor parsing
    const docs = currentDoctors;
    for (const doc of docs) {
      const first = doc.first_name.toLowerCase();
      const last = doc.last_name.toLowerCase();
      if (textLower.includes(last) || textLower.includes(first)) {
        updates.doctor_id = doc.id;
        glows.push('doctor_id');
        if (doc.hospital_affiliation) {
          updates.hospital = doc.hospital_affiliation;
          glows.push('hospital');
        }
        break;
      }
    }

    // 2. Meeting Type parsing
    if (textLower.includes('virtual') || textLower.includes('zoom') || textLower.includes('teams') || textLower.includes('online')) {
      updates.interaction_type = 'virtual';
      glows.push('interaction_type');
    } else if (textLower.includes('phone') || textLower.includes('call') || textLower.includes('mobile')) {
      updates.interaction_type = 'phone';
      glows.push('interaction_type');
    } else if (textLower.includes('email') || textLower.includes('sent pdf') || textLower.includes('wrote')) {
      updates.interaction_type = 'email';
      glows.push('interaction_type');
    } else if (textLower.includes('in-person') || textLower.includes('in person') || textLower.includes('visited') || textLower.includes('met at')) {
      updates.interaction_type = 'in_person';
      glows.push('interaction_type');
    }

    // 3. Products Discussed parsing
    const matchedProducts = [];
    if (textLower.includes('cardioguard') || textLower.includes('forte')) matchedProducts.push('Cardioguard Forte');
    if (textLower.includes('vaxshield') || textLower.includes('pro') || textLower.includes('vaccine')) matchedProducts.push('Vaxshield Pro');
    if (textLower.includes('neurorelax') || textLower.includes('xr')) matchedProducts.push('Neurorelax XR');
    if (textLower.includes('indigomed') || textLower.includes('indigo')) matchedProducts.push('Indigomed Vaccine');
    if (textLower.includes('pulmo') || textLower.includes('clear')) matchedProducts.push('PulmoClear');
    
    if (matchedProducts.length > 0) {
      updates.products_discussed = matchedProducts;
      glows.push('products_discussed');
    }

    // 4. Sentiment parsing
    if (textLower.includes('skeptical') || textLower.includes('doubt') || textLower.includes('hesitant')) {
      updates.observed_sentiment = 'skeptical';
      glows.push('observed_sentiment');
    } else if (textLower.includes('negative') || textLower.includes('hostile') || textLower.includes('uninterested') || textLower.includes('disliked')) {
      updates.observed_sentiment = 'negative';
      glows.push('observed_sentiment');
    } else if (textLower.includes('neutral') || textLower.includes('indifferent')) {
      updates.observed_sentiment = 'neutral';
      glows.push('observed_sentiment');
    } else if (textLower.includes('positive') || textLower.includes('supportive') || textLower.includes('interested') || textLower.includes('liked') || textLower.includes('loved')) {
      updates.observed_sentiment = 'positive';
      glows.push('observed_sentiment');
    }

    // 5. Outcome parsing
    if (textLower.includes('sample accepted') || textLower.includes('took samples') || textLower.includes('gave sample')) {
      updates.outcome = 'sample_accepted';
      glows.push('outcome');
    } else if (textLower.includes('follow-up') || textLower.includes('requested call') || textLower.includes('meet again')) {
      updates.outcome = 'follow_up_requested';
      glows.push('outcome');
    } else if (textLower.includes('uninterested') || textLower.includes('rejected') || textLower.includes('refused')) {
      updates.outcome = 'uninterested';
      glows.push('outcome');
    } else {
      updates.outcome = 'successful_detail';
      glows.push('outcome');
    }

    // 6. Action Items parsing
    if (textLower.includes('action item') || textLower.includes('todo') || textLower.includes('promised to')) {
      const match = textLower.match(/(?:action item|todo|promised to|send)\s*([^.]+)/);
      if (match && match[1]) {
        updates.action_items = "Send " + match[1].trim();
        glows.push('action_items');
      }
    }

    // 7. Date parsing
    if (textLower.includes('yesterday')) {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      updates.interaction_date = d.toISOString().substring(0, 10);
      glows.push('interaction_date');
    } else if (textLower.includes('today')) {
      updates.interaction_date = new Date().toISOString().substring(0, 10);
      glows.push('interaction_date');
    } else if (textLower.includes('tomorrow')) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      updates.interaction_date = d.toISOString().substring(0, 10);
      glows.push('interaction_date');
    }

    // Apply updates to form
    Object.keys(updates).forEach((key) => {
      setValue(key, updates[key]);
      triggerGlow(key);
    });

    return { updates, glows };
  };

  const handleSendChat = async (textToSend) => {
    const msgText = textToSend || chatInput;
    if (!msgText.trim()) return;

    if (!textToSend) setChatInput('');

    // Add user message
    setChatMessages(prev => [...prev, { sender: 'user', text: msgText }]);
    setIsAiLoading(true);

    const demoMode = localStorage.getItem('offline_demo_mode') === 'true' || !localStorage.getItem('access_token');

    if (demoMode) {
      // Simulate AI parsing and responding
      setTimeout(() => {
        const { updates, glows } = parseNlText(msgText);
        let reply = "";

        if (glows.length > 0) {
          const parsedDoc = currentDoctors.find(d => d.id === updates.doctor_id);
          const docName = parsedDoc ? `Dr. ${parsedDoc.last_name}` : 'the selected physician';
          
          reply = `[Offline Mode] I've successfully parsed your request and updated the interaction log for ${docName}!
          
          **Fields Auto-populated**:
          ${glows.map(g => `- *${g.replace('_', ' ').toUpperCase()}*`).join('\n')}
          
          Form fields on the left have been highlighted. Please review and click 'Save Interaction' to log.`;
        } else {
          reply = "[Offline Mode] I couldn't extract specific CRM fields from that text. Please specify the doctor's name, product discussed, meeting type (e.g. 'virtual' or 'in-person'), and physician response.";
        }

        setChatMessages(prev => [...prev, { sender: 'ai', text: reply }]);
        setIsAiLoading(false);
      }, 1200);
    } else {
      try {
        const response = await axiosInstance.post('/ai/extract', { text: msgText });
        const data = response.data;
        
        const updates = {};
        const glows = [];
        
        // 1. Doctor mapping
        if (data.doctor) {
          const docs = currentDoctors;
          const searchName = data.doctor.toLowerCase();
          const matchingDoc = docs.find(doc => {
            const first = doc.first_name.toLowerCase();
            const last = doc.last_name.toLowerCase();
            return searchName.includes(last) || searchName.includes(first);
          });
          
          if (matchingDoc) {
            updates.doctor_id = matchingDoc.id;
            glows.push('doctor_id');
            if (matchingDoc.hospital_affiliation) {
              updates.hospital = matchingDoc.hospital_affiliation;
              glows.push('hospital');
            }
          }
        }
        
        // 2. Hospital (if returned explicitly and doctor has no hospital, or override)
        if (data.hospital && !updates.hospital) {
          updates.hospital = data.hospital;
          glows.push('hospital');
        }
        
        // 3. Products
        if (data.products && data.products.length > 0) {
          const matchedProducts = [];
          data.products.forEach(p => {
            const pLower = p.toLowerCase();
            productOptions.forEach(opt => {
              if (opt.toLowerCase().includes(pLower) || pLower.includes(opt.toLowerCase())) {
                if (!matchedProducts.includes(opt)) {
                  matchedProducts.push(opt);
                }
              }
            });
          });
          
          if (matchedProducts.length > 0) {
            updates.products_discussed = matchedProducts;
            glows.push('products_discussed');
          }
        }
        
        // 4. Sentiment
        if (data.sentiment) {
          const sentLower = data.sentiment.toLowerCase();
          if (sentLower.includes('positive') || sentLower === 'happy') {
            updates.observed_sentiment = 'positive';
            glows.push('observed_sentiment');
          } else if (sentLower.includes('neutral') || sentLower === 'receptive') {
            updates.observed_sentiment = 'neutral';
            glows.push('observed_sentiment');
          } else if (sentLower.includes('negative') || sentLower === 'disliked') {
            updates.observed_sentiment = 'negative';
            glows.push('observed_sentiment');
          } else if (sentLower.includes('skeptical') || sentLower === 'inquiry') {
            updates.observed_sentiment = 'skeptical';
            glows.push('observed_sentiment');
          }
        }
        
        // 5. Action Items
        if (data.action_items) {
          updates.action_items = data.action_items;
          glows.push('action_items');
        }
        
        // 6. Follow up date
        if (data.follow_up) {
          updates.follow_up_date = data.follow_up;
          glows.push('follow_up_date');
        }
        
        // 7. Summary
        if (data.summary) {
          updates.topics_discussed = data.summary;
          glows.push('topics_discussed');
        }
        
        // 8. Samples
        if (data.samples) {
          updates.samples_distributed = data.samples;
          glows.push('samples_distributed');
        }
        
        // 9. Meeting Type inference from text
        const textLower = msgText.toLowerCase();
        if (textLower.includes('virtual') || textLower.includes('zoom') || textLower.includes('teams')) {
          updates.interaction_type = 'virtual';
          glows.push('interaction_type');
        } else if (textLower.includes('phone') || textLower.includes('call')) {
          updates.interaction_type = 'phone';
          glows.push('interaction_type');
        } else if (textLower.includes('email') || textLower.includes('wrote')) {
          updates.interaction_type = 'email';
          glows.push('interaction_type');
        } else if (textLower.includes('in-person') || textLower.includes('visited')) {
          updates.interaction_type = 'in_person';
          glows.push('interaction_type');
        }

        // Apply updates to form
        Object.keys(updates).forEach((key) => {
          setValue(key, updates[key]);
          triggerGlow(key);
        });
        
        let reply = "";
        if (glows.length > 0) {
          const parsedDoc = currentDoctors.find(d => d.id === updates.doctor_id);
          const docName = parsedDoc ? `Dr. ${parsedDoc.first_name} ${parsedDoc.last_name}` : (data.doctor || 'the physician');
          
          reply = `**Clinical details extracted successfully!**
          
          - **Doctor**: ${docName}
          - **Hospital**: ${data.hospital || 'Not specified'}
          - **Products**: ${data.products && data.products.length > 0 ? data.products.join(', ') : 'None'}
          - **Sentiment**: ${data.sentiment || 'Neutral'}
          - **Diseases discussed**: ${data.diseases && data.diseases.length > 0 ? data.diseases.join(', ') : 'None'}
          - **Samples distributed**: ${data.samples || 'None'}
          - **Summary**: ${data.summary}
          - **Action Items**: ${data.action_items || 'None'}
          - **Follow-up Date**: ${data.follow_up || 'None'}
          
          **Fields Auto-populated**:
          ${glows.map(g => `- *${g.replace('_', ' ').toUpperCase()}*`).join('\n')}
          
          Form fields on the left have been highlighted. Please review and click 'Save Interaction' to log.`;
        } else {
          reply = "I analyzed the text but couldn't extract any matching entities to populate the form. Please make sure the doctor name and key details are clear.";
        }
        
        setChatMessages(prev => [...prev, { sender: 'ai', text: reply }]);
      } catch (error) {
        console.error("AI extraction error", error);
        const errMsg = error.response?.data?.detail || error.message || "Unknown error";
        setChatMessages(prev => [
          ...prev, 
          { 
            sender: 'ai', 
            text: `Failed to communicate with AI extraction service (${errMsg}). Using client-side local fallback parser instead.` 
          }
        ]);
        
        // Fallback to local parsing
        const { updates, glows } = parseNlText(msgText);
        if (glows.length > 0) {
          const parsedDoc = currentDoctors.find(d => d.id === updates.doctor_id);
          const docName = parsedDoc ? `Dr. ${parsedDoc.last_name}` : 'the selected physician';
          setChatMessages(prev => [
            ...prev,
            {
              sender: 'ai',
              text: `[Local Fallback] Automatically populated form fields from regex matching for ${docName}.`
            }
          ]);
        }
      } finally {
        setIsAiLoading(false);
      }
    }
  };

  const handleSuggestedPrompt = (prompt) => {
    handleSendChat(prompt);
  };

  const mockPrompts = [
    "Met with Dr. Sarah Connor in-person today at City Medical. Discussed Vaxshield Pro, she was highly positive.",
    "Logged a virtual call with Dr. Stephen Strange yesterday. We discussed Cardioguard Forte, sentiment was positive.",
    "Dr. Bruce Banner requested a follow-up. Neutral sentiment during phone call discussing Neurorelax XR.",
  ];

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="800" gutterBottom>
          Log Interaction
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Enter meeting details manually or use the AI CRM Companion to auto-populate the form using natural language.
        </Typography>
      </Box>

      {saveStatus === 'success' && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: 1.5 }}>
          Interaction logged successfully in database.
        </Alert>
      )}
      {saveStatus === 'error' && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 1.5 }}>
          Failed to save interaction. Please check database connection or use offline settings.
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* LEFT SIDE: Interaction Form */}
        <Grid item xs={12} md={7}>
          <Card 
            sx={{ 
              height: '100%',
              display: 'flex', 
              flexDirection: 'column',
              boxShadow: '0 4px 20px 0 rgba(0, 112, 210, 0.05)',
            }}
          >
            <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" fontWeight="700" color="primary.main">
                Meeting Details Form
              </Typography>
              <Button 
                variant="outlined" 
                size="small" 
                startIcon={<ResetIcon />} 
                onClick={() => reset()}
              >
                Clear Form
              </Button>
            </Box>

            <CardContent component="form" onSubmit={handleSubmit(handleSave)} sx={{ p: 3, flexGrow: 1 }}>
              <Grid container spacing={2.5}>
                {/* Doctor Selection */}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="doctor-select-label" required>Doctor / HCP</InputLabel>
                    <Controller
                      name="doctor_id"
                      control={control}
                      rules={{ required: 'Please select a doctor' }}
                      render={({ field }) => (
                        <Select
                          labelId="doctor-select-label"
                          label="Doctor / HCP"
                          {...field}
                          sx={{
                            transition: 'all 0.3s ease',
                            border: glowFields.doctor_id ? '2px solid #0070d2' : 'none',
                            boxShadow: glowFields.doctor_id ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                            bgcolor: glowFields.doctor_id ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                          }}
                        >
                          {currentDoctors.map((doc) => (
                            <MenuItem key={doc.id} value={doc.id}>
                              Dr. {doc.first_name} {doc.last_name} ({doc.specialty})
                            </MenuItem>
                          ))}
                        </Select>
                      )}
                    />
                    {errors.doctor_id && (
                      <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1 }}>
                        {errors.doctor_id.message}
                      </Typography>
                    )}
                  </FormControl>
                </Grid>

                {/* Meeting Type */}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="type-select-label">Meeting Type</InputLabel>
                    <Controller
                      name="interaction_type"
                      control={control}
                      render={({ field }) => (
                        <Select
                          labelId="type-select-label"
                          label="Meeting Type"
                          {...field}
                          sx={{
                            transition: 'all 0.3s ease',
                            border: glowFields.interaction_type ? '2px solid #0070d2' : 'none',
                            boxShadow: glowFields.interaction_type ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                            bgcolor: glowFields.interaction_type ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                          }}
                        >
                          <MenuItem value="in_person">In Person Detail</MenuItem>
                          <MenuItem value="virtual">Virtual Meeting</MenuItem>
                          <MenuItem value="phone">Phone Call</MenuItem>
                          <MenuItem value="email">Email Detailing</MenuItem>
                        </Select>
                      )}
                    />
                  </FormControl>
                </Grid>

                {/* Date */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Meeting Date"
                    InputLabelProps={{ shrink: true }}
                    {...register('interaction_date', { required: 'Date is required' })}
                    error={Boolean(errors.interaction_date)}
                    helperText={errors.interaction_date?.message}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.interaction_date ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.interaction_date ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.interaction_date ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
                  />
                </Grid>

                {/* Time */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="time"
                    label="Meeting Time"
                    InputLabelProps={{ shrink: true }}
                    {...register('interaction_time')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.interaction_time ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.interaction_time ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.interaction_time ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
                  />
                </Grid>

                {/* Hospital */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Hospital / Clinic Affiliate"
                    placeholder="e.g. City General Center"
                    {...register('hospital')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.hospital ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.hospital ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.hospital ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
                  />
                </Grid>

                {/* Attendees */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Attendees Count"
                    {...register('attendees')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.attendees ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.attendees ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.attendees ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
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
                            placeholder="Add product"
                            sx={{
                              '& .MuiOutlinedInput-root': {
                                transition: 'all 0.3s ease',
                                border: glowFields.products_discussed ? '2px solid #0070d2' : 'none',
                                boxShadow: glowFields.products_discussed ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                                bgcolor: glowFields.products_discussed ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                              }
                            }}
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

                {/* Samples Distributed */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Samples Distributed"
                    placeholder="e.g. 5 units, 1 package"
                    {...register('samples_distributed')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.samples_distributed ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.samples_distributed ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.samples_distributed ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
                  />
                </Grid>

                {/* Topics Discussed */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Topics Discussed"
                    placeholder="e.g. safety profiles, efficacy data"
                    {...register('topics_discussed')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.topics_discussed ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.topics_discussed ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.topics_discussed ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
                  />
                </Grid>

                {/* Observed Sentiment */}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="sentiment-label">Observed Sentiment</InputLabel>
                    <Controller
                      name="observed_sentiment"
                      control={control}
                      render={({ field }) => (
                        <Select
                          labelId="sentiment-label"
                          label="Observed Sentiment"
                          {...field}
                          sx={{
                            transition: 'all 0.3s ease',
                            border: glowFields.observed_sentiment ? '2px solid #0070d2' : 'none',
                            boxShadow: glowFields.observed_sentiment ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                            bgcolor: glowFields.observed_sentiment ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                          }}
                        >
                          <MenuItem value="positive">Positive / Highly Interested</MenuItem>
                          <MenuItem value="neutral">Neutral / Receptive</MenuItem>
                          <MenuItem value="skeptical">Skeptical / Inquiring</MenuItem>
                          <MenuItem value="negative">Negative / Uninterested</MenuItem>
                        </Select>
                      )}
                    />
                  </FormControl>
                </Grid>

                {/* Outcome */}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="outcome-label">Outcome</InputLabel>
                    <Controller
                      name="outcome"
                      control={control}
                      render={({ field }) => (
                        <Select
                          labelId="outcome-label"
                          label="Outcome"
                          {...field}
                          sx={{
                            transition: 'all 0.3s ease',
                            border: glowFields.outcome ? '2px solid #0070d2' : 'none',
                            boxShadow: glowFields.outcome ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                            bgcolor: glowFields.outcome ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                          }}
                        >
                          <MenuItem value="successful_detail">Successful Product Detail</MenuItem>
                          <MenuItem value="follow_up_requested">Follow-up Meeting Scheduled</MenuItem>
                          <MenuItem value="sample_accepted">Clinical Samples Distributed</MenuItem>
                          <MenuItem value="uninterested">Physician Uninterested</MenuItem>
                        </Select>
                      )}
                    />
                  </FormControl>
                </Grid>

                {/* Follow-up Date */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Follow-up Date"
                    InputLabelProps={{ shrink: true }}
                    {...register('follow_up_date')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.follow_up_date ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.follow_up_date ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.follow_up_date ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
                  />
                </Grid>

                {/* Action Items */}
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Action Items / Next Steps"
                    placeholder="Identify specific promises, literature delivery dates..."
                    {...register('action_items')}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        transition: 'all 0.3s ease',
                        border: glowFields.action_items ? '2px solid #0070d2' : 'none',
                        boxShadow: glowFields.action_items ? '0 0 10px rgba(0, 112, 210, 0.4)' : 'none',
                        bgcolor: glowFields.action_items ? 'rgba(0, 112, 210, 0.05)' : 'transparent',
                      }
                    }}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
                <Button
                  variant="outlined"
                  onClick={handleGenerateSummary}
                  startIcon={<SparkIcon />}
                  sx={{ color: 'secondary.main', borderColor: 'secondary.main', flexGrow: 1 }}
                >
                  Generate AI Summary
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isSaving}
                  sx={{ flexGrow: 2 }}
                >
                  {isSaving ? <CircularProgress size={24} /> : 'Save Interaction Log'}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* RIGHT SIDE: AI Assistant Chat */}
        <Grid item xs={12} md={5}>
          <Card 
            sx={{ 
              height: '100%', 
              display: 'flex', 
              flexDirection: 'column', 
              border: '1px dashed',
              borderColor: 'primary.main',
              boxShadow: '0 4px 20px 0 rgba(0, 112, 210, 0.03)',
            }}
          >
            {/* Header */}
            <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Avatar sx={{ bgcolor: 'secondary.main' }}>
                <RobotIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="700">
                  Form Filler Assistant
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Talk to auto-fill clinical details on the left
                </Typography>
              </Box>
            </Box>

            {/* Conversational messages */}
            <Box sx={{ flexGrow: 1, p: 2.5, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2, height: '400px' }}>
              {chatMessages.map((msg, idx) => (
                <Box
                  key={idx}
                  sx={{
                    alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                  }}
                >
                  <Paper
                    elevation={0}
                    sx={{
                      p: 1.8,
                      borderRadius: msg.sender === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                      bgcolor: msg.sender === 'user' ? 'primary.main' : 'background.default',
                      color: msg.sender === 'user' ? '#fff' : 'text.primary',
                      border: msg.sender === 'user' ? 'none' : '1px solid',
                      borderColor: 'divider',
                      fontSize: '0.85rem',
                      whiteSpace: 'pre-line',
                    }}
                  >
                    <Typography variant="body2" fontSize="inherit">
                      {msg.text}
                    </Typography>
                  </Paper>
                </Box>
              ))}

              {isAiLoading && (
                <Box sx={{ alignSelf: 'flex-start', width: '60%' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                    Assistant is parsing details...
                  </Typography>
                  <CircularProgress size={16} />
                </Box>
              )}
              <div ref={chatEndRef} />
            </Box>

            <Divider />

            {/* Suggested prompts list */}
            <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1, bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)' }}>
              <Typography variant="caption" color="text.secondary" fontWeight="700">
                SUGGESTED SCRIPTS:
              </Typography>
              {mockPrompts.map((pText, i) => (
                <Paper
                  key={i}
                  variant="outlined"
                  onClick={() => handleSuggestedPrompt(pText)}
                  sx={{
                    p: 1.2,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    borderRadius: 1,
                    '&:hover': {
                      bgcolor: 'primary.light',
                      color: 'white',
                      borderColor: 'primary.main',
                    },
                  }}
                >
                  {pText}
                </Paper>
              ))}
            </Box>

            <Divider />

            {/* Send chat controls */}
            <Box 
              component="form" 
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              sx={{ p: 2, display: 'flex', gap: 1 }}
            >
              <TextField
                fullWidth
                size="small"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Log by chatting... (e.g. Dr. Connor virtual meeting yesterday)"
                disabled={isAiLoading}
              />
              <IconButton 
                type="submit" 
                color="primary" 
                disabled={isAiLoading || !chatInput.trim()}
              >
                <SendIcon />
              </IconButton>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default LogInteraction;
