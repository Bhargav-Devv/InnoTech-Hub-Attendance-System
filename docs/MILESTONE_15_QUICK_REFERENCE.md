# Milestone 15 Quick Reference Guide

## For Developers: Component & Hook Usage

### Evidence Capture

```tsx
import { EvidenceCapture } from '@/pages/member'

// Route: /member/activities/:id/evidence
// Automatically gets activity ID from route params
<EvidenceCapture />
```

### Evidence Gallery

```tsx
import { EvidenceGallery } from '@/components/evidence/EvidenceGallery'
import { useEvidenceGalleryQuery } from '@/hooks/use-evidence-upload'

const { data: evidence, isLoading, error } = useEvidenceGalleryQuery(activityId)

<EvidenceGallery 
  evidence={evidence}
  isLoading={isLoading}
  error={error}
/>
```

### Upload Evidence

```tsx
import { useEvidenceUpload } from '@/hooks/use-evidence-upload'

const { mutate: uploadEvidence, isPending } = useEvidenceUpload(activityId)

uploadEvidence({
  files: [file1, file2, ...]
})
```

### Offline State

```tsx
import { useOfflineState } from '@/hooks/use-offline-state'

const isOffline = useOfflineState()
// Returns true when offline
```

### Offline Indicator

```tsx
import { OfflinePendingIndicator } from '@/components/evidence/OfflinePendingIndicator'

<OfflinePendingIndicator
  isOffline={isOffline}
  hasPending={hasPending}
  pendingCount={count}
  isSyncing={syncing}
/>
```

### Synchronization

```tsx
import { useSynchronization } from '@/hooks/use-synchronization'

const { mutate: sync, isPending: isSyncing } = useSynchronization(activityId)
sync() // Triggers sync manually
```

### Auto-Sync on Connect

```tsx
import { useAutoSyncOnConnect } from '@/hooks/use-synchronization'

const { isSyncing } = useAutoSyncOnConnect(activityId)
// Automatically syncs when connectivity restored
```

---

## For Product Managers: User Workflows

### Workflow 1: Add Evidence (Online)

1. Member navigates to activity detail
2. Member clicks "Add Evidence" button
3. Evidence capture interface opens
4. Member:
   - Takes photo/video OR
   - Selects from gallery OR
   - Picks files
5. Member sees preview of selected items
6. Member clicks "Upload"
7. System shows upload progress
8. Evidence appears in gallery as "Synced" ✅

### Workflow 2: Add Evidence (Offline)

1. Member is offline
2. Member clicks "Add Evidence"
3. System shows "You are offline" banner
4. Member captures evidence
5. Member clicks "Upload"
6. System stores evidence locally (IndexedDB)
7. Evidence appears with "Pending" badge
8. OfflinePendingIndicator shows pending count
9. When member comes back online:
   - System automatically syncs
   - Evidence uploads to server
   - Badge changes to "Synced" ✅

### Workflow 3: Upload Fails & Retry

1. Member uploads evidence
2. Network error occurs
3. System shows error message
4. File marked "Failed"
5. Retry button appears
6. Member clicks "Retry"
7. System re-uploads the failed file
8. Success → marked "Synced" ✅

### Workflow 4: View Evidence

1. Member navigates to activity detail
2. Evidence gallery displays all evidence
3. Member clicks on photo/video to view fullscreen
4. Photo shows in fullscreen
5. Video plays with controls (play, pause, volume, seek)
6. Member can see sync status of each item:
   - ✅ Synced (checkmark)
   - ⏳ Pending (yellow badge)
   - ⚠️ Failed (red badge)

---

## API Contract

### Upload Evidence

```
POST /activities/:id/evidence
Content-Type: multipart/form-data

Request:
  files: File[] (array of File objects)
  activity_id: string

Response (200):
  {
    "evidence": [
      {
        "id": "evidence-123",
        "activity_id": "activity-456",
        "file_type": "photo",
        "file_name": "photo.jpg",
        "file_size": 1024000,
        "mime_type": "image/jpeg",
        "url": "https://storage.example.com/evidence-123",
        "created_at": "2026-08-02T10:30:00Z",
        "synchronized_at": "2026-08-02T10:30:05Z",
        "upload_status": "succeeded"
      }
    ]
  }
```

### Get Evidence

```
GET /activities/:id/evidence

Response (200):
  {
    "evidence": [
      { ... same structure as above ... }
    ]
  }
```

### Sync Pending

```
POST /evidence/sync
Content-Type: application/json

Request:
  {
    "pending_evidence": [
      {
        "local_id": "local-123",
        "activity_id": "activity-456",
        "file_type": "photo",
        "file_name": "photo.jpg",
        "file_size": 1024000,
        "mime_type": "image/jpeg"
      }
    ]
  }

Response (200):
  {
    "success": true,
    "synced_count": 2,
    "failed_count": 0,
    "lost_evidence_count": 0,
    "errors": []
  }
```

---

## Configuration

### Evidence Limits

File: `src/pages/member/evidence/EvidenceCapture.tsx`

```typescript
const EVIDENCE_LIMITS = {
  max_photos: 10,           // Maximum photos per submission
  max_videos: 2,            // Maximum videos per submission
  max_video_duration: 60,   // Maximum video duration in seconds
  max_file_size: 50 * 1024 * 1024, // 50 MB per file
}
```

**To change limits**:
1. Edit `EVIDENCE_LIMITS` object
2. Recompile
3. Backend must also enforce same limits

### Offline Storage

File: `src/lib/db/offline-db.ts`

**Database**: IndexedDB
**Name**: `ith-volunteering-offline`
**Stores**: 
- `pending_evidence` — Evidence files waiting to sync
- `pending_updates` — Progress updates waiting to sync

**Typical Capacity**: 50+ MB (varies by browser/device)

---

## Testing Checklist

### Manual Test: Online Workflow

- [ ] Navigate to activity
- [ ] Click "Add Evidence"
- [ ] Select photos from camera
- [ ] Select videos from gallery
- [ ] See previews of selections
- [ ] See limit counters
- [ ] Click Upload
- [ ] See progress bars
- [ ] Evidence appears in gallery
- [ ] Status shows "Synced" ✅

### Manual Test: Offline Workflow

- [ ] Toggle offline (DevTools → Network → Offline)
- [ ] See "You are offline" banner
- [ ] Capture evidence
- [ ] Click Upload
- [ ] Evidence stored locally
- [ ] Status shows "Pending"
- [ ] See OfflinePendingIndicator
- [ ] Go back online (DevTools → Network → Online)
- [ ] See "Syncing..." message
- [ ] Evidence automatically syncs
- [ ] Status changes to "Synced" ✅

### Manual Test: Error Handling

- [ ] Simulate upload failure
- [ ] See error message
- [ ] See "Failed" status
- [ ] Click "Retry"
- [ ] Upload succeeds
- [ ] Status changes to "Synced" ✅

### Manual Test: Gallery

- [ ] View evidence gallery
- [ ] Click photo
- [ ] See fullscreen view
- [ ] Click video
- [ ] See video player with controls
- [ ] Video plays/pauses/seeks

### Manual Test: Limits

- [ ] Add 10 photos
- [ ] Try to add 11th photo
- [ ] See "Maximum photos reached" message
- [ ] Cannot add more photos
- [ ] Add 2 videos
- [ ] Try to add 3rd video
- [ ] See "Maximum videos reached" message
- [ ] Add video > 60 seconds
- [ ] See "Video too long" error
- [ ] Cannot add video

---

## Troubleshooting

### Evidence Not Appearing in Gallery

**Check**:
1. Are you assigned to the activity?
2. Is the activity status allowing evidence?
3. Has upload completed successfully?
4. Check browser console for errors
5. Try refreshing the page

**Fix**:
- Verify activity access
- Check API response in DevTools
- Reload page to refresh gallery cache

### Upload Fails with 413 Error

**Issue**: File too large

**Fix**:
- Max file size is 50 MB
- Check file size before upload
- Contact admin if size limit needs increase

### Evidence Stuck in "Pending"

**Issue**: Offline storage not syncing

**Fix**:
1. Check if online (look for offline indicator)
2. Toggle offline/online in DevTools
3. Check browser console for sync errors
4. Clear browser cache and retry
5. Try uploading fresh evidence

### IndexedDB Not Working

**Issue**: Browser doesn't support IndexedDB or quota exceeded

**Fix**:
1. Use modern browser (all major browsers support IndexedDB)
2. Clear browser cache to free space
3. Check DevTools → Application → IndexedDB
4. Manually clear offline storage if needed

---

## Performance Tips

### For Users

- ✅ Compress videos before uploading (< 30s, < 10 MB)
- ✅ Use good lighting for photos (better image quality)
- ✅ Stay online when possible (faster upload)
- ✅ Check offline indicator before uploading large files

### For Developers

- ✅ Evidence cache: 30 second stale time
- ✅ IndexedDB: Handles up to 50+ MB per activity
- ✅ Upload batch size: No technical limit
- ✅ Browser storage: Regularly cleared of succeeded items

---

## Accessibility

### Keyboard Navigation

- Tab to cycle through controls
- Enter to activate buttons
- Space to toggle checkboxes
- Arrow keys in video controls

### Screen Readers

- All buttons have ARIA labels
- Images have alt text
- Form fields have labels
- Status messages announced

### Mobile Friendly

- Touch-friendly buttons (min 44x44px)
- Responsive grid (1 col phone, 2 col tablet, 3+ col desktop)
- Large touch targets for photo/video actions

---

## Browser Support

**Tested & Supported**:
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

**Required Features**:
- IndexedDB (for offline support)
- File API (for file selection)
- Media API (for video duration)
- Fetch API (for uploads)

---

## Release Notes

**Version**: 1.0  
**Release Date**: August 2, 2026  
**Status**: PRODUCTION READY

**Features**:
- Evidence capture (photos & videos)
- Client-side limits (10 photos, 2 videos, 60s video duration)
- Upload progress tracking
- Evidence gallery with fullscreen viewing
- Offline pending state management
- Automatic synchronization on reconnect
- Lost evidence detection
- Full accessibility support
- Mobile-responsive design

**Breaking Changes**: None (pure feature addition)

**Migration**: None required

---

**For full technical details, see**: [MILESTONE_15_IMPLEMENTATION_COMPLETE.md](./MILESTONE_15_IMPLEMENTATION_COMPLETE.md)

