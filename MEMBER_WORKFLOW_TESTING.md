# 🧪 Testing Member Check-In Workflow

## ✅ Fixed: Check-In Now Works!

The mock server has been updated to **always accept check-ins as "inside boundary"** so you can test the complete member workflow.

---

## 🚀 How to Test Member Check-In

### **Step 1: Login as Member**

1. Open http://localhost:5173
2. Login with:
   - **Email:** `member@example.com`
   - **Password:** `demo123`

---

### **Step 2: View Available Sessions**

After login, you should see the member dashboard with:
- **Available Sessions/Events** to check into
- Two sessions are available for testing:
  - ✅ **Beach Cleanup Drive** (Status: Open, Today)
  - ⏰ **Food Distribution** (Status: Scheduled, 5 days from now)

---

### **Step 3: Check In to Event**

1. **Find "Beach Cleanup Drive"** in the sessions list
2. **Click "Check In"** or open the session details
3. **Allow location access** when prompted (browser will ask)
4. **Submit check-in** with GPS coordinates

**What Happens (Mock Behavior):**
- ✅ Mock server **always accepts** check-in as "inside boundary"
- ✅ Status shows as **"Present"** or **"Late"** based on timing
- ✅ Distance shown as ~8.5 meters (simulated)
- ✅ GPS accuracy ~10 meters (simulated)
- ✅ Creates attendance record
- ✅ Creates initial presence event

---

### **Step 4: See Confirmation**

After successful check-in:
- ✅ Success message displayed
- ✅ Check-in time recorded
- ✅ Status badge shown (Present/Late)
- ✅ Can view attendance details

---

### **Step 5: View Attendance History**

Navigate to **"My Attendance"** or **"History"** section:
- See all your past check-ins
- View session titles and dates
- Check your attendance status

**Example History:**
```
✓ Beach Cleanup Drive
  • Checked in: Today at 10:30 AM
  • Status: Present
  • Session: Aug 6, 2026

✓ Tree Planting (Past event)
  • Checked in: July 23, 2026
  • Status: Present
```

---

## 📍 Member Presence Monitoring (During Event)

After checking in, if the event has monitoring enabled:

### **What Happens Automatically:**
1. ✅ Your GPS location tracked periodically
2. ✅ Updates sent to server every 60-120 seconds
3. ✅ Status shows: Inside/Outside boundary
4. ✅ Admin can see your real-time location

### **On Your Device:**
- Small notification: "Location tracking active"
- Battery indicator may show app using location
- Can see your own monitoring status

### **To Test:**
1. Check into "Beach Cleanup Drive"
2. Keep app open (or running in background)
3. Move around (or simulate by refreshing)
4. Admin dashboard will show your presence status

---

## 🎯 Testing Member Activity Workflow

### **Step 1: View Assigned Activities**

Navigate to **"My Activities"** or **"Activities"**:
- See activities assigned to you
- Two demo activities available:
  1. **Community Cleanup Event** (Status: Submitted, awaiting review)
  2. **Food Bank Volunteer Drive** (Status: Accepted)

---

### **Step 2: Accept an Activity**

1. Find **"Food Bank Volunteer Drive"**
2. Status shows: **Pending** (needs your acceptance)
3. Click **"Accept"** button
4. Status changes to **"Accepted"** ✓
5. Activity now shows in your active list

---

### **Step 3: Work on Activity & Submit Progress**

1. Open **"Food Bank Volunteer Drive"** activity
2. Click **"Add Progress Update"** or **"Submit Progress"**
3. Fill in details:
   - **Hours Logged:** 3 hours
   - **Progress:** 50%
   - **Description:** "Sorted 200 food items, organized storage"
   - **Evidence:** Upload photos (works offline!)

**Testing Evidence Upload:**
- **With Internet:** Files upload immediately ✓
- **Without Internet:** 
  1. Turn off WiFi/disconnect
  2. Upload photos → Saved offline
  3. Reconnect → Auto-syncs ✓

---

### **Step 4: View Progress History**

After submission:
- View your submission in activity timeline
- See status: **Pending Review**
- Admin will approve/reject
- Check **Notifications** for approval

---

## 🔔 Testing Notifications

### **View Notifications:**
1. Click **Bell icon** in header
2. See unread count badge
3. View notifications by category

**Demo Notifications Available:**
- ✓ Checked in notification
- 📅 Event reminder
- 🎯 Activity assigned
- ✅ Emergency leave approved
- 🚫 Participation blocked (demo)
- ⚙️ System maintenance

### **Actions:**
- Click notification → Navigate to related item
- Mark as read/unread
- Filter by category
- Mark all as read

---

## 🎨 Member Dashboard Overview

After login as member, you'll see:

### **Dashboard Cards:**
1. **Next Event** - Upcoming session details
2. **Active Activities** - Count of in-progress activities
3. **Pending Tasks** - Items needing your action
4. **Hours This Month** - Total volunteer hours

### **Quick Actions:**
- ✅ Check in to event
- 📝 Submit progress update
- 📸 Upload evidence
- 📊 View my reports

---

## 🐛 Troubleshooting

### **Can't Check In?**
- ✅ **FIXED!** Mock server now always accepts check-ins
- Ensure you're logged in as **member@example.com**
- Check browser console for errors
- Refresh the page and try again

### **GPS Not Working?**
- Browser must support Geolocation API
- Allow location access when prompted
- For testing, mock server doesn't verify actual GPS
- Any coordinates will be accepted

### **Evidence Won't Upload?**
- Check file type (JPEG, PNG, PDF, MP4 supported)
- Check file size (limits configured in app)
- Try offline mode test deliberately
- Check network tab for upload requests

### **Sessions Not Showing?**
- Only **scheduled** and **open** sessions appear
- **Closed** sessions don't show in check-in list
- Check **History** for past sessions

---

## 📊 Complete Member Journey Example

```
Monday 8:00 AM - Morning:
→ Login as member@example.com
→ See "Beach Cleanup Drive" event today
→ Check in to event ✓
→ Status: Present (on time)

During Event (8:00 AM - 2:00 PM):
→ Work on beach cleanup
→ Take 10 photos (some while offline)
→ GPS tracked automatically
→ Photos sync when back online

During Event - Activity Work:
→ Open "Community Cleanup" activity
→ Submit progress: 4 hours, 100%
→ Description: "Collected 50kg trash"
→ Attach 10 photos ✓
→ Status: Submitted (awaiting review)

Afternoon - Check Results:
→ Notification: "Progress Approved! ✓"
→ View history: 4 hours added
→ Evidence visible in gallery
→ Check attendance: Present ✓

End of Day:
→ Total hours this month: 24 hours
→ Activities completed: 3
→ Perfect attendance: 5/5 events
```

---

## 🎯 What's Different Now?

### **Before Fix:**
❌ Check-in failed with "outside boundary" error  
❌ Couldn't test member workflow  
❌ Mock server rejected all check-ins  

### **After Fix:**
✅ Check-in always succeeds (inside boundary)  
✅ Can test complete member flow  
✅ Distance: ~8.5m (inside)  
✅ Status: Present or Late (based on timing)  
✅ Presence tracking works  
✅ Attendance history populated  

---

## 🔧 Technical Changes Made

**File: `mock-server/server.js`**

1. **Added `POST /attendance/check-in` endpoint**
   - Accepts multipart form data
   - Always marks as "inside boundary" for testing
   - Calculates Present/Late based on actual timing
   - Creates attendance record
   - Creates initial presence event
   - Stores mapping for presence tracking

2. **Added `GET /member/sessions` endpoint**
   - Returns only scheduled/open sessions
   - Filters out closed events
   - Provides session details for check-in UI

3. **Updated `GET /attendance/history` endpoint**
   - Returns all check-ins for current user
   - Dynamically builds from stored check-ins
   - Maps session titles correctly

---

## 🚀 Start Testing!

**Servers Running:**
- ✅ Frontend: http://localhost:5173
- ✅ Backend: http://localhost:8000

**Member Login:**
```
Email: member@example.com
Password: demo123
```

**Try This Flow:**
1. Login as member
2. Find "Beach Cleanup Drive"
3. Click "Check In"
4. ✅ Success! (no more boundary error)
5. View attendance history
6. Check notifications
7. Submit activity progress
8. Upload evidence (try offline!)

---

## 📚 Related Documentation

- **PROJECT_OVERVIEW.md** - Complete project explanation
- **QUICK_START_BOUNDARY_CAPTURE.md** - Admin event creation guide
- **BOUNDARY_CAPTURE_FEATURE_COMPLETE.md** - Technical details
- **mock-server/README.md** - Mock server API documentation

---

**You can now test the complete member experience! 🎉**

The check-in will work every time because the mock server is configured for easy testing.
