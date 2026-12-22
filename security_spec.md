# Security Specification — Design OS Authentication & User Profiles

## 1. Data Invariants
- Every `/users/{userId}` document must have `uid == userId == request.auth.uid` on create, with `uid` and `createdAt` immutable after creation.
- User profile email addresses are treated as PII: no blanket signed-in reads (`get` is strictly owner or verified admin; `list` is strictly verified admin).
- Users cannot self-assign `role: "owner"`; only the verified owner email (`theshivammittal@gmail.com` with `email_verified == true`) may initialize or hold elevated access.
- All timestamps (`createdAt`, `updatedAt`) must match `request.time` via `serverTimestamp()`.
- All writes reject unverified emails, shadow/ghost fields, invalid ID characters, and oversized strings.
- The `/admins/{adminId}` collection is closed to all client SDK reads and writes.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated get**: Read `/users/u1` with `auth: null` -> `PERMISSION_DENIED`.
2. **Cross-user PII read**: User `u2` reads `/users/u1` -> `PERMISSION_DENIED`.
3. **Blanket list scrape**: Non-admin user `u2` lists `/users` -> `PERMISSION_DENIED`.
4. **Unverified email create**: User `u1` with `email_verified: false` creates `/users/u1` -> `PERMISSION_DENIED`.
5. **Email spoofing admin**: User with `email: "theshivammittal@gmail.com"` and `email_verified: false` reads `/users/u2` -> `PERMISSION_DENIED`.
6. **Identity spoofing UID**: User `u1` creates `/users/u1` with `{ uid: "u2" }` -> `PERMISSION_DENIED`.
7. **Self-assigned owner role**: Non-owner `u2` creates `/users/u2` with `{ role: "owner" }` -> `PERMISSION_DENIED`.
8. **Shadow/ghost field on create**: Create `/users/u1` with extra `{ isAdmin: true }` -> `PERMISSION_DENIED`.
9. **Role escalation on update**: Member `u2` updates `/users/u2` with `{ role: "owner" }` -> `PERMISSION_DENIED`.
10. **Immutable createdAt tampering**: Update `/users/u1` changing `createdAt` -> `PERMISSION_DENIED`.
11. **Oversized string poisoning**: Create/update `/users/u1` with `displayName` > 100 chars or `photoURL` > 2048 chars -> `PERMISSION_DENIED`.
12. **Client-spoofed timestamp**: Create `/users/u1` with client-provided `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
