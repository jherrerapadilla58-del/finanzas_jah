# Security Specification & Invariants — Mi Presupuesto Mensual

## 1. Data Invariants
1. **Strict Account Isolation**: No user can read, list, create, update, or delete any profile, month, or movement belonging to another `userId`.
2. **PII Isolation**: User profile documents (`/users/{userId}`) contain PII (`email`, `displayName`) and prohibit `list` queries completely; `get` is restricted strictly to `request.auth.uid == userId`.
3. **Parent Integrity (Master Gate)**: A movement in `/users/{userId}/months/{monthId}/movements/{movementId}` cannot be created unless `/users/{userId}/months/{monthId}` exists and `userId == request.auth.uid`.
4. **Immutable Ownership & Temporal Integrity**: `uid`, `userId`, `monthId`, and `createdAt` cannot be modified after creation. Both `createdAt` and `updatedAt` must equal `request.time`.
5. **Volumetric & Type Safety**: Every string field has strict `.size()` bounds; numeric amounts are bounded (`>= 0` for budgets, `> 0` for movements); unknown/ghost fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/userA`.
2. **Cross-user profile read**: `userB` attempts `get(/users/userA)`.
3. **Profile collection scraping**: `userB` attempts `list(/users)`.
4. **Cross-user month creation**: `userB` attempts to write `/users/userA/months/2026-12`.
5. **Identity spoofing in payload**: `userA` attempts to write `/users/userA/months/2026-12` with `userId: "userB"`.
6. **Shadow/ghost field on create**: `userA` writes `/users/userA` with extra field `isAdmin: true`.
7. **Timestamp spoofing**: `userA` writes `createdAt` with a client-supplied past timestamp instead of `request.time`.
8. **Immutable field mutation**: `userA` updates `/users/userA` attempting to change `uid` or `createdAt`.
9. **Path ID poisoning**: `userA` attempts to write `/users/userA/months/invalid$id!` or a 300-character ID.
10. **Negative or zero movement amount**: `userA` attempts to create a movement with `amount: -5000` or `amount: 0`.
11. **Oversized string DoW attack**: `userA` creates a movement with `description` > 120 chars or `notes` > 400 chars.
12. **Orphan movement write**: `userA` writes a movement under a non-existent `/users/userA/months/2099-01`.
