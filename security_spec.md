# Balaji Mess Dashboard — Security Specification

## Data Invariants

1. **Single Public Ledger**: All Balaji Mess transactions live in `/mess_entries/{entryId}` and contain zero personal PII (no customer emails, phone numbers, addresses, or admin email strings).
2. **Read-Only Public Access**: Unauthenticated visitors can read `/mess_entries` only via bounded queries (`limit <= 1000`) restricted to valid entry types (`income`, `expense`).
3. **Strict Admin-Only Writes**: Only a verified Google-authenticated account matching the configured admin email (`samshohihai@gmail.com` with `email_verified == true`) or an existing UID in `/admins/{uid}` may create, update, or delete ledger entries.
4. **Private Admin Roster**: `/admins/{adminUid}` cannot be listed by anyone and cannot be modified from client SDKs. A signed-in verified user may only check their own `/admins/{request.auth.uid}` document.
5. **Strict Schema & Boundaries**: Every write validates field types, allowed keys (no shadow fields), string length caps, date format `YYYY-MM-DD`, positive bounded amount (`0 < amount <= 100000000`), immutable `createdBy` and `createdAt`, and server-enforced `request.time` timestamps.

## Dirty Dozen Payloads (Must All Be Denied)

1. **Unauthenticated Create**: Visitor submits `{ type: "income", amount: 500, date: "2026-12-24" }` with `auth == null` -> DENIED.
2. **Unauthenticated Delete**: Visitor attempts to delete `/mess_entries/abc123` -> DENIED.
3. **Non-Admin Signed-In Create**: Random verified user (`other@example.com`) tries to create a ledger entry -> DENIED.
4. **Spoofed Unverified Admin Email**: Caller claims `email: "samshohihai@gmail.com"` with `email_verified: false` -> DENIED.
5. **Shadow / Ghost Field Injection**: Admin creates entry with extra field `isVerified: true` -> DENIED.
6. **Negative or Zero Amount**: Admin creates entry with `amount: -250` or `amount: 0` -> DENIED.
7. **Invalid Type Enum**: Admin creates entry with `type: "refund"` -> DENIED.
8. **Malformed Date String**: Admin creates entry with `date: "24/12/2026"` -> DENIED.
9. **Oversized Notes Payload**: Admin sends `notes` with 600 characters (exceeds 500 limit) -> DENIED.
10. **Forged `createdBy` or Timestamp**: Admin creates entry with another user's UID or client-forged `createdAt` -> DENIED.
11. **ID Poisoning**: Write or get targeting an entry ID longer than 128 chars or containing illegal characters -> DENIED.
12. **Self-Assigned Admin Escalation**: Signed-in non-admin tries to create `/admins/{theirUid}` with `{ role: "admin" }` -> DENIED.
