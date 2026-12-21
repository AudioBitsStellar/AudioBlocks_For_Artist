# Service Layer & API Endpoints Documentation

This document provides complete documentation for the frontend service layer located at `app/src/services/`. The service layer encapsulates API endpoints, HTTP requests, payload and response shapes, and React Query custom hooks used throughout AudioBlocks For Artist.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Service Modules](#service-modules)
   - [1. Album Service (`albumService.ts`)](#1-album-service-albumservicets)
   - [2. Analytics Service (`analyticsService.ts`)](#2-analytics-service-analyticsservicets)
   - [3. Artist Service (`artistServices.ts`)](#3-artist-service-artistservicets)
   - [4. Auth Service (`authService.ts`)](#4-auth-service-authservicets)
   - [5. Earnings Service (`earningsService.ts`)](#5-earnings-service-earningsservicets)
   - [6. Events Service (`eventsService.ts`)](#6-events-service-eventsservicets)
   - [7. Merch Service (`merchService.ts`)](#7-merch-service-merchservicets)
   - [8. Message Service (`messageService.ts`)](#8-message-service-messageservicets)
   - [9. Notification Preferences Service (`notificationPreferences.ts`)](#9-notification-preferences-service-notificationpreferencests)
   - [10. On-chain Service (`onchainService.ts`)](#10-on-chain-service-onchainservicets)
   - [11. Overview Service (`overviewService.ts`)](#11-overview-service-overviewservicets)
   - [12. Royalty Distribution Service (`royaltyDistributionService.ts`)](#12-royalty-distribution-service-royaltydistributionservicets)
   - [13. Scheduled Release Service (`scheduledReleaseService.ts`)](#13-scheduled-release-service-scheduledreleaseservicets)
   - [14. Upload Service (`uploadService.ts`)](#14-upload-service-uploadservicets)
   - [15. Verification Service (`verificationService.ts`)](#15-verification-service-verificationservicets)
   - [16. Track Service (`trackService.ts`)](#16-track-service-trackservicets)
   - [17. Artist Directory Service (`artistDirectoryService.ts`)](#17-artist-directory-service-artistdirectoryservicets)
   - [Track Visibility (`trackVisibilityService.ts`)](#track-visibility-trackvisibilityservicets)
3. [Caching Strategy](#caching-strategy)
4. [Optimistic Updates](#optimistic-updates)
5. [Standard Error Handling & Toast Normalization](#standard-error-handling--toast-normalization)
6. [Additional Service Modules](#additional-service-modules)

---

## Architecture Overview

All services utilize custom React Query abstractions (`useGet`, `usePost`, `usePut`, `useDelete`) built on top of an Axios instance (`@/api/axios`). API endpoint constants are stored in `@/api/api-endpoint.ts`.

- **Caching & Stale Times**: Every dashboard read takes its `staleTime` from one central policy — see [Caching Strategy](#caching-strategy).
- **Mock Data Fallbacks**: Surfaces check `featureFlags` (`@/lib/featureFlags.ts`) when API endpoints are not yet deployed or in preview environments.
- **Normalization**: Errors are normalized through `normalizeError` to guarantee status code handling (400, 401, 403, 404, 422, 500) and toast notifications.

---

## Service Modules

### 1. Album Service (`albumService.ts`)

Manages fetching artist album collections.

#### Hooks & Endpoints

##### `useGetAlbums(enabled?: boolean)`
- **Endpoint**: `GET /api/v1/albums`
- **Params**: `enabled` (boolean, default `true`) — controls query execution.
- **Cache Stale Time**: 2 minutes (`DASHBOARD_CACHE.albums`).
- **Response Shape**: `AlbumsResponse`
  ```typescript
  interface Album {
    id: string | number;
    title: string;
    artistName?: string;
    artist?: string;
    coverArtUrl?: string;
    releaseDate?: string;
    trackCount?: number;
    type?: string;
  }
  interface AlbumsResponse {
    data: Album[];
    message?: string;
  }
  ```

---

### 2. Analytics Service (`analyticsService.ts`)

Provides streaming analytics, play trends, and demographic metrics.

#### Hooks & Endpoints

##### `useGetAnalyticsSummary()`
- **Endpoint**: `GET /api/v1/analytics/summary`
- **Response Shape**:
  ```typescript
  interface AnalyticsSummaryResponse {
    totalPlays: number;
    uniqueListeners: number;
    totalRevenue: number;
    topTrack: string;
  }
  ```

##### `useGetAnalyticsPlayTrends(period: "7d" | "30d" | "90d" | "1y")`
- **Endpoint**: `GET /api/v1/analytics/trends?period={period}`
- **Response Shape**:
  ```typescript
  interface PlayTrendPoint {
    date: string;
    plays: number;
  }
  interface AnalyticsPlayTrendsResponse {
    trends: PlayTrendPoint[];
  }
  ```

##### `useGetAnalyticsGeographic()`
- **Endpoint**: `GET /api/v1/analytics/geographic`
- **Response Shape**: Array of regional listener breakdowns:
  ```typescript
  interface GeoMetric {
    country: string;
    listeners: number;
    percentage: number;
  }
  ```

---

### 3. Artist Service (`artistServices.ts`)

Handles artist profile queries and profile updates.

#### Hooks & Endpoints

##### `useGetArtistProfile(enabled: boolean)`
- **Endpoint**: `GET /api/v1/user/profile`
- **Cache Stale Time**: `0` (refetched on mount).
- **Response Shape**:
  ```typescript
  interface AuthUser {
    id: string;
    name: string;
    email: string;
    bio?: string;
    avatarUrl?: string;
    verified?: boolean;
    socials?: Record<string, string>;
  }
  interface ArtistProfileResponse {
    user: AuthUser;
  }
  ```

##### `useUpdateArtistProfile()`
- **Endpoint**: `PUT /api/v1/user/profile`
- **Payload Shape**: `updateProfilePayload`
  ```typescript
  interface updateProfilePayload {
    name?: string;
    bio?: string;
    avatarUrl?: string;
    socials?: Record<string, string>;
  }
  ```
- **Response Shape**: `{ message?: string }`

---

### 4. Auth Service (`authService.ts`)

Handles authentication authentication operations: signup, login, session termination.

#### Hooks & Endpoints

##### `useLogin()`
- **Endpoint**: `POST /api/v1/auth/login`
- **Payload**: `{ email: string; password: string }`
- **Response**: `{ token: string; user: AuthUser }`

##### `useSignup()`
- **Endpoint**: `POST /api/v1/auth/signup`
- **Payload**: `{ email: string; password: string; name: string }`
- **Response**: `{ message: string; user: AuthUser }`

##### `useLogout()`
- **Endpoint**: `POST /api/v1/auth/logout`
- **Response**: `{ message: string }`

---

### 5. Earnings Service (`earningsService.ts`)

Royalty earnings for the overview chart, and platform revenue.

#### Hooks & Endpoints

##### `useGetRoyaltyPayouts(enabled?: boolean)`
- **Endpoint**: `GET /api/royalty-payouts/export` (artist-authenticated CSV, #47)
- **Returns**: the React Query state plus `records: RoyaltyPayoutRecord[]`, parsed from the CSV
  ```typescript
  interface RoyaltyPayoutRecord {
    id: string;
    saleEventId: string;
    status: "pending" | "reconciled" | "discrepancy" | string;
    asset: string;     // "XLM" for the backend's default `stroops`
    amount: number;    // gross sale amount in whole units of `asset`
    createdAt: string; // ISO timestamp
  }
  ```
- Aggregate with `summarizeEarnings(records, asset, months)` from
  `src/utils/royaltyEarnings.ts`: monthly reconciled and pending totals for one
  asset. Discrepancy records are excluded, and assets are never summed together.
- Amounts are gross sale amounts before collaborator splits, matching the
  backend's `revenueStroops`.

##### `useGetPlatformRevenue(enabled?: boolean)`
- **Endpoint**: `GET /api/artist/earnings/platforms` (not yet on the backend)
- **Response Shape**: `PlatformRevenueResponse`

---

### 6. Events Service (`eventsService.ts`)

Manages ticketed events, show schedules, and check-ins.

#### Hooks & Endpoints

##### `useGetEvents()`
- **Endpoint**: `GET /api/v1/events`
- **Response Shape**: `EventItem[]`

##### `useCreateEvent()`
- **Endpoint**: `POST /api/v1/events`
- **Payload**:
  ```typescript
  interface CreateEventPayload {
    title: string;
    price: string;
    tickets: string;
    date: string;
    time: string;
    image: string;
    description?: string;
  }
  ```

##### `useUpdateEvent(id: number | string)`
- **Endpoint**: `PUT /api/v1/events/{id}`

##### `useDeleteEvent(id: number | string)`
- **Endpoint**: `DELETE /api/v1/events/{id}`

---

### 7. Merch Service (`merchService.ts`)

Handles merchandise inventory, drop listings, and pricing.

#### Hooks & Endpoints

##### `useGetMerches()`
- **Endpoint**: `GET /api/v1/merch`
- **Response Shape**:
  ```typescript
  interface MerchItem {
    id: number;
    title: string;
    detail: string;
    date: string;
    time: string;
    price: string;
    image: string;
  }
  interface MerchResponse {
    items: MerchItem[];
    metrics: { label: string; value: string; descriptor: string; gradient: string }[];
  }
  ```

##### `useCreateMerch()`
- **Endpoint**: `POST /api/v1/merch`

##### `useUpdateMerch(id: number)`
- **Endpoint**: `PUT /api/v1/merch/{id}`

##### `useDeleteMerch(id: number)`
- **Endpoint**: `DELETE /api/v1/merch/{id}`

---

### 8. Message Service (`messageService.ts`)

Supports direct messaging and fan chat communications.

#### Hooks & Endpoints

##### `useGetConversations()`
- **Endpoint**: `GET /api/v1/messages/conversations`

##### `useGetMessages(conversationId: string)`
- **Endpoint**: `GET /api/v1/messages/{conversationId}`

##### `useSendMessage()`
- **Endpoint**: `POST /api/v1/messages/send`
- **Payload**: `{ conversationId: string; content: string }`

##### `useMarkRead()`
- **Endpoint**: `POST /api/v1/messages/read`
- **Payload**: `{ conversationId: string }`

---

### 9. Notification Preferences Service (`notificationPreferences.ts`)

Manages user email and push notification toggles.

#### Hooks & Endpoints

##### `useGetNotificationPreferences()`
- **Endpoint**: `GET /api/v1/user/notifications/preferences`

##### `useUpdateNotificationPreferences()`
- **Endpoint**: `PUT /api/v1/user/notifications/preferences`
- **Payload**:
  ```typescript
  interface NotificationPreferencesPayload {
    emailAlerts: boolean;
    pushNotifications: boolean;
    marketingEmails: boolean;
  }
  ```

---

### 10. On-Chain Service (`onchainService.ts`)

Interacts with Soroban smart contracts for track minting, profile setup, and asset transfers on Stellar.

#### Hooks & Endpoints

##### `useGetOnchainProfile()`
- **Endpoint**: `GET /api/v1/onchain/profile`

##### `useSetupOnchainProfile()`
- **Endpoint**: `POST /api/v1/onchain/setup`
- **Payload**: `{ publicKey: string; artistHandle: string }`

##### `useMintSong()`
- **Endpoint**: `POST /api/v1/onchain/mint`
- **Payload**: `{ songId: string; title: string; ipfsCid: string }`

##### `useTransferSong()`
- **Endpoint**: `POST /api/v1/onchain/transfer`
- **Payload**: `{ songId: string; recipientPublicKey: string }`

---

### 11. Overview Service (`overviewService.ts`)

Provides high-level dashboard metrics (KPIs, recent activity).

#### Hooks & Endpoints

##### `useGetOverviewSummary()`
- **Endpoint**: `GET /api/v1/overview/summary`

##### `useGetOverviewActivity()`
- **Endpoint**: `GET /api/v1/overview/activity`

---

### 12. Royalty Distribution Service (`royaltyDistributionService.ts`)

Distributes streaming royalties among collaborators.

#### Hooks & Endpoints

##### `useGetRoyaltyDistributions()`
- **Endpoint**: `GET /api/v1/royalties/distributions`

##### `useDistributeRoyalties()`
- **Endpoint**: `POST /api/v1/royalties/distribute`
- **Payload**: `{ songId: string; splits: { recipient: string; percentage: number }[] }`

---

### 13. Scheduled Release Service (`scheduledReleaseService.ts`)

Schedules future track and album releases.

#### Hooks & Endpoints

##### `useGetScheduledReleases()`
- **Endpoint**: `GET /api/v1/releases/scheduled`

##### `useScheduleRelease()`
- **Endpoint**: `POST /api/v1/releases/schedule`
- **Payload**: `{ trackId: string; releaseDate: string }`

---

### 14. Upload Service (`uploadService.ts`)

Handles chunked audio file uploads, cover image processing, and IPFS metadata assembly.

#### Hooks & Endpoints

##### `useUploadChunk()`
- **Endpoint**: `POST /api/v1/upload/chunk`
- **Payload**: `FormData` (`fileId`, `chunkIndex`, `chunk`)

##### `useUploadCover()`
- **Endpoint**: `POST /api/v1/upload/cover`
- **Payload**: `FormData` (`fileId`, `cover`)

##### `useFinalizeUpload()`
- **Endpoint**: `POST /api/v1/upload/finalize`
- **Payload**: `{ fileId: string; totalChunks: number; title: string; description: string; genre: string; composers: string; coverArtPath: string; visibility?: "public" | "unlisted" | "private" }`
- **Visibility (#458)**: the upload form sends `private` unless the artist picks otherwise — a track nobody has heard yet has no reason to be discoverable. See [Track Visibility](#track-visibility-trackvisibilityservicets).
- **Response**: `FinalizeSongResponse` `{ data: { id: string; ipfsHash?: string } }`
- **Cache invalidation**: overview, statistics and recent-activity queries (`SONG_PUBLISHED_INVALIDATIONS`).

##### `useSuggestTags()` (#542)
- **Endpoint**: `POST /api/song/upload/suggest-tags` with `{ title, description }`.
- **Response**: `{ success, data: { tags: string[]; genres: string[] } }`. The lists are empty when the backend's AI feature is off.
- **Silent**: there is no success or error toast. Use it through `useTagSuggestions(title, description)` (`src/hooks/useTagSuggestions.ts`):
  - requests are debounced by 800 ms;
  - it asks once per distinct input;
  - a 429 or 503 (budget or kill switch) hides suggestions for the rest of the session.
- **`AiTagSuggestions`** renders the results as chips that are accept-only, and each can be dismissed. The live upload form offers genres only: it has no tag field, and the backend stores no song tags yet (`SONG_ENDPOINTS.TAGS` is missing on the backend).

##### Processing after finalize (#543)
`finalize` only queues the song. `SongProcessingProvider` (`src/context/SongProcessingContext.tsx`, mounted in the app provider) then polls `GET /api/song/:id` until `status` becomes `ready` or `failed`:

- The first poll is at 5 s, then each wait is ×1.5, capped at 30 s. Polling stops after 10 minutes, and the song is shown as "taking longer than usual" with a "Check again" action.
- Watched songs are kept in `localStorage` (`audioblocks:song-processing:v1`), so a reload keeps polling.
- `UploadedSongActions` keeps Mint and Transfer locked until the song is `ready`.
- `ProcessingTracksPanel` on My Music shows each song's state. For a failure, it gives `errorReason` in plain language, plus a "Re-upload" link.
- "Retry processing" is not offered: the backend has no endpoint for it yet.

##### Client-side file validation

Files are checked before any bytes are uploaded, using `validateFile()` from `@/utils/fileValidation`. The limits mirror the backend's multer configuration:

| Input | Allowed types | Max size |
|---|---|---|
| Audio (song / album tracks) | MP3, WAV, M4A, AAC, OGG, FLAC, WebM | 200 MB |
| Cover image | JPG, PNG | 5 MB |
| Profile image | JPG, PNG | 2 MB |
| Comment attachment | JPG, PNG, GIF, WebP, PDF, TXT, MP3, WAV | 10 MB |

A rejected file shows an inline `role="alert"` message (or a toast) and is never selected. The shared `FileUpload` component accepts a `validationRules` prop to opt into the same checks.

---

### 15. Verification Service (`verificationService.ts`)

Handles artist identity and account verification requests.

#### Hooks & Endpoints

##### `useGetVerificationStatus()`
- **Endpoint**: `GET /api/v1/verification/status`

##### `useSubmitVerification()`
- **Endpoint**: `POST /api/v1/verification/apply`
- **Payload**: `{ legalName: string; documentType: string; documentUrl: string }`

---

### 16. Track Service (`trackService.ts`)

Edits a track's title, album and visibility with an optimistic UI update (see [Optimistic Updates](#optimistic-updates)).

#### Hooks & Endpoints

##### `useUpdateTrack({ onOptimistic })`
- **Endpoint**: `PATCH /song/:id` (`SONG_ENDPOINTS.UPDATE`)
- **Payload**: `{ id: number | string; title: string; albumName: string; visibility?: TrackVisibility }`
- **Behavior**: `onOptimistic(edit)` applies the change to the caller's state immediately and returns an undo function; on failure the undo runs and an error toast explains the edit was reverted.
- **`visibility` is optional**: an edit that omits it leaves the track's current visibility alone, and `applyTrackEdit()` writes no `visibility` key at all, so title-only edits stay title-only.
- **Mock data**: when `NEXT_PUBLIC_USE_MOCK_DATA=true` (`featureFlags.useMockTracks`) the request is simulated locally instead of calling the API.

---

### Track Visibility (`trackVisibilityService.ts`)

Issue #458: an artist decides who can see a track — `public`, `unlisted` or
`private`. This module holds the *rules* and the artist's *choice*; it is not a
React Query service and opens no network connection.

Enforcement for listeners belongs to the backend. This console renders no
buyer-facing track list (`/artist/[handle]` shows a profile and a `songCount`,
never track rows), so a `private` track cannot be hidden here from someone who
calls the API directly. What this module fixes is the contract the API has to
honour: the field name `visibility` and exactly these three values, sent on the
create and edit payloads.

| Mode | Discoverable | Playable | Shareable |
|---|---|---|---|
| `public` | yes | yes | yes |
| `unlisted` | no | yes, by direct link | yes |
| `private` | no | no | no |

The artist (`viewer: "owner"`) always has all three.

#### Exports

| Function | Purpose |
|---|---|
| `getTrackVisibility({ id, visibility })` | The effective mode: a value carried by the record wins, then the locally stored choice, then `LEGACY_DEFAULT_VISIBILITY`. |
| `setTrackVisibility(id, mode)` / `clearTrackVisibility(id)` | Record or forget the artist's choice; both return whether storage accepted it. |
| `getStoredVisibility(id)` / `listVisibilityOverrides()` | Read back what this browser has stored, per track or all at once. |
| `resolveTrackVisibility(value, fallback?)` / `isTrackVisibility(value)` | Coerce untrusted input (an API field, stored JSON) to a mode. |
| `visibilityPermissions(mode, viewer)` | What that viewer may do with a track in that mode. |
| `filterCatalog(tracks, viewer)` | The subset a viewer is allowed to see — every non-owner listing calls this. |
| `visibilityLabel(mode)` / `describeVisibility(mode)` | The picker label and the one-line explanation shown to the artist. |
| `TRACK_VISIBILITY_OPTIONS` | The three modes with labels and summaries, in the order the pickers show them. |

**Defaults.** A record with no `visibility` reads as `public`
(`LEGACY_DEFAULT_VISIBILITY`) — tracks listed before this setting existed must
not silently disappear. A track being uploaded starts as `private`
(`NEW_TRACK_DEFAULT_VISIBILITY`); an unheard upload has no reason to be
discoverable yet.

**Local persistence.** Choices are kept under
`audioblocks:track-visibility:v1` in `localStorage`, as
`{ [trackId]: { visibility, updatedAt } }`, because no song endpoint carries the
field yet. That is the same stand-in `verificationService.ts` and
`collaboratorService.ts` use. Every entry is validated on read, so a corrupted
record reads as "no choices" rather than throwing; the `updatedAt` stamp is kept
so a later sync can tell a local choice from a stale server value.

### 17. Artist Directory Service (`artistDirectoryService.ts`)

Admin-only artist search/discovery (issue #420). Read-only: it never mutates
artist data, so it only wraps `useGet`. The `admin` account role is read
client-side only to decide whether to render the UI (`isAdminSession()` in
`@/utils/jwt`); the backend remains the real authorization check.

#### Hooks & Endpoints

##### `useSearchArtists(params?: ArtistSearchParams, enabled?: boolean)`
- **Endpoint**: `GET /admin/artists?q=&page=&limit=&status=` (`ADMIN_ARTIST_ENDPOINTS.SEARCH`)
- **Params**: `{ query?: string; page?: number; limit?: number; status?: "all" | "verified" | "pending" | "unverified" }`
- **Cache Stale Time**: `CACHE_TIME.SHORT` (1 minute); the query key is `["admin-artist-directory", params]`.
- **Response Shape**:
  ```typescript
  interface ArtistDirectoryEntry {
    id: string;
    name: string;
    handle: string;
    email?: string;
    profileImage?: string;
    status: "verified" | "pending" | "unverified";
    joinedAt?: string;
    songCount?: number;
    albumCount?: number;
    totalEarnings?: number;
  }
  interface ArtistDirectoryResponse {
    success: boolean;
    data: ArtistDirectoryEntry[];
    meta?: { page: number; limit: number; total: number; totalPages: number };
  }
  ```
- **Notes**: the admin search box debounces its input (`useDebouncedValue`, 300 ms) so typing issues one request per pause, not per keystroke. `toArtistDirectoryEntries()` normalizes the response into a safe array.

### Server-only: Public Artist Profile (`app/src/lib/publicArtistProfile.ts`)

The public `/artist/[handle]` route is server-rendered so its metadata is real
(issue #421). Because the shared axios client is browser-oriented, this module
reads the profile with plain `fetch`.

- **Endpoint**: `GET /artist/public/:handle` (`PUBLIC_ARTIST_ENDPOINTS.PROFILE`)
- **Caching**: `next: { revalidate: 300 }`
- **Returns**: `{ status: "ok", profile }` · `{ status: "not-found" }` · `{ status: "unavailable" }`, so the route can 404 only on a definitive miss and render a `noindex` shell when the API is down.

---

## Caching Strategy

Dashboard reads are cached by React Query. `app/src/api/cachePolicy.ts` is the single source of truth:

| Tier | `staleTime` | Used by |
|---|---|---|
| `NONE` | 0 (refetch on every mount) | artist profile |
| `SHORT` | 1 minute | overview KPIs, analytics, transactions, comments, merch orders |
| `MEDIUM` | 2 minutes | recent activity, albums, fans engagement, events, merch |
| `LONG` | 5 minutes | statistics, earnings, platform revenue (and the app-wide default) |

- **Fresh** data renders straight from the cache with no network request; **stale** data is shown immediately while a fresh copy loads in the background. Unused queries are garbage-collected after 10 minutes (`queryClientInstance.ts`).
- **Invalidation**: mutations invalidate the queries they affect. Finalizing a song upload refreshes the overview, statistics and recent-activity queries; creating an album also refreshes the albums list. Query keys live in `DASHBOARD_QUERY_KEYS` so a mutation can invalidate a query without importing the service that owns it.
- **Session boundary**: `clearQueryCache()` runs after a successful login so one artist's cached data can never be shown to the next.
- To add a new dashboard read, pick a tier in `DASHBOARD_CACHE`, add its key to `DASHBOARD_QUERY_KEYS`, and use both in the service hook.

---

## Optimistic Updates

`useOptimisticMutation` (`@/api/queryClient`) is a PUT/PATCH mutation that updates the UI before the server responds:

1. **On mutate** — cancels in-flight refetches of `queryKey`, snapshots the cache, writes the optimistic value (`applyOptimistic`) and runs `onOptimistic` for state that lives outside the cache.
2. **On error** — restores the snapshot and runs the undo function `onOptimistic` returned, then calls `onError`.
3. **On settle** — invalidates `queryKey` so the cache converges on the server's truth.

`trackService.useUpdateTrack` uses it for track edits in My Music: the new title appears instantly and reverts (with an error toast) if the save fails. Rollback restores only the edited track's fields, so unrelated reorders or edits made meanwhile are kept.

---

## Standard Error Handling & Toast Normalization

All service layer errors are processed through `normalizeError` to guarantee:
- Unified status code extraction (`status` number, `message` string)
- Idempotency to prevent toast duplications on React Query background refetches
- Integration with `useHandleError` for status-code specific error toasts.

---

## Additional Service Modules

The following services are present in `app/src/services/` and are documented here to complete the API reference.

---

### Audit Log Service (`auditLogService.ts`)

Rolling in-workspace audit trail for team member actions (issue #461). Pure functions — no React dependency.

#### Exports

| Export | Description |
|---|---|
| `recordAuditEvent(input)` | Appends a success entry to the log. Never throws. |
| `recordDeniedAttempt(input)` | Appends a denied entry. Never throws. |
| `queryAuditLog(filter?)` | Returns entries matching the filter, newest first, within retention window. |
| `clearAuditLog()` | Removes all entries (test/reset use only). |
| `MAX_AUDIT_ENTRIES` | Rolling cap: 200 entries. Oldest entries are dropped when the cap is reached. |
| `AUDIT_RETENTION_MS` | Entries older than 90 days are dropped on read. |

#### Types

```typescript
export type AuditAction =
  | "member.invited" | "member.joined" | "member.invite_revoked"
  | "member.role_changed" | "member.removed"
  | "content.created" | "content.updated" | "content.deleted"
  | "settings.updated";

export type AuditOutcome = "success" | "denied";

export interface AuditLogEntry {
  id: string;
  at: number;           // epoch ms
  workspace: string;
  actor: { id: string; name: string; role: Role };
  action: AuditAction;
  outcome: AuditOutcome;
  targetId?: string;
  targetName?: string;
  detail?: string;      // e.g. "manager -> viewer"
}
```

**Storage**: `audioblocks:audit-log:v1` in `localStorage`. A real backend replaces the storage calls without touching the UI.

---

### Collaborator Service (`collaboratorService.ts`)

Co-artist invite flow and song-level collaborator management (issue #416, #522).

#### Functions

| Export | Endpoint | Description |
|---|---|---|
| `createInvite(input)` | `POST /artist/collaborators/invite` | Creates a pending workspace-level invite; stored in-memory until the backend invite API ships. |
| `revokeInvite(id)` | `DELETE /artist/collaborators/invite/:id` | Marks an invite as revoked. |
| `fetchSongCollaborators(songId)` | `GET /api/song/:songId/collaborators` | Lists collaborators and royalty shares for a specific song. |
| `addSongCollaborator(songId, payload)` | `POST /api/song/:songId/collaborators` | Adds a collaborator to a song with an optional royalty share. |
| `removeSongCollaborator(songId, userId)` | `DELETE /api/song/:songId/collaborators/:userId` | Removes a collaborator from a song. |

#### Types

```typescript
export interface CollaboratorInvite {
  id: string;
  email: string;
  role: Role;
  message?: string;
  status: "pending" | "accepted" | "revoked";
  invitedAt: string;
  token: string;
}

export interface SongCollaborator {
  id: string;
  songId: string;
  userId: string;
  role: string;
  royaltyShare: number;
  status?: string;
  user?: { id: string; username: string; name?: string; stellarPublicKey?: string };
}
```

---

### Comment Service (`commentService.ts`)

Dashboard comment listing and creation for the artist's tracks.

#### Hooks & Endpoints

##### `useGetComments(enabled?: boolean)`
- **Endpoint**: `GET` via `DASHBOARD_COMMENT_ENDPOINTS.LIST`
- **Cache Stale Time**: 1 minute (`DASHBOARD_CACHE.comments`).
- **Response Shape**: `CommentsResponse` (from `@/types/api`).

##### `useCreateComment()`
- **Endpoint**: `POST` via `DASHBOARD_COMMENT_ENDPOINTS.CREATE`
- **Payload**: `CreateCommentPayloadExtended`
  ```typescript
  interface CreateCommentPayloadExtended {
    body: string;
    songId?: string;
    isArtist?: boolean;
    parentId?: string;   // for replies
  }
  ```
- **Response Shape**: `CreateCommentResponse` (from `@/types/api`).
- Invalidates `DASHBOARD_QUERY_KEYS.comments` on success.

---

### Comment Moderation Service (`commentModerationService.ts`)

Admin-level comment moderation actions (hide, approve, delete).

---

### Email Verification Service (`emailVerificationService.ts`)

Consumes the one-time token from a verification email sent by the backend (issues #459, #519).

#### Functions

##### `verifyEmailToken(token: string): Promise<VerifyEmailResult>`
- **Endpoint**: `GET /auth/verify-email/:token`
- **Returns**:
  ```typescript
  type VerifyEmailResult =
    | { ok: true }
    | { ok: false; reason: "invalid_or_expired" | "unavailable" };
  ```
- A `4xx` response indicates an expired or already-used link (`invalid_or_expired`). Any other failure is `unavailable` and may succeed on a later attempt.

---

### Fan Messaging Service (`fanMessagingService.ts`)

Artist↔fan direct messaging store (issue #419). Pure in-memory and `localStorage` backing until backend messaging endpoints exist.

#### Functions

| Export | Description |
|---|---|
| `getConversations(filter?)` | Returns conversations, optionally filtered by read state or search query. |
| `getMessages(fanId)` | Returns messages for one conversation, grouped by day. |
| `sendMessage(fanId, text)` | Appends an outbound message and persists to storage. |
| `markConversationRead(fanId)` | Marks all messages in a conversation as read. |
| `getInboxUnreadCount()` | Total unread count across all conversations. |
| `startConversation(fan)` | Creates a new conversation (only allowed for fans in `startableFans()`). |

**Storage**: `audioblocks:fan-conversations:v1` in `localStorage`.

---

### Fan Perk Service (`fanPerkService.ts`)

Manages tier-gated fan perks for the artist's subscribers.

#### Endpoints

| Method | Description |
|---|---|
| `FanPerkService.getPerks()` | `GET /api/backend/artists/me/perks` — returns all configured perks. |
| `FanPerkService.createPerk(input)` | `POST /api/backend/artists/me/perks` — creates a new perk. |
| `FanPerkService.updatePerk(id, input)` | `PUT /api/backend/artists/me/perks/:id` — updates an existing perk. |
| `FanPerkService.deletePerk(id)` | `DELETE /api/backend/artists/me/perks/:id` — removes a perk. |

```typescript
interface FanPerkInput {
  title: string;
  description: string;
  minimumTier: "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
}
```

---

### Fans Engagement Service (`fansEngagementService.ts`)

Fetches the Fans Engagement widget data: top songs, streaming regions, and top streamers.

#### Hooks & Endpoints

##### `useGetFansEngagement(enabled?: boolean)`
- **Endpoint**: `GET` via `FANS_ENGAGEMENT_ENDPOINTS.GET_FANS_ENGAGEMENT`
- **Cache Stale Time**: 2 minutes (`DASHBOARD_CACHE.fansEngagement`).
- **Response Shape**: `FansEngagementResponse` (from `@/types`).

---

### Linked Accounts Service (`linkedAccountsService.ts`)

> **Deprecated.** Use Privy's built-in account linking (`usePrivy().linkGoogle`, `linkTwitter`, `linkWallet`, etc.) and `usePrivy().user.linkedAccounts` for reads. This file is retained for backwards compatibility during migration (issue #623).

---

### Notification Service (`notificationService.ts`)

Header bell feed: visible list (filtered by in-app preferences), unread count, and optimistic read-state mutations.

#### Hooks & Endpoints

##### `useNotifications()`
- **Endpoint**: `GET` via `NOTIFICATION_ENDPOINTS.*`
- **Cache Stale Time**: 1 minute (`DASHBOARD_CACHE.notifications`).
- Returns `{ notifications, unreadCount, markRead, markAllRead }`.
- With `NEXT_PUBLIC_USE_MOCK_DATA=true`, the list comes from `src/__mocks__/notifications` and read state is kept in local state.
- AI quality-check results (issue #465) are merged in from `localStorage` on top of whichever source is active.

#### Pure Functions

| Export | Description |
|---|---|
| `markNotificationRead(list, id)` | Returns a new list with one entry marked read. |
| `markAllNotificationsRead(list)` | Returns a new list with all entries marked read. |
| `filterByPreferences(list, prefs)` | Drops entries whose `kind` has in-app delivery disabled. |
| `mergeById(base, overrides)` | Combines two lists by id; `overrides` wins a clash. |
| `sortByNewest(list)` | Returns a new list sorted newest first. |
| `mapBackendNotification(raw)` | Maps backend event shapes (sales, mint, comment, etc.) to `ArtistNotification`. |

---

### Onboarding Service (`onboardingService.ts`)

Tracks artist onboarding step completion.

---

### On-Chain Analytics Service (`onchainAnalyticsService.ts`)

Derives analytics from on-chain activity for the artist's Stellar account.

---

### On-Chain Stats Service (`onchainStatsService.ts`)

Horizon-derived account activity summary for `/dashboard/onchain-stats`. Fetches account balances, operations, and transactions from the Stellar Horizon API and the indexer.

#### Hooks

##### `useOnchainStats()`
- Reads the connected wallet address from `useStellarWallet()`.
- In mock mode, returns seeded data from `__mocks__`.
- Fetches `fetchAccountBalances`, `fetchAccountOperations`, `fetchAccountTransactions`, and `fetchIndexedActivity` in parallel.
- **Cache Stale Time**: 5 minutes (`DASHBOARD_CACHE.onchainStats`).

#### `OnchainService.pollMintStatus(txHash)`
- **Endpoint**: Soroban RPC `getTransaction` method against `REACT_APP_SOROBAN_RPC_URL`.
- Polls until status is `MINTED` or `FAILED`.
- **Returns**: `MintStatusResponse`
  ```typescript
  interface MintStatusResponse {
    status: "PENDING" | "MINTED" | "FAILED";
    tokenId?: string;
    txHash?: string;
    error?: string;
  }
  ```

---

### Quality Check Service (`qualityCheckService.ts`)

AI master-review scoring, verdicts, and in-app notifications (issue #465). Pure functions — no React dependency except for the `useQualityCheckNotifications` hook.

#### Functions

| Export | Description |
|---|---|
| `runQualityCheck(analysis)` | Scores a `MasterAnalysis` against mastering rules; returns a `QualityCheckResult` with verdict and issues. |
| `saveQualityCheckResult(result)` | Persists the result to `localStorage`. |
| `loadQualityCheckResults()` | Returns all stored results, newest first. |
| `clearQualityCheckResult(songId)` | Removes a stored result. |

##### `useQualityCheckNotifications()`
- Subscribes to `localStorage` changes and returns `ArtistNotification[]` derived from stored quality-check results.

#### Types

```typescript
export type QualityCheckVerdict = "passed" | "review" | "failed";
export type QualityCheckSeverity = "info" | "warning" | "error";

export interface QualityCheckIssue {
  code: QualityCheckIssueCode;
  severity: QualityCheckSeverity;
  message: string;    // written for the artist, not the engineer
}

export interface MasterAnalysis {
  metadata: AudioMetadata;
  peakAmplitude: number;      // 0..1+; above ~0.999 is clipping
  integratedLufs: number;     // integrated loudness; streaming targets ~-14 LUFS
  channelCount: number;
  silentRatio: number;        // share of track that is digital silence, 0..1
}
```

---

### Release Service (`releaseService.ts`)

Manages release drafts and finalization.

---

### Royalty Split Service (`royaltySplitService.ts`)

Persistence for per-release collaboration royalty splits (issue #417). Stored locally in `audioblocks:royalty-splits:v1`; swapping to the `prepare-royalty-split` backend endpoints (documented in `docs/ROYALTY_CONTRACT_DESIGN.md`) does not change the module shape.

#### Functions

| Export | Description |
|---|---|
| `saveSplit(releaseId, entries)` | Persists the split for a release (entries are `SplitParticipant[]`). |
| `loadSplit(releaseId)` | Returns the saved split or `null`. |
| `clearSplit(releaseId)` | Removes the saved split. |

---

### Royalty Template Service (`royaltyTemplateService.ts`)

Reusable royalty recipient templates for multi-collab releases.

#### Endpoints

| Method | Description |
|---|---|
| `RoyaltyTemplateService.getTemplates()` | `GET /api/backend/royalty-templates` |
| `RoyaltyTemplateService.createTemplate(input)` | `POST /api/backend/royalty-templates` |
| `RoyaltyTemplateService.updateTemplate(id, input)` | `PUT /api/backend/royalty-templates/:id` |
| `RoyaltyTemplateService.deleteTemplate(id)` | `DELETE /api/backend/royalty-templates/:id` |

```typescript
interface RoyaltyRecipient { address: string; role: string; percentage: number; }
interface RoyaltyTemplateInput { name: string; recipients: RoyaltyRecipient[]; }
```

---

### Security Settings Service (`securitySettingsService.ts`)

Two-factor authentication enrollment and login-alert preferences (issues #413, #518).

#### Functions

##### `enrollTwoFactor(): Promise<TwoFactorEnrollment>`
- **Endpoint**: `POST /auth/2fa/enable`
- Returns `{ secret, otpauthUrl, qrCodeDataUrl, backupCodes }`. The secret is never stored client-side beyond the enrollment flow.

##### `confirmTwoFactor(code: string): Promise<void>`
- **Endpoint**: `POST /auth/2fa/confirm`

##### `disableTwoFactor(code: string): Promise<void>`
- **Endpoint**: `POST /auth/2fa/disable`

##### `getLoginAlertPreference() / setLoginAlertPreference(enabled)`
- Local preference only (no backend endpoint yet). Stored in `localStorage`.

---

### Takedown Service (`takedownService.ts`)

DMCA-style takedown request submission and listing.

#### Functions

##### `submitTakedownRequest(payload): Promise<TakedownRequestRecord>`
- **Endpoint**: `POST /api/takedown`

##### `fetchTakedownRequests(): Promise<TakedownRequestRecord[]>`
- **Endpoint**: `GET /api/takedown`

```typescript
interface TakedownRequestPayload {
  infringingTrackIdOrUrl: string;
  originalWorkReference: string;
  goodFaithStatement: boolean;
  signature: string;
}

interface TakedownRequestRecord {
  id: string;
  infringingTrackIdOrUrl: string;
  originalWorkReference: string;
  status: "pending" | "reviewed" | "actioned" | "rejected";
  submittedAt: string;
}
```

---

### Team Service (`teamService.ts`)

Multi-user artist workspace: invite, manage, and remove team members with role-based permissions (issue #460). Every accepted and rejected mutation is written to the audit trail (issue #461). Pure functions — no React dependency.

#### Functions

| Export | Description |
|---|---|
| `inviteMember(actor, input)` | Adds a member invite; records `member.invited` to the audit log. Requires `roles:manage`. |
| `removeMember(actor, memberId)` | Removes an active member; records `member.removed`. Requires `roles:manage`. |
| `changeMemberRole(actor, memberId, newRole)` | Changes a member's role; records `member.role_changed`. Requires `roles:manage`. |
| `getTeamRoster()` | Returns all active and invited members. |

```typescript
export type TeamMemberStatus = "invited" | "active";
```

**Storage**: `localStorage` stand-in until `POST /api/v1/team` ships. The signatures match what a REST client would call.

---

### Transaction Service (`transactionService.ts`)

Dashboard transaction history.

#### Hooks & Endpoints

##### `useGetTransactions(enabled?: boolean)`
- **Endpoint**: `GET` via `DASHBOARD_TRANSACTION_ENDPOINTS.LIST`
- **Cache Stale Time**: 1 minute (`DASHBOARD_CACHE.transactions`).
- **Response Shape**: `TransactionsResponse` (from `@/types/api`).

---

### Webhook Service (`webhookService.ts`)

Webhook subscription management and delivery history.

#### Functions

##### `createWebhookSubscription(payload): Promise<WebhookSubscription>`
- **Endpoint**: `POST /api/webhooks`

##### `listWebhookSubscriptions(): Promise<WebhookSubscription[]>`
- **Endpoint**: `GET /api/webhooks`

##### `deleteWebhookSubscription(id): Promise<void>`
- **Endpoint**: `DELETE /api/webhooks/:id`

##### `listWebhookDeliveries(subscriptionId): Promise<WebhookDelivery[]>`
- **Endpoint**: `GET /api/webhooks/:subscriptionId/deliveries`

```typescript
interface WebhookSubscription {
  id: string; url: string; events: string[];
  createdAt: string; status: "active" | "paused";
}

interface WebhookDelivery {
  id: string; subscriptionId: string; event: string;
  statusCode: number; responseBody?: string;
  deliveredAt: string; status: "success" | "failed";
}

interface CreateWebhookPayload { url: string; events: string[]; }
```
