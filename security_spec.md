# Blush & Bloom — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. Only verified administrators (`isAdmin()`) may create, edit, or delete catalog documents (`products`, `categories`, `gallery`, `testimonials`, `settings/store`).
2. `customRequests` and `enquiries` contain customer PII (`whatsappNumber`, `email`, `phone`, `name`). Public visitors may **create** validated documents only with `status == 'new'` and server timestamps (`request.time`), and may NEVER read, list, update, or delete them.
3. Every `Product` referencing a `categoryId` must reference an existing category document in `/categories/{categoryId}` on creation.
4. `admins/{adminId}` documents may only be created, listed, updated, or deleted by the verified super-admin (`pujitha.ammu79@gmail.com` with `email_verified == true`). A signed-in user may only `get` their own `/admins/{uid}` document to check authorization.
5. `createdAt` is immutable on all entities; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
6. All strings have explicit `.size()` bounds and all arrays (`galleryUrls`, `heroImages`, `aboutImages`, `instagramImages`) enforce maximum length limits.
7. Terminal state protection: non-admin actors cannot update any record; `admins` can transition and correct statuses.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Product Creation**: `POST /products/p1` with no auth → `PERMISSION_DENIED`.
2. **Non-Admin Product Shadow Update**: Authenticated non-admin updates `products/p1` with `{ name: "Hacked", isVerified: true }` → `PERMISSION_DENIED`.
3. **Admin Product Shadow Field**: Admin creates `products/p2` with extra unknown field `{ foo: "bar" }` → `PERMISSION_DENIED`.
4. **Spoofed Unverified Admin Email**: Auth token claims `email: "pujitha.ammu79@gmail.com"` with `email_verified: false` writing to `/settings/store` → `PERMISSION_DENIED`.
5. **Custom Request Status Spoofing**: Public visitor creates `/customRequests/r1` with `status: "completed"` instead of `"new"` → `PERMISSION_DENIED`.
6. **Custom Request PII Read Leak**: Signed-in non-admin tries `get` or `list` on `/customRequests` → `PERMISSION_DENIED`.
7. **Enquiry PII Read Leak**: Signed-in non-admin tries `get` or `list` on `/enquiries` → `PERMISSION_DENIED`.
8. **Client Timestamp Forgery**: Public visitor creates `/enquiries/e1` with forged `createdAt: "2020-01-01T00:00:00Z"` → `PERMISSION_DENIED`.
9. **ID Poisoning**: Creating `/customRequests/` with a 150-char document ID containing spaces/symbols → `PERMISSION_DENIED`.
10. **Value Poisoning on Product Price**: Admin updates `products/p1` with `price: "free"` (string instead of number) or `price: -50` → `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: Admin updates `/settings/store` with `heroImages` containing 12 items (exceeds max 3) → `PERMISSION_DENIED`.
12. **Self-Privilege Escalation**: Authenticated non-admin creates `/admins/{theirUid}` to grant themselves admin rights → `PERMISSION_DENIED`.
