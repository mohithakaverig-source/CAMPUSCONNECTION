# CampusConnect Security Specification

## 1. Data Invariants
- Every `/users/{userId}` document (`uid`, `name`, `email`, `createdAt`, plus optional `studentId`, `department`, `year`, `updatedAt`) is private PII and may only be read, created, or updated by `request.auth.uid == userId` (verified email required for writes).
- Every `/items/{itemId}` document (`itemId`, `userId`, `itemName`, `category`, `description`, `location`, `reportDate`, `itemType`, `imageUrl`, `status`, `createdAt`, plus optional metadata fields) is a public campus lost/found listing containing zero personal emails or student IDs. Its `userId` must equal `request.auth.uid` on create and remain immutable on update.
- `imageUrl` must be empty or a Firebase Storage HTTPS URL; `imageStoragePath` must stay confined under `items/{userId}/` with an allowed image extension; `reportDate` uses a calendar `YYYY-MM-DD` regex; `dropoffDesk` and `caseCode` match strict allowlists/formats.
- `itemType` must be `'lost'` or `'found'`; `status` must be `'active'`, `'claimed'`, or `'returned'`.
- Once an item reaches `status == 'returned'`, no further updates are permitted (terminal state lock).
- Every `/claims/{claimId}` document (`claimId`, `itemId`, `ownerId`, `requesterId`, `message`, `status`, `createdAt`, plus optional metadata fields) must reference an existing `/items/{itemId}` whose `userId` equals `ownerId`, `itemType == 'found'`, and `status == 'active'`, and the requester cannot claim their own item (`requesterId != ownerId`).
- In Firebase Storage (`storage.rules`), `/items/{userId}/{fileName}` allows single-file `get`, denies `list` (no folder enumeration), denies `update` (immutable uploads), restricts `create`/`delete` to the verified owner, limits size to `<= 4 MB`, and enforces strict image MIME types and extensions.
- Claim documents contain PII (`requesterEmail`, `studentId`, `message`) and may only be read/listed by `requesterId` or `ownerId`.
- Once a claim reaches `approved` or `declined`, no further updates are permitted (terminal state lock).
- All `createdAt` and `updatedAt` fields must equal `request.time` on write, and `createdAt` is immutable on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Item Create**: Creating `/items/item1` with `userId: "victim-uid"` instead of `request.auth.uid` -> `PERMISSION_DENIED`.
2. **Ghost / Shadow Field on Item Create**: Including `isVerifiedAdmin: true` in `/items/item1` -> `PERMISSION_DENIED` (`hasOnly` rejection).
3. **Unverified Email Write**: Creating an item with `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
4. **Resource Poisoning via Oversized ID**: Writing `/items/` with a 300-char or symbol-injected ID -> `PERMISSION_DENIED` (`isValidId`).
5. **Cross-User Item Edit**: Updating another user's `/items/{itemId}` name, details, or status -> `PERMISSION_DENIED`.
6. **Terminal State Bypass on Item**: Modifying an item whose existing `status == 'returned'` -> `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: Creating `/items/item1` with a fake past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Orphaned Claim Create**: Creating `/claims/c1` referencing a non-existent `itemId` -> `PERMISSION_DENIED`.
9. **Self-Claim Bypass**: Creating `/claims/c1` where `requesterId == ownerId` -> `PERMISSION_DENIED`.
10. **PII Leak on Claim Read**: Third-party authenticated user calling `get` or `list` on someone else's `/claims/{claimId}` -> `PERMISSION_DENIED`.
11. **Requester Self-Approval**: Requester updating their own claim's `status` from `pending` to `approved` -> `PERMISSION_DENIED`.
12. **PII Blanket Read on Users**: Signed-in user attempting to read another user's `/users/{otherUid}` document -> `PERMISSION_DENIED`.

## 3. Red Team Audit Matrix
- **Shadow Update Test**: Every `create` checks `hasAll` + `hasOnly`; every `update` action checks `affectedKeys().hasOnly(...)` AND wraps with `isValid[Entity](incoming())`.
- **Email Spoofing Test**: Write gates mandate `request.auth.token.email_verified == true`.
- **PII Blanket Test**: `/users/{userId}` restricts `read` to `isOwner(userId)`; `/claims/{claimId}` restricts `read` and `list` to `requesterId` or `ownerId`; `/items/{itemId}` excludes email/studentId.
- **Query Trust Test**: `allow list` on `/claims` explicitly checks `resource.data.requesterId == request.auth.uid || resource.data.ownerId == request.auth.uid`.
