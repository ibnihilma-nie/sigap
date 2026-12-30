# SIGAP Phase 2 — staging and release checklist (Issue #12)

Base: merge of PR #13. This branch preserves the original visual assets, layout, motion and SIGI mascot. Do not deploy this branch to production until the release gates below are verified.

## School reference (SMP/MTs Jabodetabek)

- Official source: https://referensi.data.kemendikdasmen.go.id/satpen/cari
- Administrator → Sekolah Mitra → Catat referensi resmi. Review the official record, then transcribe its NPSN (8 characters), exact school name, jurisdiction and SMP/MTs level. The administrator's ID and review timestamp are stored. This is a **curated, human-verified import**, not an official automated API connection. No school reference rows are seeded.
- The activation endpoint requires a current matching reviewed record, normalized exact name, jurisdiction and unique active NPSN. New member or teacher code use also requires that record. Existing sessions/accounts are not forcibly revoked solely for a legacy missing NPSN; operators must review existing schools and disable incorrect ones.
- For a comprehensive bulk sync obtain an authorized machine-readable export/API from Kemendikdasmen (and Kemenag for MTs where necessary), data-use terms, update cadence, jurisdiction mapping and a human reconciliation process. Do not scrape a gated operator login or guess names/NPSNs.

## Guardian access and safety

Student Profile → create one-time 10-minute code → guardian claims in Profile → student explicitly approves the named account → administrator verifies **identity and legal authority offline** → relationship active. Either party can revoke; entitlement checks consult active relationship each time. Guardian does not receive reports, chat content, answer-level data or mapping results. No identity documents are uploaded. Production requires a documented identity/authority verification process, audit and retention policy, safeguarding lead, trained human coverage and escalation channels; a checkbox alone is not proof of a legal relationship. Existing school member codes remain a school association mechanism, not proof of guardianship.

School mapping now sends no automatic urgency flag; legacy automated urgency summaries are excluded from the BK dashboard. Explicit share only, and student can withdraw summary from the BK dashboard. Mapping scoring and report prioritization are design heuristics, not validated clinical measurements. Obtain child-protection and psychology expert review. No claim of 24-hour monitoring. A student without school access can use free private safety guidance and referral information; no school receives an individual report. A real confidential intake service and verified professional referral/booking require a staffed service and approved providers; do not collect a case without someone responsible to respond.

Free chat: server sets a daily **persistence** quota (SIGAP_FREE_CHAT_DAILY, default 50; counts new user turns, minimum one per save). The local rule-based conversation remains available, including immediate danger guidance even during request failures or quota exhaustion. This is not yet a provider-backed conversation quota. BK and admin cannot access student/parent chat APIs.

## QRIS (candidate provider Midtrans Core API)

Official provider docs:
- https://docs.midtrans.com/reference/qris
- https://docs.midtrans.com/reference/get-transaction-status
- https://docs.midtrans.com/docs/https-notification-webhooks

Default OFF. Merchant owner must obtain a verified merchant account, QRIS activation/KYC, confirm current BI authorization and supported Core API version, approve commercial terms, and configure an HTTPS notification URL /api/qris-webhook. Server-only environment variables:
- SIGAP_QRIS_ENABLED=true (only after explicit approval and staging checks)
- MIDTRANS_MODE=sandbox or production — use **separate databases**, never switch an existing pending order's mode.
- MIDTRANS_SERVER_KEY (secret; never commit or put in browser)
- SIGAP_PRICE_CHAT (20000), SIGAP_PRICE_PARENT_SEMINAR (25000); proposals only, confirm server prices before launch.
- Other proposed configurable prices in code: MAPPING 35000, PSYCHOLOGIST 200000, PACKAGE 149000. Checkout for mapping, psychologist and package deliberately blocked until deliverable entitlements and provider operations are approved; legacy school semester access remains manual, not automatically verified.

Parent can create an order for verified linked student's chat, or an independently published parent seminar. Server determines amount/order ID; checkout asks provider status before charging to avoid duplicate charge. QR links only from the configured provider; signed notification is checked using constant-time comparison and a fresh authenticated status request confirms order ID, amount, transaction ID, QRIS method and state. Production settlement creates one entitlement or ticket; sandbox settlement never creates production access. Failed, expired, cancelled, refunded or review cases are handled without granting access. Late payments or partial refunds require manual reconciliation; refund initiation is not implemented. A ticket is a unique opaque ID, not a check-in QR yet.

**Required live staging verification**: valid dynamic QR rendering, mobile behavior, webhook routing and provider signature/status formats, charge idempotency after network interruption, repeated/reordered notifications, sandbox success/deny/expire/refund, expired seat hold followed by late payment, provider-side reconciliation and settlement reporting. No real merchant account, network payment, secrets or transactions have been used in development.

## Seminar inventory

BK creates school event with topic/category and capacity; administrator can publish independent paid parent seminar. Existing school events require organizer to configure capacity before accepting new reservations, without removing previous attendees. Free or school-included reservations use the same serialized capacity check and return a ticket ID. Paid event reserves a seat for 15 minutes, expires logically without payment, then issues a ticket only on verified production settlement. Duplicate reservation returns existing order; replay returns same ticket; refund releases ticket and seat. Operator should reconcile review cases and verify tickets at check-in. Automated check-in QR, refund initiation and event-cancellation/refund communications still need implementation/operational approval.

## Database and release

SQLite initializes local tables automatically. For hosted PostgreSQL use server/phase2-schema.sql **as schema owner in a staging database** before deploying code with the limited sigap_app role. SQL enables RLS, grants only the established server role and denies browser/API roles. Review SQL and run the project's database advisors on staging; do not apply to production during this PR. The code also supports owner-run fresh test databases. Back up the existing database first. No migration has been applied to a live project.

Test fixtures use in-memory SQLite/PGlite, synthetic identities/reference records and a stubbed payment transport only. They are never bundled or seeded in production. Run:
    npm test
    npm run build
    git diff --check

Release gate: production credentials, official full reference coverage, verified payment staging, consent and safeguarding SOP, secure retention/deletion and privacy assessment, accessibility checks in real browsers, expert review, psychologist scheduling and complete paid-product entitlements. These outstanding items remain open in #12. Do not merge this draft solely on passing unit tests.

## Follow-up: Mental Mapping v4 and QR dummy

The new 25 user-supplied SMP/MTs questions are organized as 9 Locus of Control, 8 Mental Well-being Scale, and 8 adapted Depression Anxiety Stress Scales. Each section retains the requested response scale. The result is a descriptive count of selected responses, not a diagnosis, clinical score, risk category or bullying-role inference. Older school schedules retain their original IDs and questions. Expert review remains required.

QR dummy is a non-scannable, explicitly labelled placeholder available only in the local parent demo on Profile/Seminar; no server requests, payment creation, premium grant or ticket issuance. The actual payment gateway remains disabled by default.
