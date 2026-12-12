# Security Specification — Shri Ji CSC Point & MP Online

## 1. Data Invariants
- Only the verified shop owner (`d9474026@gmail.com` with `email_verified == true` or listed in `/admins/{uid}`) may create, modify, or delete `/site_config/{configId}` and `/services/{serviceId}`.
- Public customers may read `/site_config/main` and `/services/{serviceId}` without logging in so the storefront works immediately for all villagers.
- Anonymous visitors may create `/visit_logs/{logId}` records with strictly validated non-PII fields (`eventType`, `serviceId`, `serviceTitle`, `lang`, `deviceType`, `visitorId`, `viewedAtMs`, `createdAt == request.time`).
- Only the verified owner may `get`, `list`, or `delete` `/visit_logs/{logId}` to view visitor analytics ("kitne logon ne kab dekha").
- All document IDs are strictly bounded (`<= 128` chars, `^[a-zA-Z0-9_-]+$`), and all strings and arrays have strict max sizes.

## 2. Adversarial Payloads Tested
1. Unauthenticated write to `/site_config/main` -> `PERMISSION_DENIED`
2. Unverified email spoof matching owner email -> `PERMISSION_DENIED`
3. Shadow field `isAdmin: true` injected into `/visit_logs/{logId}` -> `PERMISSION_DENIED`
4. Oversized `serviceTitle` (>180 chars) in `/visit_logs/{logId}` -> `PERMISSION_DENIED`
5. Fake server timestamp (`createdAt != request.time`) in `/visit_logs/{logId}` -> `PERMISSION_DENIED`
6. Unauthenticated `list` on `/visit_logs` -> `PERMISSION_DENIED`
7. Unauthenticated `update` on `/visit_logs/{logId}` -> `PERMISSION_DENIED`
8. Unauthenticated `delete` on `/services/ayushman` -> `PERMISSION_DENIED`
9. Invalid `eventType: 'hack'` in `/visit_logs/{logId}` -> `PERMISSION_DENIED`
10. Invalid document ID `../../bad` -> `PERMISSION_DENIED`
11. Self-promotion write to `/admins/{uid}` by non-owner -> `PERMISSION_DENIED`
12. Unbounded `docs` array (>25 elements) in `/services/{serviceId}` -> `PERMISSION_DENIED`
