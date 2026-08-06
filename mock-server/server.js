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
    id: 'act-draft',
    title: 'Draft: Registration Desk Setup',
    description: 'Lay out badges and signage before doors open.',
    category: 'event_support',
    priority: 'medium',
    status: 'draft',
    estimated_hours: 2,
    created_by: 'user-1',
    created_by_name: 'Admin User',
    created_date: '2026-08-01T09:00:00Z',
    start_date: '2026-08-12T08:00:00Z',
    due_date: '2026-08-12T10:00:00Z',
    instructions: 'Collect the badge box from the store cupboard first.',
    success_criteria: ['Desk staffed', 'Signage visible from entrance'],
  },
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
    assigned_to_name: 'Member User',
    assigned_by_user_id: 'user-1',
    // Submitted and awaiting review — demonstrates the Milestone 16 review flow.
    status: 'submitted',
    review_status: 'pending',
    assigned_date: '2026-07-20T10:00:00Z',
    start_date: '2026-08-10T09:00:00Z',
    due_date: '2026-08-10T13:00:00Z',
    submission_date: '2026-08-03T10:00:00Z',
    hours_estimated: 4,
    hours_completed: 4,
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

// Milestone 16 — in-memory review history per assignment (no REJECTED state).
const reviews = [];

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

// GET /activities/:id/eligible-volunteers — members the backend allows to be
// assigned. The frontend never invents this list; it displays what is returned.
app.get('/activities/:id/eligible-volunteers', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 'user-2', name: 'John Member', email: 'member@example.com' },
      { id: 'user-3', name: 'Jane Volunteer', email: 'jane@example.com' },
    ],
  });
});

// POST /activities/:id/assignments/bulk — bulk assign, with a partial-failure
// shape. Here, a member who is already assigned is reported as a conflict.
app.post('/activities/:id/assignments/bulk', (req, res) => {
  const userIds = (req.body && req.body.user_ids) || [];
  const activityId = req.params.id;
  const alreadyAssigned = new Set(
    assignments.filter((a) => a.activity_id === activityId).map((a) => a.assigned_to_user_id),
  );

  const created = [];
  const failed = [];
  const errors = [];
  for (const userId of userIds) {
    if (alreadyAssigned.has(userId)) {
      failed.push(userId);
      errors.push({ user_id: userId, reason: 'Member is already assigned to this activity.' });
      continue;
    }
    const assignment = {
      id: `assign-${assignments.length + created.length + 1}`,
      activity_id: activityId,
      assigned_to_user_id: userId,
      status: 'pending',
      assigned_date: new Date().toISOString(),
    };
    assignments.push(assignment);
    created.push(assignment);
  }
  res.status(201).json({ created, failed, errors });
});

// PATCH /activities/:id — update. The real backend restricts this to drafts;
// mirrored here so the client's canEdit guard is exercised against the same
// rule rather than passing locally and failing in production.
app.patch('/activities/:id', (req, res) => {
  const activity = activities.find((a) => a.id === req.params.id);
  if (!activity) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Activity not found' } });
  }
  if (activity.status !== 'draft') {
    return res.status(409).json({
      error: {
        code: 'ACTIVITY_NOT_EDITABLE',
        message: 'Only draft activities can be edited.',
      },
    });
  }
  Object.assign(activity, req.body, { id: activity.id, status: activity.status });
  res.json(activity);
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

// ---------------------------------------------------------------------------
// Sessions ("events") — per API_contract.md the paths are /sessions even though
// the domain term is "event". The contract exposes create / list / detail /
// close only; there is deliberately no update endpoint here either, so the
// mock matches the real contract's surface rather than inventing one.
// ---------------------------------------------------------------------------
function isoAt(dayOffset, hour) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function dateOnly(dayOffset) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return d.toISOString().slice(0, 10);
}

// A square boundary around a point, as a GeoJSON Polygon ([lng, lat] order).
function squareBoundary(lat, lng, delta = 0.002) {
  return {
    type: 'Polygon',
    coordinates: [
      [
        [lng - delta, lat - delta],
        [lng + delta, lat - delta],
        [lng + delta, lat + delta],
        [lng - delta, lat + delta],
        [lng - delta, lat - delta],
      ],
    ],
  };
}

const sessions = [
  {
    id: 'sess-1',
    title: 'Beach Cleanup Drive',
    purpose: 'Collect litter along the shoreline.',
    status: 'open',
    date: dateOnly(0),
    start_time: isoAt(0, 8),
    end_time: isoAt(0, 20),
    grace_period_minutes: 15,
    boundary_type: 'GEOJSON',
    boundary: squareBoundary(12.9716, 77.5946),
    gps_update_interval: 60,
    outside_grace_period: 300,
    auto_timeout_minutes: 30,
    created_by: 'user-1',
    created_at: isoAt(-7, 10),
  },
  {
    id: 'sess-2',
    title: 'Food Distribution',
    purpose: 'Distribute meal kits to families.',
    status: 'scheduled',
    date: dateOnly(5),
    start_time: isoAt(5, 9),
    end_time: isoAt(5, 14),
    grace_period_minutes: 10,
    boundary_type: 'GEOJSON',
    boundary: squareBoundary(12.9352, 77.6245),
    gps_update_interval: 90,
    outside_grace_period: 240,
    auto_timeout_minutes: 45,
    created_by: 'user-1',
    created_at: isoAt(-2, 11),
  },
  {
    id: 'sess-3',
    title: 'Tree Planting',
    purpose: 'Plant saplings in the community park.',
    status: 'closed',
    date: dateOnly(-14),
    start_time: isoAt(-14, 7),
    end_time: isoAt(-14, 12),
    grace_period_minutes: 20,
    boundary_type: 'GEOJSON',
    boundary: squareBoundary(13.0358, 77.597),
    gps_update_interval: 60,
    outside_grace_period: 300,
    auto_timeout_minutes: 30,
    created_by: 'user-1',
    created_at: isoAt(-21, 9),
  },
  {
    id: 'sess-4',
    title: 'Library Book Sorting',
    purpose: 'Catalogue donated books.',
    status: 'closed',
    date: dateOnly(-30),
    start_time: isoAt(-30, 10),
    end_time: isoAt(-30, 16),
    grace_period_minutes: 10,
    boundary_type: 'GEOJSON',
    boundary: squareBoundary(12.9611, 77.6387),
    gps_update_interval: 120,
    outside_grace_period: 600,
    auto_timeout_minutes: 60,
    created_by: 'user-1',
    created_at: isoAt(-40, 8),
  },
];

const sessionCheckIns = {
  'sess-1': [
    {
      id: 'att-1',
      member_id: 'user-2',
      member_name: 'John Member',
      check_in_time: isoAt(0, 9),
      distance_meters: 12.4,
      gps_accuracy_meters: 6,
      final_status: 'present',
    },
    {
      id: 'att-2',
      member_id: 'user-3',
      member_name: 'Jane Volunteer',
      check_in_time: isoAt(0, 10),
      distance_meters: 48.1,
      gps_accuracy_meters: 22,
      final_status: 'late',
    },
  ],
  'sess-3': [
    {
      id: 'att-3',
      member_id: 'user-2',
      member_name: 'John Member',
      check_in_time: isoAt(-14, 8),
      distance_meters: 5.2,
      gps_accuracy_meters: 4,
      final_status: 'present',
    },
  ],
};

// GET /sessions — bare array of summaries (no pagination envelope).
app.get('/sessions', (req, res) => {
  res.json(
    sessions.map((s) => ({
      id: s.id,
      title: s.title,
      status: s.status,
      date: s.date,
      start_time: s.start_time,
      end_time: s.end_time,
    })),
  );
});

// GET /member/sessions — sessions available for member to check into
app.get('/member/sessions', (req, res) => {
  // Return only scheduled and open sessions
  const availableSessions = sessions
    .filter(s => s.status === 'scheduled' || s.status === 'open')
    .map((s) => ({
      id: s.id,
      title: s.title,
      purpose: s.purpose,
      status: s.status,
      date: s.date,
      start_time: s.start_time,
      end_time: s.end_time,
      boundary_type: s.boundary_type,
    }));
  
  res.json(availableSessions);
});

// POST /sessions — create.
app.post('/sessions', (req, res) => {
  const created = {
    ...req.body,
    id: `sess-${sessions.length + 1}`,
    status: 'scheduled',
    created_by: currentUser ? currentUser.id : 'user-1',
    created_at: new Date().toISOString(),
  };
  sessions.push(created);
  res.status(201).json(created);
});

// GET /sessions/{id} — full config plus every check-in.
app.get('/sessions/:id', (req, res) => {
  const session = sessions.find((s) => s.id === req.params.id);
  if (!session) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Session not found' } });
  }
  res.json({ ...session, attendance_records: sessionCheckIns[session.id] || [] });
});

// PATCH /sessions/{id}/close
app.patch('/sessions/:id/close', (req, res) => {
  const session = sessions.find((s) => s.id === req.params.id);
  if (!session) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Session not found' } });
  }
  session.status = 'closed';
  res.json({ id: session.id, status: session.status });
});

// POST /attendance/check-in — multipart form with session_id, lat, lng, gps_accuracy_meters, photo
// For demo purposes, always accepts check-ins as "inside boundary" with status 'present'
app.post('/attendance/check-in', (req, res) => {
  const { session_id, latitude, longitude, gps_accuracy_meters } = req.body || {};
  
  if (!session_id) {
    return res.status(422).json({ 
      error: { 
        code: 'VALIDATION_ERROR', 
        message: 'session_id is required' 
      } 
    });
  }

  const session = sessions.find((s) => s.id === session_id);
  if (!session) {
    return res.status(404).json({ 
      error: { 
        code: 'SESSION_NOT_FOUND', 
        message: 'Session not found' 
      } 
    });
  }

  // Generate new attendance record
  const attendanceId = `att-${Object.keys(sessionCheckIns).reduce((max, key) => 
    Math.max(max, sessionCheckIns[key].length), 0) + 1}`;
  
  const now = new Date().toISOString();
  const startTime = new Date(session.start_time);
  const graceEnd = new Date(startTime.getTime() + session.grace_period_minutes * 60 * 1000);
  const checkInTime = new Date();
  
  // Determine status based on timing
  let finalStatus = 'present';
  if (checkInTime > graceEnd) {
    finalStatus = 'late';
  }

  // For mock purposes, always accept as inside boundary
  const checkIn = {
    id: attendanceId,
    session_id: session_id,
    member_id: currentUser?.id || 'user-2',
    member_name: currentUser?.full_name || 'Demo Member',
    check_in_time: now,
    latitude: parseFloat(latitude) || 12.9716,
    longitude: parseFloat(longitude) || 77.5946,
    distance_meters: 8.5, // Mock small distance (inside boundary)
    gps_accuracy_meters: parseFloat(gps_accuracy_meters) || 10,
    final_status: finalStatus,
    photo_url: req.file ? `/uploads/${req.file.filename}` : null,
  };

  // Store check-in
  if (!sessionCheckIns[session_id]) {
    sessionCheckIns[session_id] = [];
  }
  sessionCheckIns[session_id].push(checkIn);

  // Store mapping for presence tracking
  attendanceToSession[attendanceId] = session_id;
  attendanceToName[attendanceId] = checkIn.member_name;

  // Create initial presence event
  presenceSequence += 1;
  const presenceEvent = {
    id: `pres-${presenceSequence}`,
    attendance_id: attendanceId,
    status: 'CHECK_IN',
    inside_boundary: true, // Always inside for demo
    captured_at: now,
    latitude: checkIn.latitude,
    longitude: checkIn.longitude,
    accuracy: checkIn.gps_accuracy_meters,
    provider: 'gps',
  };
  presenceEvents.push(presenceEvent);

  res.status(201).json(checkIn);
});

// GET /attendance/history — bare array for the signed-in member.
app.get('/attendance/history', (req, res) => {
  // Return all check-ins for current user
  const userId = currentUser?.id || 'user-2';
  const history = [];
  
  for (const [sessionId, checkIns] of Object.entries(sessionCheckIns)) {
    const userCheckIns = checkIns.filter(c => c.member_id === userId);
    const session = sessions.find(s => s.id === sessionId);
    
    userCheckIns.forEach(checkIn => {
      history.push({
        session_id: sessionId,
        session_title: session?.title || 'Unknown Session',
        check_in_time: checkIn.check_in_time,
        final_status: checkIn.final_status,
      });
    });
  }
  
  res.json(history);
});

// ---------------------------------------------------------------------------
// Presence monitoring — per API_contract.md:
//   POST /presence/location       GPS heartbeat from a member's device
//   GET  /presence?event_id=      presence events for a session
//   GET  /presence/{attendanceId} presence history for one attendance record
// There is deliberately no aggregate endpoint, matching the real contract.
// ---------------------------------------------------------------------------

// attendance_id -> session id, so /presence can filter by event.
const attendanceToSession = {
  'att-1': 'sess-1',
  'att-2': 'sess-1',
  'att-3': 'sess-3',
};

const attendanceToName = {
  'att-1': 'John Member',
  'att-2': 'Jane Volunteer',
  'att-3': 'John Member',
};

// Seeded so the dashboard has something to show before any live heartbeat.
const presenceEvents = [
  {
    id: 'pres-1',
    attendance_id: 'att-1',
    status: 'CHECK_IN',
    inside_boundary: true,
    captured_at: isoAt(0, 9),
    latitude: 12.9716,
    longitude: 77.5946,
    accuracy: 6,
    provider: 'gps',
  },
  {
    id: 'pres-2',
    attendance_id: 'att-1',
    status: 'PRESENCE_OK',
    inside_boundary: true,
    captured_at: new Date(Date.now() - 60 * 1000).toISOString(),
    latitude: 12.9717,
    longitude: 77.5947,
    accuracy: 8,
    provider: 'gps',
  },
  {
    id: 'pres-3',
    attendance_id: 'att-2',
    status: 'LEFT',
    inside_boundary: false,
    captured_at: new Date(Date.now() - 120 * 1000).toISOString(),
    latitude: 12.98,
    longitude: 77.6,
    accuracy: 25,
    provider: 'network',
  },
];

let presenceSequence = presenceEvents.length;

function withNames(events) {
  return events.map((e) => ({ ...e, user_name: attendanceToName[e.attendance_id] }));
}

app.post('/presence/location', (req, res) => {
  const { attendance_id, latitude, longitude, accuracy, provider, captured_at } = req.body || {};
  if (!attendance_id) {
    return res
      .status(422)
      .json({ error: { code: 'VALIDATION_ERROR', message: 'attendance_id is required' } });
  }

  presenceSequence += 1;
  const event = {
    id: `pres-${presenceSequence}`,
    attendance_id,
    // A real backend decides this from the session boundary; the mock accepts
    // the reading and marks it inside so the dashboard has a live datapoint.
    status: 'PRESENCE_OK',
    inside_boundary: true,
    captured_at: captured_at || new Date().toISOString(),
    latitude,
    longitude,
    accuracy,
    provider: provider || 'gps',
  };
  presenceEvents.push(event);
  res.status(201).json(event);
});

app.get('/presence', (req, res) => {
  const { event_id, volunteer_id } = req.query;
  let events = presenceEvents;

  if (event_id) {
    events = events.filter((e) => attendanceToSession[e.attendance_id] === event_id);
  }
  if (volunteer_id) {
    events = events.filter((e) => e.attendance_id === volunteer_id);
  }

  res.json({ success: true, data: withNames(events) });
});

app.get('/presence/:attendanceId', (req, res) => {
  const events = presenceEvents.filter((e) => e.attendance_id === req.params.attendanceId);
  res.json({ success: true, data: withNames(events) });
});

// ---------------------------------------------------------------------------
// Reports & Analytics — per API_contract.md → Reports (admin only).
// JSON endpoints use the { success, message, data } envelope; exports return
// a file. Rates are fractions (0–1); the client formats them as percentages.
// ---------------------------------------------------------------------------
app.get('/reports/attendance', (req, res) => {
  res.json({
    success: true,
    message: 'ok',
    data: {
      total_registered: 24,
      checked_in: 20,
      checked_out: 17,
      absent: 4,
      pending_verification: 3,
    },
  });
});

app.get('/reports/presence', (req, res) => {
  res.json({
    success: true,
    message: 'ok',
    data: {
      volunteers_monitored: 20,
      boundary_exits: 5,
      successful_returns: 4,
      emergency_requests: 1,
      average_presence_percentage: 0.87,
    },
  });
});

app.get('/reports/volunteers', (req, res) => {
  res.json({
    success: true,
    message: 'ok',
    data: [
      {
        user_id: 'user-2',
        name: 'John Member',
        events_attended: 5,
        check_in_count: 5,
        check_out_count: 4,
        boundary_exits: 1,
        emergency_requests: 0,
        completed_activities: 6,
        block_status: 'none',
      },
      {
        user_id: 'user-3',
        name: 'Jane Volunteer',
        events_attended: 2,
        check_in_count: 2,
        check_out_count: 2,
        boundary_exits: 3,
        emergency_requests: 1,
        completed_activities: 1,
        block_status: 'blocked',
      },
    ],
  });
});

app.get('/reports/events', (req, res) => {
  res.json({
    success: true,
    message: 'ok',
    data: [
      {
        event_id: 'sess-1',
        event_name: 'Beach Cleanup Drive',
        registered_volunteers: 24,
        checked_in: 20,
        checked_out: 17,
        presence_rate: 0.87,
        activities_completed: 6,
      },
      {
        event_id: 'sess-3',
        event_name: 'Tree Planting',
        registered_volunteers: 12,
        checked_in: 11,
        checked_out: 11,
        presence_rate: 0.95,
        activities_completed: 3,
      },
    ],
  });
});

// GET /reports/export?report=&format= — synchronous CSV/XLSX file.
app.get('/reports/export', (req, res) => {
  const report = String(req.query.report || 'ATTENDANCE');
  const format = String(req.query.format || 'CSV').toLowerCase();
  const body = `Report,${report}\nGenerated,${new Date().toISOString()}\nRows,3\n`;
  res.setHeader(
    'Content-Type',
    format === 'xlsx'
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'text/csv',
  );
  res.setHeader('Content-Disposition', `attachment; filename="${report.toLowerCase()}.${format}"`);
  res.send(Buffer.from(body, 'utf-8'));
});

// GET /reports/attendance.xlsx?session_id= — per-session attendance export.
// Returns a real (if minimal) file so the client download path is exercisable;
// the production backend generates the actual workbook.
app.get('/reports/attendance.xlsx', (req, res) => {
  const session = sessions.find((s) => s.id === req.query.session_id);
  const records = session ? sessionCheckIns[session.id] || [] : [];

  const rows = [
    ['Member', 'Check-in time', 'Distance (m)', 'GPS accuracy (m)', 'Status'],
    ...records.map((r) => [
      r.member_name,
      r.check_in_time,
      Math.round(r.distance_meters),
      Math.round(r.gps_accuracy_meters),
      r.final_status,
    ]),
  ];
  const body = rows.map((row) => row.join(',')).join('\n');

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  res.setHeader('Content-Disposition', 'attachment; filename="attendance.xlsx"');
  res.send(Buffer.from(body, 'utf-8'));
});

// ---------------------------------------------------------------------------
// Notifications — per API_contract.md → Notifications.
// Responses use the { success, message, data } envelope. Server-side filters:
// status and type. A spread of types so the client's category mapping, filter
// and grouping are all exercisable.
// ---------------------------------------------------------------------------
function isoMinutesAgo(mins) {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

const notifications = [
  {
    id: 'ntf-1',
    type: 'CHECK_IN',
    title: 'Checked in',
    message: 'You checked in to Beach Cleanup Drive.',
    status: 'READ',
    created_at: isoMinutesAgo(30),
  },
  {
    id: 'ntf-2',
    type: 'EVENT_REMINDER',
    title: 'Session starts soon',
    message: 'Food Distribution starts in 2 hours.',
    status: 'UNREAD',
    created_at: isoMinutesAgo(60),
  },
  {
    id: 'ntf-3',
    type: 'ACTIVITY_ASSIGNED',
    title: 'New activity assigned',
    message: 'You have been assigned "Registration Desk Setup".',
    status: 'UNREAD',
    created_at: isoMinutesAgo(90),
  },
  {
    id: 'ntf-4',
    type: 'EMERGENCY_APPROVED',
    title: 'Emergency leave approved',
    message: 'Your emergency leave request was approved.',
    status: 'READ',
    created_at: isoMinutesAgo(60 * 26),
  },
  {
    id: 'ntf-5',
    type: 'BLOCKED',
    title: 'Participation blocked',
    message: 'An administrator has blocked your participation. Contact the organiser.',
    status: 'UNREAD',
    created_at: isoMinutesAgo(60 * 30),
  },
  {
    id: 'ntf-6',
    type: 'SYSTEM',
    title: 'Scheduled maintenance',
    message: 'The system will be briefly unavailable tonight.',
    status: 'READ',
    created_at: isoMinutesAgo(60 * 50),
  },
];

app.get('/notifications', (req, res) => {
  const { status, type } = req.query;
  let list = notifications;
  if (status) list = list.filter((n) => n.status === status);
  if (type) list = list.filter((n) => n.type === type);
  res.json({ success: true, message: 'ok', data: list });
});

app.patch('/notifications/read-all', (req, res) => {
  notifications.forEach((n) => {
    if (n.status === 'UNREAD') n.status = 'READ';
  });
  res.json({ success: true, message: 'All marked read' });
});

app.patch('/notifications/:id/read', (req, res) => {
  const notification = notifications.find((n) => n.id === req.params.id);
  if (!notification) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Notification not found' } });
  }
  notification.status = 'READ';
  res.json({ success: true, message: 'Marked read' });
});

// ---------------------------------------------------------------------------
// Emergency tickets — per API_contract.md → Emergency Tickets.
// Responses use the { success, message, data } envelope.
// ---------------------------------------------------------------------------
const tickets = [
  {
    id: 'tkt-1',
    attendance_id: 'att-1',
    event_id: 'sess-1',
    user_id: 'user-2',
    volunteer_name: 'John Member',
    reason: 'Family emergency',
    description: 'Need to leave to collect a sick child.',
    status: 'PENDING',
    created_at: isoMinutesAgo(20),
  },
  {
    id: 'tkt-2',
    attendance_id: 'att-2',
    event_id: 'sess-1',
    user_id: 'user-3',
    volunteer_name: 'Jane Volunteer',
    reason: 'Feeling unwell',
    description: 'Severe headache.',
    status: 'PENDING',
    created_at: isoMinutesAgo(45),
  },
];

app.get('/tickets', (req, res) => {
  const { status } = req.query;
  const list = status ? tickets.filter((t) => t.status === status) : tickets;
  res.json({ success: true, message: 'ok', data: list });
});

app.get('/tickets/:id', (req, res) => {
  const ticket = tickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }
  res.json({ success: true, message: 'ok', data: ticket });
});

app.post('/tickets/:id/approve', (req, res) => {
  const ticket = tickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }
  ticket.status = 'APPROVED';
  res.json({ success: true, message: 'Approved' });
});

app.post('/tickets/:id/reject', (req, res) => {
  const ticket = tickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }
  ticket.status = 'REJECTED';
  res.json({ success: true, message: 'Rejected' });
});

// Activity submissions awaiting review (admin) — { items, total, skip, limit }.
app.get('/admin/submissions', (req, res) => {
  const items = [
    {
      id: 'assign-1',
      activity_id: 'act-1',
      activity_title: 'Community Cleanup Event',
      assigned_to_user_id: 'user-2',
      assigned_to_name: 'Member User',
      status: 'submitted',
      review_status: 'pending',
      submission_date: isoMinutesAgo(120),
      hours_completed: 4,
      hours_estimated: 4,
      due_date: '2026-08-10T13:00:00Z',
      activity: { id: 'act-1', title: 'Community Cleanup Event' },
    },
  ];
  res.json({ items, total: items.length, skip: 0, limit: 20 });
});

// ── Milestone 16: submission → review → verify ──────────────────────────────

// Member submits a completed activity for review.
app.post('/assignments/:id/submit', (req, res) => {
  const assignment = assignments.find((a) => a.id === req.params.id);
  if (!assignment) return res.status(404).json({ error: { message: 'Assignment not found' } });
  assignment.status = 'submitted';
  assignment.review_status = 'pending';
  assignment.submission_date = new Date().toISOString();
  if (typeof req.body?.hours_completed === 'number') {
    assignment.hours_completed = req.body.hours_completed;
  }
  res.json(assignment);
});

// Admin reviews a submission. The only supported outcome is 'needs_revision';
// there is deliberately no REJECTED workflow.
app.post('/assignments/:id/review', (req, res) => {
  const assignment = assignments.find((a) => a.id === req.params.id);
  if (!assignment) return res.status(404).json({ error: { message: 'Assignment not found' } });
  const { status, remarks, revision_required_by } = req.body || {};
  if (status !== 'needs_revision') {
    return res.status(422).json({
      error: { message: `Unsupported review status "${status}". Only needs_revision is allowed.` },
    });
  }
  if (!remarks || !remarks.trim()) {
    return res.status(422).json({ error: { message: 'Remarks are required.' } });
  }
  assignment.review_status = 'needs_revision';
  assignment.admin_remarks = remarks;
  assignment.revision_required_by = revision_required_by;
  const review = {
    id: `review-${reviews.length + 1}`,
    activity_id: assignment.activity_id,
    assignment_id: assignment.id,
    reviewed_by_user_id: 'user-1',
    reviewed_by_name: 'Admin User',
    status: 'needs_revision',
    reviewed_date: new Date().toISOString(),
    remarks,
    revision_required_by,
  };
  reviews.push(review);
  res.status(201).json(review);
});

// Admin verifies a submission (terminal success state).
app.post('/assignments/:id/verify', (req, res) => {
  const assignment = assignments.find((a) => a.id === req.params.id);
  if (!assignment) return res.status(404).json({ error: { message: 'Assignment not found' } });
  const remarks = req.body?.remarks;
  assignment.review_status = 'verified';
  assignment.status = 'verified';
  assignment.verified_date = new Date().toISOString();
  assignment.verified_by_user_id = 'user-1';
  assignment.verified_by_name = 'Admin User';
  if (remarks) assignment.admin_remarks = remarks;
  reviews.push({
    id: `review-${reviews.length + 1}`,
    activity_id: assignment.activity_id,
    assignment_id: assignment.id,
    reviewed_by_user_id: 'user-1',
    reviewed_by_name: 'Admin User',
    status: 'verified',
    reviewed_date: new Date().toISOString(),
    remarks,
  });
  res.json(assignment);
});

// Review history for an assignment — service expects { reviews: [...] }.
app.get('/assignments/:id/reviews', (req, res) => {
  res.json({ reviews: reviews.filter((r) => r.assignment_id === req.params.id) });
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
