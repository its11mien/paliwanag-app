<p align="center">
  <img src="public/paliwanag_logo.svg" alt="Paliwanag" width="320" />
</p>

<h1 align="center">Paliwanag</h1>

<p align="center">
  Paliwanag is a browser-only web application that scans a GitHub repository and produces structured What / How / Why technical interview notes, an interactive data-flow explorer, and practice Q&amp;As grounded in the fetched source code. It is built for software engineers preparing to explain and defend a codebase during technical interviews.
</p>

## Table of Contents

- [Preview](#preview)
- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Testing and Quality](#testing-and-quality)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

## Preview

<p align="center">
  <img src="docs/media/overview.gif" alt="Animated overview of Paliwanag" width="100%" />
</p>

A higher-quality version is available as [an MP4 video](docs/media/overview.mp4).

## Overview

Paliwanag guides users through a four-step client-side workflow: entering a GitHub repository URL, reviewing statically filtered high-signal source files within a token budget, configuring a bring-your-own AI provider key (or running the built-in sample mode), and studying the generated interview cheat sheet. There is no Paliwanag backend server; GitHub API requests, AI synthesis requests, and optional key storage run directly in the user's browser.

## Key Features

- **Static-first repository filtering:** Excludes lockfiles, build artifacts, media, tests, and generated noise across languages before budgeting high-signal files against a 15,000-token cap.
- **Evidence-verified notes:** Cross-checks cited file paths and snippets against fetched file contents so claims are labeled as Found in code only when verified, or marked as Inferred otherwise.
- **Interactive Data Flow Explorer:** Renders multi-flow architecture graphs with automatic layout, Simple and Technical reading levels, step-by-step playback, failure-path toggles, and a full-viewport inspection mode.
- **Bring-your-own-key AI synthesis and keyless fallback:** Supports direct browser calls to Gemini, OpenAI, and Anthropic with local key storage, plus a copyable prompt pack and MCP configuration snippet for keyless workflows.
- **Interview Q&A practice mode:** Generates top interview questions with 30-second answers, deeper explanations, and local mastery tracking per repository and commit.
- **Document exports:** Copies formatted notes directly for Google Docs and generates downloadable `.docx` documents in the browser.
- **Private repository and shared-PC support:** Accepts an optional fine-grained GitHub personal access token (stored in browser `localStorage` by default, or in `sessionStorage` when "This session only (shared PC)" is enabled, with a one-click "End session / Clear all" reset) to scan private repositories or raise GitHub's rate limit from 60 to 5,000 requests/hour. Public scan results are cached in `sessionStorage` to prevent duplicate API calls, while private repository contents remain in memory only.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Framework and language | Next.js 16 (static export), React 19, TypeScript 5 |
| Styling and motion | Tailwind CSS 4, Motion, Lenis |
| Diagrams and icons | React Flow (`@xyflow/react`), React Icons |
| Document export | `docx` |
| Testing | Vitest, React Testing Library, jsdom, V8 coverage |
| Tooling and CI | ESLint 10, GitHub Actions, Gitleaks |

## Getting Started

### Prerequisites

- Node.js 24 or higher (matching `.nvmrc`)
- npm (matching `package-lock.json`)

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/its11mien/paliwanag-app.git
   cd paliwanag-app
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

   The application is available at `http://localhost:3000`.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical public site URL used for static metadata, robots, and sitemap generation. Defaults to `https://paliwanag.dev`. |

Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser. Never place secrets in them. AI provider API keys and optional GitHub tokens are entered by the user at runtime in the browser rather than configured as build-time environment variables.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the local Next.js development server. |
| `npm run build` | Builds the production static export. |
| `npm run start` | Starts the Next.js server for a standard build. |
| `npm run lint` | Runs ESLint across the repository. |
| `npm run test` | Starts Vitest in watch mode. |
| `npm run test:run` | Runs the Vitest unit and component test suite once. |
| `npm run test:coverage` | Runs the test suite with V8 coverage thresholds enforced. |

## Testing and Quality

- **Type checking:** `npx next typegen && npx tsc --noEmit`
- **Linting:** `npm run lint`
- **Tests and coverage:** `npm run test:coverage` runs Vitest with V8 coverage (enforcing 80% lines, statements, and functions, and 75% branches).
- **CI gates:** Pull requests and branch pushes run repository convention guardrails, type-checking, linting, unit and component tests with coverage, production builds, production dependency audits (`npm audit --omit=dev --audit-level=high`), and Gitleaks secret scanning via GitHub Actions.

## Deployment

Paliwanag builds as a static export and deploys automatically through GitHub Actions on pushes to `main` (or manual workflow dispatch), supporting Cloudflare Pages or Vercel based on configured repository secrets and variables.

## Contributing

1. Create a feature branch from `develop` (or `main` for hotfixes).
2. Make focused changes and add or update colocated tests for any changed behavior.
3. Confirm type-checking, linting, tests, and the production build pass locally.
4. Open a pull request with a clear description of the change.

## License

MIT licensed. See the `LICENSE` file for details.

## Author

**Lorenzo Laforteza**
lorenzolaforteza.dev@gmail.com

Designed and developed by Lorenzo Laforteza.
Copyright (c) 2026 Lorenzo Laforteza. All rights reserved.
