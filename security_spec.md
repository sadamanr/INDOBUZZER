# Security Specification — BuzzerPanel SMM Console

## 1. Data Invariants
1. **Strict Ownership**: All user profiles (`users/{userId}`), saved orders (`users/{userId}/orders/{orderDocId}`), refill records (`users/{userId}/refills/{refillDocId}`), favorite services (`users/{userId}/favorites/{favoriteDocId}`), deposits, tickets, and login logs belong exclusively to `userId == request.auth.uid` for authenticated Google (`email_verified == true`) or Username/Password (`sign_in_provider == 'password'`) sessions.
2. **Master Gate Relational Sync**: Every subcollection document (`orders`, `refills`, `favorites`, `deposits`, `tickets`, `loginLogs`) requires the parent `/users/{userId}` document to exist (`exists(...)`) upon creation, and `incoming().userId == userId`.
3. **Immutable Audit Identifiers**: `userId`, `orderId`, `refillId`, `serviceId`, and `createdAt` cannot be modified after creation.
4. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Terminal Order Locking**: Once an `SmmOrder` transitions to `'Completed'`, `'Partial'`, or `'Canceled'`, no further mutations are permitted.
6. **Strict Schema Enforcement**: Shadow fields are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update, with explicit type and string length bounds matching `firebase-blueprint.json`.
7. **Zero-Trust RBAC (`admin` & `user`) & Bootstrap Isolation**: Non-admin users can only create their own profile with `role == 'user'`, `status == 'active'`, `balance == 0` (unless email-verified bootstrap admin `sadamanr@gmail.com`), and cannot elevate `role`, modify `status`/`balance`, or write to `/admins/{userId}`. Password-auth accounts never satisfy `isBootstrapAdmin()`.
8. **Username Uniqueness Without Enumeration**: `/usernames/{username}` disallows `list` queries, only allows authenticated `create` for the caller's own `uid`, and disallows `update`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/uid1/orders/ord_1`.
2. Password-auth or unverified-email user attempting bootstrap admin escalation or profile creation for another `uid`.
3. Cross-tenant read/list: `uid2` attempting to read or list `/users/uid1/orders`.
4. Identity spoofing on create: `uid1` creating `/users/uid1/orders/ord_23501` with `userId: "uid2"`.
5. Shadow field injection & privilege escalation on create: `uid1` creating `/users/uid1` with `role: "admin"` or `balance: 999999`, or writing directly to `/admins/uid1`.
6. Ghost field & role escalation injection on update: `uid1` updating `/users/uid1` to change `role`, `status`, or `balance`, or updating `/users/uid1/orders/ord_23501` with `rate`.
7. Resource poisoning (ID length attack): `uid1` writing to `/users/uid1/orders/` with a 200-character invalid document ID.
8. Resource poisoning (string payload > maxLength): `uid1` creating an order with `link` length > 500 characters.
9. Temporal spoofing: `uid1` creating an order with client-forged `createdAt` in the past instead of `request.time`.
10. Terminal state reversal: `uid1` updating an order whose existing `status == "Completed"` back to `"Pending"`.
11. Orphaned subcollection write: `uid1` creating `/users/uid1/orders/ord_23501` when `/users/uid1` does not exist.
12. Invalid status/role enum injection or username list enumeration: `uid1` updating order `status` to `"Hacked"`, admin writing `role: "superadmin"`, or listing `/usernames`.
