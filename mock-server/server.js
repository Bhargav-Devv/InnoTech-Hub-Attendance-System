/**
 * Mock Backend Server for ITH Attendance Frontend
 * 
 * A simple Express server with demo data for testing the frontend.
 * Run with: node mock-server/server.js
 */

const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 8000;

// Middleware
app.use(cors());
app.use(express.json());

// Demo Data
const users = [
  {
    id: 'user-1',
    email: 'admin@example.com',
    full_name: 'Admin User',
    role: 'admin',
    is_active: true,
  },
  {
    id: 'user-2',
    email: 'member@example.com',
    full_name: 'John Member',
    role: 'member',
    is_active: true,
  },
  {
    id: 'user-3',
    email: 'jane@example.com',
    full_name: 'Jane Volunteer',
    role: 'member',
    is_active: true,
  },
];

const activities = [
  {
    id: 'act-1',
    title: 'Community Cleanup Event',
    description: 'Monthly neighborhood cleanup activity',
    category: 'community_service',
    priority: 'high',
    status: 'published',
    estimated_hours: 4,
    created_by: 'user-1',
    created_by_name: 'Admin User',
    created_date: '2026-07-15T10:00:00Z',
    start_date: '2026-08-10T09:00:00Z',
    due_date: '2026-08-10T13:00:00Z',
    success_criteria: [
      'All assigned areas cleaned',
      'Waste properly sorted and disposed',
      'Photo evidence submitted',
    ],
  },
  {
    id: 'act-2',
    title: 'Food Bank Volunteer Drive',
    description: 'Help sort and pack food donations',
    category: 'community_service',
    priority: 'medium',
    status: 'published',
    estimated_hours: 3,
    created_by: 'user-1',
    created_by_name: 'Admin User',
    created_date: '2026-07-20T10:00:00Z',
    start_date: '2026-08-15T14:00:00Z',
    due_date: '2026-08-15T17:00:00Z',
  },
  {
    id: 'act-3',
    title: 'Safety Training Workshop',
    description: 'Mandatory safety training for all volunteers',
    category: 'training',
    priority: 'urgent',
    status: 'published',
    estimated_hours: 2,
    created_by: 'user-1',
    created_by_name: 'Admin User',
    created_date: '2026-07-25T10:00:00Z',
    start_date: '2026-08-05T18:00:00Z',
    due_date: '2026-08-05T20:00:00Z',
  },
];

const assignments = [
  {
    id: 'assign-1',
    activity_id: 'act-1',
    activity_title: 'Community Cleanup Event',
    activity_category: 'community_service',
    activity_priority: 'high',
    assigned_to_user_id: 'user-2',
    assigned_by_user_id: 'user-1',
    status: 'pending',
    assigned_date: '2026-07-20T10:00:00Z',
    start_date: '2026-08-10T09:00:00Z',
    due_date: '2026-08-10T13:00:00Z',
    hours_estimated: 4,
    hours_completed: 0,
  },
  {
    id: 'assign-2',
    activity_id: 'act-2',
    activity_title: 'Food Bank Volunteer Drive',
    activity_category: 'community_service',
    activity_priority: 'medium',
    assigned_to_user_id: 'user-2',
    assigned_by_user_id: 'user-1',
    status: 'accepted',
    assigned_date: '2026-07-22T10:00:00Z',
    start_date: '2026-08-15T14:00:00Z',
    due_date: '2026-08-15T17:00:00Z',
    hours_estimated: 3,
    hours_completed: 0,
  },
];

const templates = [
  {
    id: 'tmpl-1',
    name: 'Community Service Template',
    description: 'Standard template for community service activities',
    category: 'community_service',
    priority: 'medium',
    estimated_hours: 4,
    active: true,
    created_date: '2026-07-01T10:00:00Z',
  },
  {
    id: 'tmpl-2',
    name: 'Training Session Template',
    description: 'Template for volunteer training sessions',
    category: 'training',
    priority: 'high',
    estimated_hours: 2,
    active: true,
    created_date: '2026-07-01T10:00:00Z',
  },
];

// Auth token for demo
let currentUser = null;

// Routes

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'ITH Attendance Mock API Server', version: '1.0.0' });
});

// Auth endpoints
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email);
  
  if (user && password === 'demo123') {
    currentUser = user;
    res.json({
      access_token: 'mock-jwt-token-' + user.id,
      token_type: 'bearer',
      expires_in_minutes: 60,
      user: user,
    });
  } else {
    res.status(401).json({ error: { message: 'Invalid credentials' } });
  }
});

// Current-user profile.
//
// The API contract (and therefore authService.getCurrentUser) uses `GET /me`.
// This server originally only served `/auth/me`, so every session restore and
// every connectivity probe 404'd — a signed-in user was bounced back to the
// login screen on each refresh. Both paths are served: `/me` is the contract
// path, `/auth/me` is kept so nothing depending on the old path breaks.
function handleCurrentUser(req, res) {
  if (currentUser) {
    res.json(currentUser);
  } else {
    res.status(401).json({ error: { message: 'Not authenticated' } });
  }
}

app.get('/me', handleCurrentUser);
app.get('/auth/me', handleCurrentUser);

app.post('/auth/logout', (req, res) => {
  currentUser = null;
  res.json({ message: 'Logged out successfully' });
});

// Activities
app.get('/activities', (req, res) => {
  res.json({
    items: activities,
    total: activities.length,
    skip: 0,
    limit: 20,
  });
});

app.get('/activities/:id', (req, res) => {
  const activity = activities.find(a => a.id === req.params.id);
  if (activity) {
    res.json(activity);
  } else {
    res.status(404).json({ error: { message: 'Activity not found' } });
  }
});

app.post('/activities', (req, res) => {
  const newActivity = {
    id: 'act-' + (activities.length + 1),
    ...req.body,
    status: 'draft',
    created_by: currentUser?.id || 'user-1',
    created_by_name: currentUser?.name || 'Admin User',
    created_date: new Date().toISOString(),
  };
  activities.push(newActivity);
  res.status(201).json(newActivity);
});

// Assignments
app.get('/member/assignments', (req, res) => {
  res.json(assignments);
});

app.get('/assignments/:id', (req, res) => {
  const assignment = assignments.find(a => a.id === req.params.id);
  if (assignment) {
    res.json(assignment);
  } else {
    res.status(404).json({ error: { message: 'Assignment not found' } });
  }
});

app.post('/assignments/:id/accept', (req, res) => {
  const assignment = assignments.find(a => a.id === req.params.id);
  if (assignment) {
    assignment.status = 'accepted';
    res.json(assignment);
  } else {
    res.status(404).json({ error: { message: 'Assignment not found' } });
  }
});

app.post('/assignments/:id/decline', (req, res) => {
  const assignment = assignments.find(a => a.id === req.params.id);
  if (assignment) {
    assignment.status = 'declined';
    res.json(assignment);
  } else {
    res.status(404).json({ error: { message: 'Assignment not found' } });
  }
});

// Templates
app.get('/templates', (req, res) => {
  res.json({
    items: templates,
    total: templates.length,
    skip: 0,
    limit: 20,
  });
});

app.get('/templates/:id', (req, res) => {
  const template = templates.find(t => t.id === req.params.id);
  if (template) {
    res.json(template);
  } else {
    res.status(404).json({ error: { message: 'Template not found' } });
  }
});

app.post('/activities/apply-template', (req, res) => {
  const { template_id, customizations } = req.body;
  const template = templates.find(t => t.id === template_id);
  
  if (template) {
    const newActivity = {
      id: 'act-' + (activities.length + 1),
      title: customizations?.title || template.name,
      description: customizations?.description || template.description,
      category: template.category,
      priority: template.priority,
      estimated_hours: template.estimated_hours,
      status: 'draft',
      created_by: currentUser?.id || 'user-1',
      created_by_name: currentUser?.full_name || 'Admin User',
      created_date: new Date().toISOString(),
      start_date: customizations?.start_date,
      due_date: customizations?.due_date,
    };
    activities.push(newActivity);
    res.status(201).json(newActivity);
  } else {
    res.status(404).json({ error: { message: 'Template not found' } });
  }
});

// Evidence (basic endpoints)
app.get('/activities/:id/evidence', (req, res) => {
  res.json({ evidence: [] });
});

app.post('/activities/:id/evidence', (req, res) => {
  res.json({ evidence: [] });
});

// Reports (basic endpoints)
app.get('/reports', (req, res) => {
  res.json({
    items: [],
    total: 0,
    skip: 0,
    limit: 20,
  });
});

// Catch-all for unimplemented endpoints
app.all('*', (req, res) => {
  console.log(`Unimplemented endpoint: ${req.method} ${req.path}`);
  res.status(501).json({ 
    error: { 
      message: 'Endpoint not implemented in mock server',
      endpoint: `${req.method} ${req.path}`,
    } 
  });
});

// Start server
app.listen(PORT, () => {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║                                                              ║');
  console.log('║        ITH Attendance Mock API Server Running! 🚀           ║');
  console.log('║                                                              ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('');
  console.log(`  Server:  http://localhost:${PORT}`);
  console.log('');
  console.log('  Demo Credentials:');
  console.log('  ┌─────────────────────────────────────────┐');
  console.log('  │ Admin:  admin@example.com / demo123     │');
  console.log('  │ Member: member@example.com / demo123    │');
  console.log('  └─────────────────────────────────────────┘');
  console.log('');
  console.log('  Available Endpoints:');
  console.log('    POST   /auth/login');
  console.log('    GET    /auth/me');
  console.log('    GET    /activities');
  console.log('    GET    /member/assignments');
  console.log('    GET    /templates');
  console.log('');
  console.log('  Press Ctrl+C to stop');
  console.log('');
});
