# Manual QA Checklist — Legal Partner Mobile Client

**Project:** Confidential Legal Lateral Placement Platform  
**Target Environment:** Expo Go on iOS (iPhone / iPad) and Android (Phone / Tablet)  
**Purpose:** End-to-end verification across devices, roles, network degradation, and accessibility.

---

## 1. Quick Reload & Environment Commands

| Action | Physical Device (Expo Go) | Development Terminal |
| :--- | :--- | :--- |
| **Reload JavaScript Bundle** | Shake device → Tap **"Reload"** | Press `r` in terminal |
| **Open Expo Developer Menu** | Shake device or 3-finger long press | Press `m` in terminal |
| **Clear Metro Cache & Restart** | Force close Expo Go | Run `npx expo start -c` in `mobile/` |
| **Toggle Light / Dark Preview** | Device System Settings | Press `Shift + a` / developer menu |

---

## 2. Test Device Matrix

Execute testing on the following 3 device classes:
1. **Compact Phone:** iPhone SE / iPhone 13 mini / Android 360x640dp (Tests 360–375dp layout boundaries).
2. **Standard / Flagship Phone:** iPhone 15 Pro / Samsung Galaxy S23 (Tests 390–430dp standard screens and notch/Dynamic Island insets).
3. **Large Display / Tablet:** iPad Pro / Android Tablet (Tests `width >= 768` master-detail split panes).

---

## 3. Core Role-Based Testing Matrix (10 Roles)

For each role, sign in via **Sign In to Workspace**, verify the personalized dashboard and permitted views, and test the Active Role Scope switcher if logged in as Admin.

| # | Platform Role | Initial Home Screen | Key Permitted Screens to Verify | Specific Role Actions to Check |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **SUPER_ADMIN** | Admin Governance Overview | All 14 views + Admin Access Requests | Switch role scope in More tab; run audit Merkle verification; approve pending access request. |
| **2** | **PLATFORM_ADMIN** | System Health & Infrastructure | All 14 views + Admin Access Requests | Review API latency, check queue depth, inspect SRA compliance logs. |
| **3** | **RECRUITER** | Retained Pipeline & Placements | Mandates, Candidates, Interviews, Messages | Search mandates; expand candidate dossier (`REF-7718`); request Stage 2 consent. |
| **4** | **SENIOR_CONSULTANT** | Senior Portfolio Overview | Mandates, Candidates, Portability, Interviews | Review 10D portability score; inspect 3 financial scenarios (Conservative, Projected, High in GBP). |
| **5** | **CONSULTANT** | Daily Execution Tasks | Mandates, Candidates, Conflicts, Interviews | Tap task checklist to toggle completion; open candidate detail; check SRA conflict tags. |
| **6** | **RESEARCH_ANALYST** | Market Mapping & Density | Mandates, Candidates, Analytics | Inspect practice demand progress bars; check data quality queue; verify firm tier distribution. |
| **7** | **ACCOUNT_MANAGER** | Law Firm Accounts & Checkpoints | Mandates, Interviews, Messages | Review 30/90/365d post-placement integration checkpoints; send encrypted chat message. |
| **8** | **FIRM_USER** | Committee Hiring Mandates | Mandates, Interviews, Candidates (Anonymised) | Verify strict candidate pseudonymity (direct identities hidden); review committee debrief scorecard. |
| **9** | **CANDIDATE** | Candidate Self-Service Dossier | Portability, Consent & NDAs, Messages | Review placement journey; test DPDP Section 6 statutory consent withdrawal with confirmation alert. |
| **10**| **COMPLIANCE_OFFICER** | Compliance & Conflict Oversight | Audit Logs, Conflicts, Consent-NDA | Verify immutable cryptographic Merkle chain (`POST /api/v1/admin/audit-logs/verify`); export audit pack JSON. |

---

## 4. Screen-by-Screen Test Cases

### 4.1 Authentication & Registration (`login.tsx`, `signup.tsx`)
- [ ] **Empty Validation:** Tap **"Sign In"** with blank inputs. Confirm inline error: *"Valid corporate email address is required"*.
- [ ] **Focus Chaining:** On registration form, type name → press **Next** on keyboard → cursor automatically moves to Company, Phone, Email, and Password.
- [ ] **Password Toggle:** Tap the eye icon in the password field. Confirm password toggles between masked bullets and plain text.
- [ ] **Biometric Login Prompt:** If device has Face ID / Touch ID / Fingerprint enrolled, return to app after backgrounding and test unlock simulation.
- [ ] **Access Request States:** Sign in with an account that is `PENDING` or `REJECTED`. Verify amber/red banner displays clear administrative guidance.

### 4.2 Retained Mandates (`mandates.tsx`)
- [ ] **Practice Filters:** Tap chips (*Private Equity*, *M&A*, *Litigation*, *Finance*). List updates instantly.
- [ ] **New Mandate Creation:** Tap **"New Mandate"** (if authorized). Fill required fields in bottom sheet and tap **"Create Mandate Brief"**. Verify optimistic list update and dismissal.
- [ ] **Tablet Split Pane:** Rotate iPad to landscape. Verify left master list pane stays accessible while right pane displays brief description.

### 4.3 Candidate Discovery (`candidates.tsx`)
- [ ] **100% Anonymity Verification:** Verify NO real names appear anywhere. All candidates must display reference codes (`LP-MUM-MA-001`, `REF-7718`).
- [ ] **Stage 2 Consent Request:** Tap **"Request Stage 2 Consent"**. Verify button shows loading spinner, disables against double-tap, and displays success toast.
- [ ] **Screen Capture Shielding:** Attempt to take a screenshot on an Android device. Verify system blocks or notifies of protected content (`expo-screen-capture`).

### 4.4 Encrypted Messaging (`messages.tsx`)
- [ ] **Thread Navigation:** Tap a conversation thread. Verify encrypted chat view opens with security badge (*AES-256 GCM Audited Channel*).
- [ ] **Keyboard Behavior:** Tap message input. Verify `KeyboardAvoidingView` keeps the input bar and **Send** button visible above the keyboard without overlap.
- [ ] **Dispatch & Guard:** Type a message and tap send. Verify input clears and message appears immediately in thread. Tap send with empty input — button must be disabled.

### 4.5 Interviews & Calendar (`interviews.tsx`)
- [ ] **Tabs Switching:** Toggle between **"Upcoming"** and **"Past & Debriefs"**.
- [ ] **ICS Calendar Export:** Tap **"Export ICS"**. Verify native system share sheet opens with `.ics` calendar payload (`expo-sharing`).
- [ ] **Debrief Scorecard:** On past interview cards, verify technical, cultural, and portability scores render alongside hiring recommendation.

### 4.6 Consent & NDA Register (`consent-nda.tsx`)
- [ ] **Statutory DPDP Withdrawal:** Tap **"Withdraw Consent (DPDP Sec 6)"**. Verify confirmation dialog appears: *"Are you sure you want to withdraw statutory DPDP Section 6 consent?"*.
- [ ] **NDAs Sealed Tab:** Tap **"Bilateral NDAs"** tab. Verify status badges (*EXECUTED & SEALED*, *UNDER REVIEW*) and expiration dates.

### 4.7 Lateral Conflict Clearance (`conflicts.tsx`)
- [ ] **SRA Principles Header:** Verify SRA Code of Conduct compliance guidance renders.
- [ ] **Ethical Wall Check:** Inspect conflict entries with adverse parties; verify ethical wall status indicators.

### 4.8 10-Dimension Portability Model (`portability.tsx`)
- [ ] **Candidate Selector:** Select different candidate references (`REF-7718`, `LP-LON-PE-091`).
- [ ] **Financial Forecasts:** Verify 3 scenario cards display in GBP (£).
- [ ] **10-Dimension Audit:** Verify dimension bars (Historical Billings, Client Portability, etc.) render verified evidence badges.

### 4.9 Market Analytics (`analytics.tsx`)
- [ ] **DPDP Cell Suppression:** Verify notice confirming metrics with <5 partners are suppressed to protect confidentiality.
- [ ] **CSV Export:** Tap **"Export Market CSV"**. Verify system share sheet opens with `legal-partner-analytics.csv`.

### 4.10 Audit Logs (`audit-logs.tsx`)
- [ ] **Merkle Verification:** Tap **"Verify Chain"**. Verify cryptographic check runs and displays confirmation banner with head block digest.
- [ ] **Export Audit Pack:** Tap **"Export Audit Pack"**. Verify JSON compliance bundle generates and opens share dialog.

### 4.11 Offline Degradation & Error Recovery
- [ ] **Airplane Mode Check:** Turn on Airplane Mode on your phone.
- [ ] **Network Banner:** Verify amber **"Offline — Operating from Secure Cache"** banner appears at the top.
- [ ] **Cached Reading:** Navigate between previously loaded tabs (Mandates, Candidates, Portability). Verify cached data renders without crashes (stale-while-revalidate).
- [ ] **Error Panel & Retry:** Trigger a fresh fetch with airplane mode active. Verify `ErrorPanel` renders with a functional **"Retry"** button.

---

## 5. What to Screenshot for QA Sign-Off

Capture the following 6 screenshots for audit documentation:
1. **Sign In screen** showing branded palette and typography.
2. **Role Dashboard** for Recruiter and Super Admin showing KPI cards.
3. **Candidate Dossier** showing pseudonymous reference `REF-7718` and anonymity badge.
4. **Active Messaging Thread** with keyboard open showing the input bar clearly above keyboard.
5. **Portability Model (10D)** showing 3 GBP forecast cards.
6. **Merkle Audit Log Verification** showing green verification confirmation banner.

---

## 6. QA Issue Report Template

If you discover an issue during testing, record it using this standard format:

```markdown
### [BUG-ID] Short Title of Issue
* **Device / OS:** (e.g. iPhone 15 Pro, iOS 17.5 / Pixel 8, Android 14)
* **Screen / View:** (e.g. Mandates / Candidates / Messages)
* **Active Role:** (e.g. RECRUITER / SUPER_ADMIN / FIRM_USER)
* **Steps to Reproduce:**
  1. Navigate to ...
  2. Tap on ...
  3. Enter text ...
* **Expected Result:** (What should happen)
* **Actual Result:** (What actually happened, e.g. layout shift, button unclickable)
* **Screenshot / Video:** (Attach image or description)
```
