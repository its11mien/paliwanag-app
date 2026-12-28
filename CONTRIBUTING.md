# Contributing to Paliwanag

Thank you for your interest in contributing to Paliwanag. Please read these guidelines before opening a pull request so reviews stay fast and focused.

## Local Setup

1. Use the Node.js version pinned in `.nvmrc` (Node 24+).
2. Install dependencies:

   ```bash
   npm ci
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Before opening a pull request, confirm all checks pass locally:

   ```bash
   npm run lint
   npx next typegen && npx tsc --noEmit
   npx vitest run --coverage
   npm run build
   ```

## Issue-First Rule

- **Features and refactors:** Open an issue first and wait for maintainer approval before writing code or submitting a pull request.
- **Small fixes:** Bug fixes with clear reproductions, typos, and documentation improvements may be submitted directly without a prior issue.

## Architecture and Code Conventions

All new code and edits must follow these rules:

- **Strict MVVM separation:** Keep business logic, state, and side effects in ViewModels (`viewmodel/`), data types, constants, and pure helpers in Models (`model/`), and presentation only in Views (`view/`).
- **Centralized constants only:** Do not hardcode user-facing UI labels, copy, icons, or magic values inside View components. Define and import them from the feature's centralized `*View.constants.ts` (or shared constants) file.
- **Repository guardrails:** Do not add barrel files (`index.ts` / `index.tsx` in `src/`), `__tests__/` folders, or `.spec.ts(x)` files. Colocate unit tests next to source files as `<Name>.test.ts(x)`.
- **Shared primitives:** Reuse shared UI components (`Button`, `Input`, `Badge`, `Card`, `Modal`, etc.) instead of raw styled HTML elements.

## Scope and Limits

- Keep pull requests small and focused on a single concern.
- Do not add new dependencies to `package.json` without prior approval on an issue.
- **Out of scope (will be closed):** Adding a backend server, database, user accounts, server-side API key storage, telemetry, or any change that breaks Paliwanag's zero-backend, bring-your-own-key (BYOK) privacy model.

## Review Expectations

Pull requests are reviewed by the maintainer on a best-effort schedule. Clear descriptions, linked issues, and passing local checks help get your changes reviewed faster.
