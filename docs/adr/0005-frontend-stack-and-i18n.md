# ADR-0005: Frontend Stack & Multilingual (i18n) Architecture

- **Status**: Accepted
- **Date**: 2026-12-18
- **Deciders**: Project Owner

## Context

BaoTriVN needs a pleasant, responsive web frontend hosted on Firebase Hosting (`baotrivn.web.app`), with English as the primary language and Vietnamese (`vi`) added cleanly without refactoring components later. The codebase should be straightforward for both human developers and AI agents to maintain.

## Decision

1. **Frontend Stack**:
   - **React + TypeScript + Vite** (SPA deployed to Firebase Hosting).
   - **Tailwind CSS** for clean, maintainable, responsive UI styling.
   - **React Router** for public welcome page (`/`) vs. authenticated portal routes (`/app/...`).
2. **Backend Stack**:
   - **TypeScript** on **Firebase Cloud Functions v2** (Node.js 22 LTS), sharing domain types and Markdown/CSV parsers via a shared workspace package (`packages/domain/`).
3. **Internationalization (i18n)**:
   - Use **`i18next` + `react-i18next`** with structured JSON translation namespaces (`web/src/locales/en/*.json`, `web/src/locales/vi/*.json`).
   - All user-visible strings MUST use translation keys from day one — zero hardcoded UI copy.
   - Dates and currencies use `Intl.DateTimeFormat` and `Intl.NumberFormat` respecting the active locale and asset currency (e.g., `EUR`, `VND`, `USD`).

## Alternatives Considered

- **Next.js / SSR**: Rejected — unnecessary complexity for a private authenticated portal with a simple public welcome page.
- **SvelteKit / Vue**: Both viable, but React + TypeScript + Vite provides the lowest friction and broadest Firebase + TypeScript ecosystem.

## Consequences

### Positive
- Shared TypeScript domain model between frontend and Cloud Functions eliminates schema drift.
- Fast local dev loop with Vite + Firebase Emulator Suite.
- Adding Vietnamese (or German) UI later is purely adding/completing locale JSON files.

### Negative / Risks
- Requires maintaining a small workspace monorepo (`web/`, `functions/`, `packages/domain/`).
