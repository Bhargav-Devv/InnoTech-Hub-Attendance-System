# ITH Attendance Mock Backend Server

A simple Express-based mock API server for testing the ITH Attendance frontend without a real backend.

## Features

✅ Demo user authentication (admin & member roles)  
✅ Activities CRUD operations  
✅ Member assignments with accept/decline  
✅ Activity templates  
✅ CORS enabled for frontend development  

## Quick Start

### 1. Install Dependencies

```bash
cd mock-server
npm install
```

### 2. Start the Server

```bash
npm start
```

The server will run on **http://localhost:8000**

### 3. Start the Frontend

In another terminal:

```bash
cd ..
npm run dev
```

## Demo Credentials

| Role   | Email                | Password |
|--------|---------------------|----------|
| Admin  | admin@example.com   | demo123  |
| Member | member@example.com  | demo123  |

## Available Data

### Activities (3 pre-loaded)
- Community Cleanup Event (community_service, high priority)
- Food Bank Volunteer Drive (community_service, medium priority)
- Safety Training Workshop (training, urgent priority)

### Assignments (2 pre-loaded)
- Member user has 2 assignments (1 pending, 1 accepted)

### Templates (2 pre-loaded)
- Community Service Template
- Training Session Template

## API Endpoints

### Authentication
- `POST /auth/login` - Login with email/password
- `GET /auth/me` - Get current user
- `POST /auth/logout` - Logout

### Activities
- `GET /activities` - List all activities
- `GET /activities/:id` - Get single activity
- `POST /activities` - Create new activity

### Assignments
- `GET /member/assignments` - List member's assignments
- `GET /assignments/:id` - Get single assignment
- `POST /assignments/:id/accept` - Accept assignment
- `POST /assignments/:id/decline` - Decline assignment

### Templates
- `GET /templates` - List all templates
- `GET /templates/:id` - Get single template
- `POST /activities/apply-template` - Create activity from template

### Evidence
- `GET /activities/:id/evidence` - List evidence (returns empty)
- `POST /activities/:id/evidence` - Upload evidence (mock)

### Reports
- `GET /reports` - List reports (returns empty)

## Development

To auto-restart on changes:

```bash
npm run dev
```

## Extending the Mock Server

To add more demo data or endpoints, edit `server.js`:

1. Add data to the arrays at the top (users, activities, assignments, templates)
2. Add new routes using Express syntax
3. Restart the server

## Troubleshooting

**Frontend shows "Unable to reach server":**
- Make sure mock server is running on port 8000
- Check `.env` has `VITE_API_BASE_URL=http://localhost:8000`
- Restart frontend after changing .env

**Port 8000 already in use:**
- Change PORT in `server.js` line 10
- Update `VITE_API_BASE_URL` in frontend `.env`
- Restart both servers

## Production Note

⚠️ This is a **development-only** mock server. Do not use in production!

For production, connect to the real ITH Attendance backend API.
