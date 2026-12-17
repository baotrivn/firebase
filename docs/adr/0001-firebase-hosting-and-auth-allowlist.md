# ADR-0001: Firebase Hosting, Google Auth Allowlist & RBAC

- **Status**: Accepted
- **Date**: 2026-12-18
- **Deciders**: Project Owner

## Context

The portal is hosted at `baotrivn.web.app` on Firebase. It needs a welcoming public landing page followed by authentication so that **several authorized Google accounts** can log in and manage maintenance assets, with clear permission boundaries from day one.

## Decision

1. **Hosting**: Deploy the web application to Firebase Hosting (`baotrivn.web.app`).
2. **Authentication**: Use **Firebase Authentication** with the **Google Sign-In** provider.
3. **Authorization (Allowlist + RBAC)**:
   - Public routes: Landing / Welcome page (`/`) and Sign-In entry.
   - Protected routes: Everything under `/app/*` requires a valid Firebase ID token **and** an assigned role in the backend allowlist (stored in Firestore `users/{email}` and mirrored to Firebase Auth Custom Claims for fast enforcement).
   - Anyone signing in with a non-allowlisted Google account receives an "Access Pending / Not Authorized" screen and zero access to backend APIs or vault data.
4. **Roles (Included from Phase 1)**:
   - **`admin`**: Full access — manage allowlisted users and roles, create/edit/delete assets, maintenance logs, and attachments, and export the vault ZIP.
   - **`editor`**: Full operational access — create/edit/delete assets, maintenance logs, and attachments, and export the vault ZIP. Cannot manage user roles.
   - **`viewer`**: Read-only access — browse asset hierarchy, inspect asset details, view maintenance logs, download/preview invoices and attachments, and optionally export the vault ZIP. Cannot mutate any data.

## Alternatives Considered

- **Equal access for all allowlisted users**: Rejected — having `admin`, `editor`, and `viewer` from day one is inexpensive to implement and avoids retrofitting security checks later when adding family members, guests, or technicians.
- **Open Google Sign-In (any Google account)**: Rejected — private maintenance portal.

## Consequences

### Positive
- Seamless Google login UX for multiple accounts.
- Least-privilege RBAC enforced consistently on the backend (Cloud Functions) and reflected in the UI (hiding edit controls for `viewer` and user-management controls for non-`admin`).
- Bootstrap admins can be configured via environment variable (`INITIAL_ADMIN_EMAILS`) for zero-friction initial setup.

### Negative / Risks
- Requires a lightweight user-role management view for `admin` users (planned in Phase 1/2).
