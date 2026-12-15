# Security Specification — BODY LAB Firestore Rules

## 1. Data Invariants
1. **Owner-Only Access & PII Isolation**: A `/users/{userId}` document contains PII (`email`, `displayName`). Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete` their own document.
2. **No Enumeration**: `allow list` on `/users` is explicitly denied (`false`) so users cannot scrape other accounts.
3. **Identity Integrity**: On `create` and `update`, `uid` must equal `request.auth.uid` and the document path `userId`, and `email` must equal `request.auth.token.email`.
4. **Immutability & Temporal Integrity**: `uid` and `createdAt` are immutable after creation. `createdAt == request.time` on `create`; `updatedAt == request.time` on both `create` and `update`.
5. **Strict Schema & Bounds**: Unknown shadow fields are rejected on `create` via `hasAll` + `hasOnly`, and `update` uses action-based `affectedKeys().hasOnly(...)`. Every string has an explicit `.size()` bound and every ID matches `^[a-zA-Z0-9_\-]+$`.
6. **Default-Deny Safety Net**: All unmatched paths (including `/test/connection`) deny read and write.

## 2. Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/userA`.
2. **Unverified email write** where `request.auth.token.email_verified == false`.
3. **Cross-user read** where `userB` requests `get /users/userA`.
4. **Collection enumeration** (`list /users`) by any authenticated user.
5. **UID spoofing on create**: `userA` writes `/users/userA` with `{ "uid": "userB", ... }`.
6. **Email spoofing**: `userA` sets `{ "email": "admin@example.com" }` differing from `request.auth.token.email`.
7. **Shadow / ghost field on create**: `{ ..., "isAdmin": true }` or `{ ..., "role": "admin" }`.
8. **Invalid enum value on create/update**: `{ "unitPreference": "meters" }` or `{ "languagePreference": "fr" }`.
9. **Oversized string poisoning**: `displayName` of 500 chars (> 120 maxLength).
10. **Invalid path ID poisoning**: `/users/bad$id!@#` or ID length > 128 chars.
11. **Immutable field mutation on update**: changing `createdAt` or `uid` after creation.
12. **Client-forged timestamp**: `createdAt` or `updatedAt` not equal to `request.time`.

## 3. Sub-collection: `/users/{userId}/profiles/{profileId}` Invariants
1. **Strict Owner Isolation**: Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `list`, `create`, `update`, or `delete` documents under `/users/{userId}/profiles`.
2. **Scoped List Query Enforcement**: `allow list` requires `existing().ownerUid == request.auth.uid` alongside the bound parent path wildcard (`isOwner(userId)`).
3. **Parent Master Gate on Create**: Creating a profile requires the parent `/users/{userId}` document to exist, `id == profileId`, `ownerUid == request.auth.uid == userId`, `hasMeasurements == false`, `measurements.size() == 0`, and `request.time` timestamps.
4. **Action-Based Update Lock**: Updates are restricted strictly to metadata edits (`['name', 'category', 'note', 'updatedAt']`), Module 4 measurement saves (`['measurements', 'hasMeasurements', 'lastMeasuredCategory', 'updatedAt']`), OR Module 5 pattern settings saves (`['patternSettings', 'updatedAt']`), while keeping `id`, `ownerUid`, and `createdAt` immutable.
5. **Schema Bounds**: `name` length 1–100, `note` length 0–500, `category` in `['women', 'men', 'dress_form', 'other']`, optional `lastMeasuredCategory` in `['top', 'pants', 'skirt']`, `measurements` map max 40 entries, optional `patternSettings` (valid category/fitPreset enums, `customEase.{bust,waist,hip}` numeric 0–60, boolean `showSeamAllowance`, server `request.time` `updatedAt`), and IDs matching `^[a-zA-Z0-9_\-]+$` (1–128 chars).

## 4. Sub-collection Dirty Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user profile read/list/write/delete**: `userB` accessing `/users/userA/profiles/{id}`.
2. **Unscoped `list` query** missing `where('ownerUid', '==', uid)`.
3. **Mismatched `id` or `ownerUid` spoofing** on create (`id != profileId` or `ownerUid != request.auth.uid`).
4. **Invalid `category`, `lastMeasuredCategory`, or `fitPreset` enum** (e.g. `'kids'`, `'dress'`, `'admin'`) or out-of-range ease (>60 or <0).
5. **Mixed or unauthorized fields on update**: modifying `name` alongside `measurements` or `patternSettings`, or creating with `hasMeasurements: true` / non-empty `measurements`.
6. **Immutable mutation on update**: modifying `id`, `ownerUid`, or `createdAt`.
7. **Shadow fields** (e.g. `isShared: true`, `role: 'admin'`) or client-forged timestamps.

## 5. Top-Level Collection: `/shared_patterns/{shareId}` (Module 6)
1. **Isolated Public Read-Only Snapshot**: Sharing never opens `/users/{userId}` or `/users/{userId}/profiles/{profileId}`. Snapshots contain zero creator email or profile notes.
2. **Server-Side Expiration & Revocation**: `allow get` permits reading strictly by unguessable `shareId` (`size >= 16`) ONLY when `revoked == false && (expiresAt == null || expiresAt > request.time)`.
3. **No Public Enumeration**: `allow list` requires `isVerifiedUser() && existing().ownerUid == request.auth.uid`.
4. **Owner-Only Lifecycle**: Only the verified owner can `create` (enforcing `revoked == false`, `createdAt == request.time`, future or `null` `expiresAt`), `update` (`revoked` only), or `delete` (preferred revocation to save Spark storage).

## 6. Top-Level Collection: `/submissions/{submissionId}` (Module 7)
1. **Isolated Collaboration Snapshots**: Submissions are stored outside `/users/{uid}` and contain zero email addresses. Both student and instructor must be signed in with verified Google accounts.
2. **Self-Approval Prevention**: `allow update` explicitly enforces `existing().studentUid != request.auth.uid` for the instructor review branch (`status in ['approved', 'revision_requested']`), while preventing students from altering review status or feedback.
3. **Review Ownership Lock**: Once an instructor records a review (`instructorUid != null`), only that same instructor can update the review decision/feedback, preventing third-party overwrites.
4. **Scoped Listing & Withdrawal**: `allow list` restricts queries to `studentUid == uid` or `instructorUid == uid`. Students may edit `studentNote` or delete only when `status != 'approved'`.
5. **Immutable Measurement Snapshot**: `submissionId`, `studentUid`, `profileId`, `profileName`, `category`, `fitPreset`, `measurements`, `customEase`, `showSeamAllowance`, `yardageSummary`, and `createdAt` are immutable after submission.
