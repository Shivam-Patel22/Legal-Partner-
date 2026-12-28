# DATABASE_AND_DATA_SYNC.md

## 1. Single Authoritative Database
- Both `client/` (Next.js) and `mobile-app/` (Expo) communicate exclusively with the same Express.js `/api/v1` backend backed by **MongoDB** (`server/src/models/*`).
- No separate mobile database or duplicated business records exist.

## 2. Synchronization & Cache Invalidation Strategy
- **Server-State Management:** `mobile-app` uses `@tanstack/react-query` (`staleTime: 30_000`, `retry: 1`) for authoritative server reads.
- **Mutations & Freshness:** Any create/update/delete operation on mobile must invalidate affected React Query keys (`queryClient.invalidateQueries`) so mobile immediately reflects the authoritative server state, while MongoDB immediately serves the updated state to the website.
- **Offline / Transient Handling:** Network errors and timeouts (`15s`) are normalized cleanly in `apiClient.ts` with user-visible retry controls (`ErrorMessage`) and duplicate-submission guards (`loading` state on all submit buttons).
- **Onboarding Persistence:** `onboarding_completed` is stored locally in `AsyncStorage` and is deliberately preserved across `logout()`.
