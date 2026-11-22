# QA Fix Log — Legal Partner Mobile Client

**Project:** Confidential Legal Lateral Placement Platform (Mobile App)  
**Last Updated:** Phase B — Group 1 Complete  

---

## Group 1: Blockers & Dead / Broken Actions

| Issue ID | Severity | Root Cause | Summary of Change | Files Changed | Verification Test | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| **ISS-01** | **Blocker** | Tablet layout check `width >= 768` evaluated to true on phones rotated in landscape (e.g. 932x430), breaking screen layout due to inadequate height. | Updated condition to `width >= 768 && height >= 600`, preventing landscape phones from triggering tablet split-pane. | `mobile/app/(app)/candidates.tsx`, `mobile/app/(app)/mandates.tsx`, `mobile/app/(app)/messages.tsx` | `group1Fixes.test.ts` | **FIXED** |
| **ISS-02** | **Blocker** | `react-native-reanimated` 4.7.1 required native peer dependency `react-native-worklets` directly outside Expo Go. | Installed `react-native-worklets` via Expo SDK package manager and aligned React to 19.3.0. | `mobile/package.json`, `mobile/package-lock.json` | `npx expo-doctor` (20/20 checks passed) | **FIXED** |
| **ISS-03** | **High** | Statutory DPDP Section 6 consent withdrawal dispatched immediately on tap without user confirmation. | Added native `Alert.alert` confirmation prompt explaining statutory implications before executing mutation. | `mobile/app/(app)/consent-nda.tsx` | Code review & mock verification | **FIXED** |
| **ISS-04** | **High** | Auth screens lacked bottom safe-area insets, causing inputs and buttons to sit flush against the iPhone home indicator. | Passed explicit `edges={['top', 'bottom', 'left', 'right']}` to `<Screen>` in login and signup views. | `mobile/app/(auth)/login.tsx`, `mobile/app/(auth)/signup.tsx` | `group1Fixes.test.ts` | **FIXED** |
| **ISS-05** | **High** | "Request Stage 2 Consent" button lacked `disabled` guard while mutation was pending, risking double-submission. | Added `disabled={consentRequestMutation.isPending}` to the action Button. | `mobile/app/(app)/candidates.tsx` | Code review & component inspection | **FIXED** |
| **ISS-06** | **High** | Admin access request Approve and Reject buttons lacked `disabled` guards while pending. | Added `disabled={approveMutation.isPending}` and `disabled={rejectMutation.isPending \|\| !rejectionReason.trim()}`. | `mobile/app/(app)/admin/access-requests.tsx` | Code review & component inspection | **FIXED** |
| **ISS-07** | **High** | Chat message dispatch button lacked `accessibilityRole="button"` and `hitSlop` padding. | Added `accessibilityRole="button"` and `hitSlop={8}` to the send `Pressable`. | `mobile/app/(app)/messages.tsx` | Code review & AST audit | **FIXED** |
| **ISS-08** | **High** | Interview scheduling modal required manually typing raw ISO dates without format validation, risking 400 Bad Request. | Added ISO date validation, user-friendly helper text, and pre-populated upcoming default date. | `mobile/app/(app)/interviews.tsx` | `group1Fixes.test.ts` | **FIXED** |

---

## Group 2: Forms, Keyboard & State Handling

| Issue ID | Severity | Root Cause | Summary of Change | Files Changed | Verification Test | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| **ISS-09** | **Medium** | Registration form lacked keyboard focus chaining across name, phone, email, and password fields. | Added `useRef<TextInput>` chaining with `returnKeyType="next"` and `onSubmitEditing` across all registration inputs. | `mobile/app/(auth)/signup.tsx` | Code review & mock verification | **FIXED** |
| **ISS-10** | **Medium** | Password registration input lacked autofill hints for credential managers. | Added `autoComplete="new-password"` and `textContentType="newPassword"`. | `mobile/app/(auth)/signup.tsx` | `group2Fixes.test.ts` | **FIXED** |
| **ISS-11** | **Medium** | Active chat thread in `messages.tsx` lacked keyboard vertical offset on iOS, causing input bar overlap. | Added `keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}` to `KeyboardAvoidingView`. | `mobile/app/(app)/messages.tsx` | Code review & layout inspection | **FIXED** |
| **ISS-12** | **Medium** | `TextField` without explicit label evaluated `accessibilityLabel` to undefined on search inputs. | Added fallback `accessibilityLabel={label \|\| props.placeholder \|\| props.accessibilityLabel}` in `TextField.tsx`. | `mobile/src/components/common/TextField.tsx` | `group2Fixes.test.ts` | **FIXED** |
| **ISS-13** | **Medium** | Modal bottom sheets lacked keyboard avoidance, causing long forms to be covered by keyboard on small screens. | Wrapped `BottomSheet.tsx` sheet in `KeyboardAvoidingView` on iOS with `keyboardShouldPersistTaps="handled"`. | `mobile/src/components/common/BottomSheet.tsx` | Code review & layout inspection | **FIXED** |
| **ISS-14** | **Low** | Bot honeypot input in `signup.tsx` could be navigated by accessibility screen readers. | Added `importantForAccessibility="no-hide-descendants"`, `accessibilityElementsHidden={true}`, and `editable={false}`. | `mobile/app/(auth)/signup.tsx` | `group2Fixes.test.ts` | **FIXED** |

---

## Summary of Fix Progress

| Severity | Total Audited | Fixed (Groups 1 & 2) | Remaining |
| :--- | :---: | :---: | :---: |
| **Blocker** | 2 | **2** | 0 |
| **High** | 6 | **6** | 0 |
| **Medium** | 14 | **5** | 9 |
| **Low** | 8 | **1** | 7 |
| **TOTAL** | **30** | **14** | **16** |
