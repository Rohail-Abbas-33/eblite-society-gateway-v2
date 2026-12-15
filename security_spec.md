# EBLITE Society Gateway — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict RBAC Boundary**: Only verified Executive Admins (`President`, `Vice President`, `Supervisor` registered in `/admins/{uid}` or the bootstrapped verified admin email) can create/edit/delete `/events`, `/polls`, `/notifications`, `/admins`, or check in attendees on `/registrations`.
2. **PII Isolation**: `/users/{userId}` and `/registrations/{regId}` contain student identity and roll number data; non-admin users may ONLY read their own documents (`resource.data.userId == request.auth.uid`), never another student's profile or QR pass.
3. **Anonymous Grievance Privacy**: `/feedback/{feedbackId}` stores zero user identifiers (`uid`/`email`) and is readable/updatable ONLY by Executive Admins.
4. **Atomic Counter Integrity**: Creating a registration in `/registrations/{eventId}_{uid}` must atomically synchronize `/eventCounts/{eventId}` (validated via `existsAfter`). Voting in `/polls/{pollId}/votes/{uid}` must atomically update `/polls/{pollId}` only while `status == 'open'`. Liking in `/memories/{memoryId}/likes/{uid}` must atomically update `likesCount` by exactly `±1`.
5. **Terminal State Locking**: Closed polls (`status == 'closed'`) reject all new votes and count modifications. Resolved feedback (`status == 'resolved'`) cannot be modified by non-admins. Checked-in registrations cannot be self-modified by students.
6. **Temporal & Schema Integrity**: All `createdAt` / `updatedAt` timestamps MUST equal `request.time`. All strings enforce strict `.size()` limits and regex patterns synced verbatim from `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Assigned Admin Escalation**: Student writes `{ role: "President" }` to `/admins/{studentUid}`.
2. **Shadow Field Injection on User Profile**: Student updates `/users/{uid}` adding ghost field `isAdmin: true`.
3. **Unverified Email Spoofing**: Request with admin email token where `email_verified == false` attempts to create an event.
4. **Cross-User PII Scraping**: Student A calls `get` or `list` on `/users/{studentB}` or `/registrations` without `userId == uid`.
5. **Unauthorized Event Creation / Budget Tampering**: General student attempts to create `/events/evt-hack` or modify `budgetAllocated` / `status`.
6. **Self Check-In Fraud**: Student attempts to create `/registrations/evt1_uid` with `checkedIn: true` or update their own `checkedIn` flag.
7. **Orphaned Counter Inflation**: Student increments `/eventCounts/evt1` directly without creating a matching `/registrations/evt1_{uid}` in the same batch.
8. **Closed Poll Ballot Stuffing**: Student submits a vote to `/polls/{pollId}/votes/{uid}` when parent poll `status == 'closed'`.
9. **Client Timestamp Forgery**: Creating a memory post or study material with a forged past/future `createdAt` instead of `request.time`.
10. **ID Poisoning / Resource Exhaustion**: Attempting to create a document with a 300-character or special-character document ID (`../hack$$$`).
11. **Anonymous Grievance Eavesdropping**: General student attempts to `list` or `get` documents in `/feedback`.
12. **Poll Creation by Member**: Non-admin member attempts to publish a poll in `/polls/{pollId}` or inject > 6 options.
13. **President/Supervisor Removal or Overwrite by Non-Super-Admin**: Vice President or non-Super-Admin President attempts to create, update, overwrite, or delete `/admins/{targetUid}` (with role `President` or `Supervisor`) or `/directoryAppointments/exec-president` / `/directoryAppointments/exec-supervisor`.
14. **Vice President Escalation**: Vice President attempts to appoint/remove another Vice President or self-promote to `President` or `Supervisor`.

