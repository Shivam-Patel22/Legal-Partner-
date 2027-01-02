# Phase 9 — Physical Android & iOS Device Testing Guide

**Application:** My Legal Team (`legal-partner-mobile`)  
**Package / Bundle ID:** `com.legalpartner.app`  
**Scheme:** `legalpartner`  
**EAS Project ID:** `e15e8c3d-6ef0-4e32-a985-75314c73ac5f`  
**Production Backend:** `https://api.mylegalteam.cv/api/v1`  
**Branch:** `final-mobile-development`  
**Latest Android Preview APK (Phase 9.3.3):** https://expo.dev/accounts/legal-partner-org/projects/legal-partner-mobile/builds/6bd77917-2d5b-4919-b70f-41e765e24acb

> **Safety Rule:** Never run destructive testing (account deletion, real payments, real invitations, mass emails, or push blasts) against live production data. Use approved test accounts only.

---

## 1. Development Environment & Build Strategy

### Recommended Workflow (Windows)
Use **EAS Cloud Builds** for internal Android APK testing and future iOS TestFlight testing — **Android Studio and a local Mac are not required** for cloud builds.

### Pre-Build Verification Commands (Run Manually Outside Sandbox)
```powershell
Set-Location mobile
npx expo-doctor
npx expo install --check
npx expo config --type public
```

### Android Internal Preview APK (Do Not Run Until Approved)
```powershell
Set-Location mobile
npx eas-cli whoami
npx eas-cli build --platform android --profile preview
```
- Produces an installable `.apk` (`buildType: "apk"`).
- Uses `https://api.mylegalteam.cv/api/v1` with **HTTPS-only** (`usesCleartextTraffic: false` enforced unconditionally for `preview` and `production`).
- `RECORD_AUDIO` permission is stripped.

### iOS Internal / TestFlight Build (Windows Compatible via EAS Cloud)
- Requires an active **Apple Developer Program** account and EAS login.
- Internal ad-hoc builds require registering target iPhone UDIDs; **TestFlight** allows inviting testers by email without manual UDID registration.
- No macOS / Xcode required to run `eas build --platform ios`.
- macOS / Xcode is only required for local iOS simulators or native debugging outside EAS.

---

## 2. Expo Go vs Custom Build Compatibility Matrix

| Feature | Expo Go | Preview APK / Dev Build | Notes |
|---|---|---|---|
| Public CMS, Services, Jobs | Supported | Supported | Standard REST/UI |
| Login, Registration, OTP, Trusted-Device OTP | Supported | Supported | Uses SecureStore + headers |
| Biometric App Lock (Face ID / Fingerprint) | Partial | **Full** | Verify on physical hardware |
| Document Picker / Resume Uploads | Supported | **Full** | Verify PDF/DOC/DOCX <= 2 MB |
| Image Picker (Profile Photo / Service Image) | Supported | **Full** | Verify EXIF stripped & permission denial |
| Invoice PDF Download & Native Share | Partial | **Full** | Verify viewer preview & share sheet |
| **Remote Push Notifications (FCM v1 / APNs)** | **Not supported** | **Required** | Needs FCM v1 / APNs credentials |
| HTTPS-only / `blockedPermissions` check | N/A | **Required** | Native manifest config |

---

## 3. Feature Testing Matrix (All Physical Tests Currently `NOT RUN`)

| Test ID | Module | Test Scenario | Preconditions | Expected Result | Actual Result | Status | Severity |
|---|---|---|---|---|---|---|---|
| BRAND-01 | Branding | Official launcher & adaptive icon | Fresh APK install | Crisp blue geometric M mark on white background; no Expo placeholder | — | NOT RUN | P2 |
| BRAND-02 | Branding | Official wordmark logo in headers | Public, Auth, Portals | `my-legal-team-logo-1.png` displayed clearly; no old chat-bubble logo | — | NOT RUN | P2 |
| BRAND-03 | Typography | Inter font across all portals | Physical Android device | Clean Inter font (400–800) everywhere; NO decorative Android system font | — | NOT RUN | P1 |
| BRAND-04 | UI/UX | Warm-cream palette & accessibility scaling | Increase system font size | `#F7F4EF` background, `#080808` pill buttons, `#438E91` accent; no clipping | — | NOT RUN | P2 |
| START-01 | Startup | Cold start (logged out) | Fresh install | Splash → Public home; no protected content flash | — | NOT RUN | P1 |
| START-02 | Startup | Cold start (logged in) | Valid stored session | Restores session; biometric lock if enabled | — | NOT RUN | P0 |
| START-03 | Startup | Launch in Airplane Mode | Offline device | Shows offline/error state; no crash or hang | — | NOT RUN | P1 |
| AUTH-01 | Auth | Login + Email OTP | Test account | OTP required; valid code creates session | — | NOT RUN | P0 |
| AUTH-02 | Auth | Trusted-device OTP (< 24h) | Verified mobile install | Logout & re-login skips OTP; password still required | — | NOT RUN | P0 |
| AUTH-03 | Auth | Trusted-device cross-account | Account A trusted, login B | Account B still requires OTP | — | NOT RUN | P0 |
| AUTH-04 | Auth | Biometric unlock & denial | Enrolled biometrics | Unlock succeeds; denial does not crash | — | NOT RUN | P1 |
| AUTH-05 | Auth | Logout-all revocation | 2 sessions active | Both sessions & trusted devices revoked | — | NOT RUN | P0 |
| AUTH-06 | Auth | Account deletion (staging only) | `FEATURE_ACCOUNT_DELETION=true` | Password + `DELETE` required; owner blocked; `avatarUrl` cleared | — | NOT RUN | P0 |
| AUTH-07 | Role Guard | CUSTOMER login & redirect | Customer test account | Lands on Customer Portal (`/(customer)`); NEVER shows Admin Panel | — | NOT RUN | P0 |
| AUTH-08 | Role Guard | PROVIDER login & redirect | Provider test account | Lands on Provider Console (`/(provider)`); blocked from Admin/Customer | — | NOT RUN | P0 |
| AUTH-09 | Role Guard | ADMIN login & redirect | Authorized admin account | Lands on Admin Panel (`/(admin)`) and loads Platform Overview KPIs | — | NOT RUN | P0 |
| AUTH-10 | Role Guard | Account switch cache isolation | Switch Admin → Customer | Old admin dashboard data cleared immediately; no 403 error banner | — | NOT RUN | P0 |
| API-01 | Auth / API | Sign-in startup & production HTTPS API | Logged-out APK install | Opens directly on Sign In; existing website accounts authenticate against `https://api.mylegalteam.cv/api/v1` (no loopback error) | — | NOT RUN | P0 |
| DRAWER-01 | Navigation | Left-side Portal Drawer | Customer & Provider Overview + Hubs | Tapping top-left My Legal Team brand opens role-specific drawer; closes on tap outside / Android back button | — | NOT RUN | P1 |
| HUB-01 | Customer | Consultations & Quotations | Customer account | Lists consultant bookings; Quotations shortcut opens Bookings & Quotations | — | NOT RUN | P1 |
| HUB-02 | Shared Hub | Studio & Clinics | Customer & Provider accounts | Lists video sessions and workshop registrations / hosted workshops | — | NOT RUN | P1 |
| HUB-03 | Shared Hub | Build Legal Team / Collaboration Hub | Customer & Provider accounts | Lists workspaces; create workspace & accept/decline invite work | — | NOT RUN | P1 |
| HUB-04 | Shared Hub | Engagements & Requirements / Leads | Customer & Provider accounts | Lists requirements & engagements; accept engagement works | — | NOT RUN | P1 |
| HUB-05 | Customer | Compliance Calendar | Customer account | Lists compliance profile & deadlines; toggle Pending ↔ Completed works | — | NOT RUN | P1 |
| CUST-01 | Customer | Browse services & search | Public / Customer | Lists load cleanly; filters & pagination work | — | NOT RUN | P2 |
| CUST-02 | Customer | Profile photo upload/remove | Customer logged in | JPEG/PNG/WebP uploads; remove clears avatar | — | NOT RUN | P2 |
| CUST-03 | Customer | Invoice PDF download & share | Existing test invoice | Opens valid PDF via native share/preview sheet | — | NOT RUN | P1 |
| CUST-04 | Customer | Job apply + resume upload | Published test job | PDF/DOC/DOCX uploads & attaches `resumeDocumentId` | — | NOT RUN | P1 |
| PROV-01 | Provider | Service create/edit + image | Provider logged in | Cover preview, replace, remove saved cleanly | — | NOT RUN | P2 |
| PROV-02 | Provider | Interview reschedule | Scheduled test interview | Date/time updated (`UPDATED`), candidate notified | — | NOT RUN | P1 |
| PROV-03 | Provider | Invoice PDF download & share | Company invoice | Valid PDF matches stored totals; read-only | — | NOT RUN | P1 |
| CRM-01 | Practice | Clients CRUD + archive/restore | Starter+ test account | Create, edit, search, archive, restore work | — | NOT RUN | P1 |
| CRM-02 | Practice | Enquiries + convert to client | Starter+ test account | Enquiry converts once; duplicate blocked | — | NOT RUN | P1 |
| CRM-03 | Practice | Appointments reschedule/cancel | Starter+ test account | Date range validated; calendar refreshed | — | NOT RUN | P1 |
| CRM-04 | Practice | Team invite, resend & cancel | Business/Firm+ account | Invite created; resend rotates token; cancel works | — | NOT RUN | P1 |
| CRM-05 | Practice | Accept invite (no org) | Authenticated invitee | Profile → Accept Invitation Code joins org | — | NOT RUN | P0 |
| ADM-01 | Admin | Admin dashboard & invoice PDF | Authorized admin | Loads KPIs; authorized invoice PDF downloads | — | NOT RUN | P1 |
| PUSH-01 | Push | Permission prompt & denial | Dev/preview build | Asks once; denial never blocks login | — | NOT RUN | P1 |
| PUSH-02 | Push | Foreground / BG / cold-start | FCM v1 + APNs configured | Generic lock-screen text; tap navigates via allowlist | — | NOT RUN | P0 |
| PUSH-03 | Push | Logout push revocation | Registered device | Logout unregisters current device token | — | NOT RUN | P0 |
| NET-01 | Network | Slow / timeout / 401 expiry | Throttled network | Clean errors; no duplicate financial submissions | — | NOT RUN | P1 |

---

## 4. Performance Measurement Procedures

Record on physical mid-range Android + iPhone using a stopwatch / Android Studio Profiler / Xcode Instruments (never invent numbers):
1. **Cold startup duration** (icon tap → first interactive screen, 3 runs averaged).
2. **Login duration** (button tap → home route visible, Wi-Fi vs 4G).
3. **Dashboard request count & duplicate requests** (check backend logs / proxy).
4. **Invoice PDF download & share latency**.
5. **Memory footprint** during 5-minute browsing across Services, Jobs, and Messages.

---

## 5. Bug Severity Classification

- **P0:** Critical security defect, data loss, cross-account/org leak, or app-wide crash.
- **P1:** Major workflow failure or store submission blocker.
- **P2:** Moderate functionality or usability issue.
- **P3:** Minor visual or layout issue.

---

## 6. Known Release Blockers (Pending)

1. **Isolated MongoDB integration tests** (`accountDeletion.test.ts`, `marketplaceInvoicePdf.test.ts`, `nativeTrustedDevice.test.ts`) pending Docker/MongoDB environment.
2. **Production release gates OFF by default:** `FEATURE_ACCOUNT_DELETION` and `FEATURE_NATIVE_PUSH_NOTIFICATIONS`.
3. **Push credentials & delivery testing:** Android **FCM v1** and iOS **APNs** credentials must be configured in EAS before testing remote push delivery.
4. **Store compliance:** Public web account-deletion request URL (in read-only `client/`), formal data-retention policy approval, and digital SaaS subscription billing decision (Play Billing / Apple IAP).
5. **Phase 9.4 & Release:** iOS internal build, physical iPhone testing, final regression testing, production Android AAB / iOS builds, and Play Store / App Store publishing.
