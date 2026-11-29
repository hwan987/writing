# Security Specification · At First

## 1. Data Invariants
1. Every `writingSessions` document belongs to a single authenticated, email-verified user (`ownerId == request.auth.uid`).
2. `writingSessions` documents are readable (`get` / `list`) ONLY by their owner (`resource.data.ownerId == request.auth.uid`) or the verified teacher account (`request.auth.token.email == 'choijunghwan0908@gmail.com' && request.auth.token.email_verified == true`).
3. Students cannot read other students' records or profiles; the teacher view is strictly read-only (teacher email cannot modify a student's session unless they are the owner).
4. `userProfiles/{userId}` is accessible only to `userId == request.auth.uid`, with `currentLevel` constrained to integers `1..3`.
5. `createdAt` and `ownerId` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. All strings have explicit `.size()` upper bounds, all arrays (`hintStages`) have `.size() <= 10`, and no ghost fields are allowed (`hasOnly`).

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/writingSessions/{id}` -> DENIED.
2. Unverified email (`email_verified: false`) pretending to be teacher `choijunghwan0908@gmail.com` reading `/writingSessions` -> DENIED.
3. Student A listing `/writingSessions` without `where('ownerId', '==', uid)` -> DENIED (`allow list` requires `resource.data.ownerId == request.auth.uid` or verified teacher).
4. Student A reading Student B's `/writingSessions/{id}` -> DENIED.
5. Student A creating `/writingSessions/{id}` with `ownerId: studentB_uid` -> DENIED.
6. Ghost field injection (`isTeacher: true`, `score: 100`) on create or update -> DENIED (`hasOnly` / `affectedKeys().hasOnly()`).
7. Oversized `sessionId` (> 128 chars or invalid chars `../foo`) -> DENIED (`isValidId`).
8. Oversized `finalText` (> 2000 chars) or `topic` (> 120 chars) -> DENIED.
9. Invalid `level` (`0`, `4`, `"2"`) on `writingSessions` or `userProfiles` -> DENIED.
10. Unbounded `hintStages` array (`size > 10`) or invalid element (`hintStages[0]` not int) -> DENIED.
11. Mutating `ownerId` or `createdAt` during an update -> DENIED.
12. Spoofing `createdAt` or `updatedAt` with a client timestamp not equal to `request.time` -> DENIED.
