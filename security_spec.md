# Security Specification — VIT-AP Campus Marketplace

## Core Data Invariants

1. **Exact Domain & Email Verification Gate**: No read or write to any Firestore collection is permitted unless `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.token.email` ends with the exact domain `@vitapstudent.ac.in`.
2. **Strict PII Isolation**: Student email addresses exist exclusively in `/accounts/{uid}` and are readable only by the owner (`uid == request.auth.uid`). Public seller details live in `/profiles/{uid}` without email fields.
3. **Listing Ownership Integrity**: Only verified VIT-AP students with a profile can create listings with `sellerId == request.auth.uid`. Only the listing owner can edit, mark as sold, or delete their listing.
4. **Private 1-to-1 Messaging**: Conversations and their nested `/messages` subcollection can be read or written only by the exact buyer and seller of the linked listing. Buyers cannot message themselves (`buyerId != sellerId`).
5. **Owner-Only Conversation Deletion**: Only the listing owner (`sellerId == request.auth.uid`) can delete a conversation or its messages.
6. **Write-Only Safety Reports**: Any verified student can submit a report with `reporterId == request.auth.uid`, but no user can read, list, update, or delete reports.

## The "Dirty Dozen" Adversarial Payloads (Must All Fail with PERMISSION_DENIED)

1. **Non-VIT-AP Domain Access**: Authenticated user with `student@gmail.com` (`email_verified: true`) attempts to list `/listings`.
2. **Unverified VIT-AP Email Spoofing**: Authenticated user with `rahul@vitapstudent.ac.in` (`email_verified: false`) attempts to read `/listings` or create `/profiles/{uid}`.
3. **PII Leak Attempt**: Verified student B attempts `get` on `/accounts/{studentAUid}` to read student A's email address.
4. **Profile Enumeration Scrape**: Verified student attempts `list` on `/profiles` or `/accounts`.
5. **Shadow Field Injection on Listing**: Verified student creates a `/listings/{id}` document containing an extra ghost key `isFeatured: true`.
6. **Seller Identity Spoofing**: Verified student B creates a listing with `sellerId: studentAUid`.
7. **Unauthorized Listing Tampering**: Verified student B attempts to update `price` or `availability` or delete student A's listing.
8. **Value Poisoning on Listing Update**: Listing owner attempts to update `price` to `-500` or `title` to a 5,000-character string.
9. **Unauthorized Private Chat Eavesdropping**: Verified student C attempts `get` or `list` on `/conversations/{convId}` or `/conversations/{convId}/messages` belonging to buyer A and seller B.
10. **Buyer Unauthorized Conversation Deletion**: Buyer A attempts to `delete` `/conversations/{convId}` (only listing owner Seller B is allowed).
11. **Message Immutability Breach**: Buyer A or Seller B attempts to `update` an already sent message in `/conversations/{convId}/messages/{msgId}`.
12. **Client Timestamp Spoofing & Report Scraping**: Verified student attempts to create a listing with a backdated `createdAt` (not `request.time`) or attempts `list` on `/reports`.
