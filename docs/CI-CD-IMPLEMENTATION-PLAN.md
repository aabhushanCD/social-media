# CI/CD Implementation Plan

> Status: implemented. This document records the pre-implementation assessment and the plan that
> was executed. See `docs/CI-CD.md` for the live pipeline and current commands.
> Target repository: `aabhushanCD/social-media` (public, default branch `main`).
> This file is intended to be committed as `docs/CI-CD-IMPLEMENTATION-PLAN.md`.
> No production credentials, secrets, or user media are referenced here.

---

## 1. Current project and CI/CD assessment

### 1.1 Verified stack

| Area                   | Finding                                                                                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository layout      | `Backend/` and `frontend/` are independent npm projects. No root `package.json`, workspaces, Dockerfile, or compose file.                                |
| Backend                | Node 22, Express 5, TypeScript (NodeNext, `.js` relative imports), Mongoose 8, Socket.IO 4, Cloudinary, Nodemailer, multer.                              |
| Frontend               | React 19, Vite 7, JavaScript/JSX, React Router 7, Tailwind 4, axios, socket.io-client.                                                                   |
| Package manager        | npm with committed `package-lock.json` in each app (`npm ci` works; CI is green).                                                                        |
| Backend quality tools  | Prettier 3, oxlint, `tsc --noEmit`, Node test runner via `tsx`.                                                                                          |
| Frontend quality tools | Prettier 3, ESLint 9 (`eslint-config-prettier`), Node test runner. No type checking.                                                                     |
| Existing CI            | `.github/workflows/cicd.yml` only. Backend and frontend jobs; both green on the last 8 runs.                                                             |
| Deployment             | Vercel (frontend, `frontend/vercel.json`) and Render (backend) via their Git integrations. No deployment workflow or infrastructure-as-code in the repo. |
| Database               | MongoDB Atlas; no migrations, only `backfill:*` scripts.                                                                                                 |
| Uploads                | `Backend/public/uploads/` still contains 13 tracked media files (known debt, out of scope to rewrite history).                                           |

### 1.2 Verified local baseline (before implementation)

Commands run on Windows, Node `v22.16.0`, npm `11.4.2`. The audit and formatting results below
are the pre-implementation baseline; current results are in `docs/CI-CD.md`.

| Check                                     | Backend                                                                                                                                                        | Frontend                                                               |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run format:check`                    | Fails: 19 files                                                                                                                                                | Fails: 35 files                                                        |
| Real cause of format failure              | **CRLF working tree vs `endOfLine: "lf"`**; `prettier --check --end-of-line auto` passes every file, and git stores LF (`i/lf`, `w/crlf`). CI on Linux passes. | Same as backend.                                                       |
| `npm run lint`                            | Pass (oxlint)                                                                                                                                                  | Pass: 0 errors, 8 `react-refresh` warnings                             |
| `npm run typecheck`                       | Pass                                                                                                                                                           | Script does not exist                                                  |
| `npm test`                                | Pass: **79 tests** (docs say 69, README says 43)                                                                                                               | Pass: **21 tests**                                                     |
| `npm run build`                           | Not run in Plan mode; CI currently passes it                                                                                                                   | Not run in Plan mode; CI currently passes it                           |
| `npm audit --omit=dev --audit-level=high` | Fails: 1 high (`nodemailer` 7.x; fix requires major 10.x)                                                                                                      | Fails: 16 advisories incl. 1 critical (`tar` via `@tailwindcss/oxide`) |
| `npm audit --audit-level=high`            | Fails: + dev `minimatch`/`nodemon` moderate                                                                                                                    | Fails: 22 advisories incl. 2 critical                                  |

### 1.3 Verified GitHub repository state

Queried through `gh`/REST on 2026-12-04.

| Setting                         | State                                                                     |
| ------------------------------- | ------------------------------------------------------------------------- |
| Visibility                      | Public                                                                    |
| Branch protection on `main`     | **Not protected** (404)                                                   |
| Secret scanning                 | **Enabled**                                                               |
| Secret scanning push protection | **Enabled**                                                               |
| Dependabot security updates     | **Disabled**                                                              |
| Code scanning / CodeQL          | **Not configured**                                                        |
| Actions allowed                 | All; full SHA pinning not required                                        |
| Environments                    | `Preview` and `Production` exist (created by Vercel), no protection rules |
| Workflows                       | Only `CI` (`.github/workflows/cicd.yml`)                                  |

### 1.4 Existing test coverage (honest assessment)

- Backend tests are deterministic, DB-free unit/route tests: auth email, calls (registry/service/validation), comments, highlights, messages, notifications, post policy/service/likes, profiles, settings/preferences, uploads/media.
- Frontend tests cover DOM-free helpers: call audio output, message timeline, post privacy.
- **Missing:** Mongo integration tests, HTTP API integration tests, socket integration tests, React component tests, browser/E2E/WebRTC tests.
- **Missing infrastructure:** no app factory exported from `Backend/index.ts`, no test DB harness, no migration framework. Adding these is roadmap task P1-15, not this task.

### 1.5 Documentation drift found

- `README.md` says 43 backend tests; actual is 79.
- `AGENTS.md`, `docs/DEVELOPMENT_GUIDELINES.md`, `docs/TECHNICAL_DEBT.md` say 69 backend tests.
- `docs/ARCHITECTURE.md` says CI is "currently misconfigured"; it is not.
- `README.md` and `docs/*` reference `.github/workflows/cicd.yml` and omit lint/format/test for the frontend in places.
- No `CONTRIBUTING.md` exists.
- `docs/CODEBASE_GUIDE.md` lists the old CI description.

---

## 2. Identified problems and missing configuration

| ID    | Problem                                                                                                                                                         | Impact                                                                          |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| CI-01 | No security automation: no CodeQL, no secret scan workflow, no dependency review, no audit gate.                                                                | Vulnerable dependencies and secrets can merge.                                  |
| CI-02 | Dependabot security updates disabled; no `dependabot.yml`.                                                                                                      | Known advisories are not surfaced or patched automatically.                     |
| CI-03 | Existing `npm audit` findings are unresolved (nodemailer high, frontend critical `tar`).                                                                        | Cannot honestly add a blocking audit gate yet.                                  |
| CI-04 | `main` is unprotected; no required checks, no review requirement, no force-push/deletion restriction.                                                           | CI can be bypassed; history can be rewritten accidentally.                      |
| CI-05 | Workflow hygiene gaps: floating action tags (`@v4`), no `permissions`, no `timeout-minutes`, no concurrency, backend has no npm cache, no aggregate status job. | Supply-chain risk, wasted runs, unclear required check.                         |
| CI-06 | No stable required status check name.                                                                                                                           | Branch protection cannot require "CI" reliably across job changes.              |
| CI-07 | Windows developers get false `format:check` failures due to missing `.gitattributes`.                                                                           | Confusing local failures; temptation to reformat 54 files unnecessarily.        |
| CI-08 | TypeScript `noImplicitAny: false`; `noUnusedLocals`/`noUnusedParameters` disabled.                                                                              | Weakened checking; noImplicitAny is a 535-error debt item.                      |
| CI-09 | No PR template or contributor guide for verification steps.                                                                                                     | Inconsistent PR quality.                                                        |
| CI-10 | Test coverage gaps (integration/component/E2E).                                                                                                                 | Regressions in HTTP/socket/UI remain unverified; must be documented, not faked. |
| CI-11 | No release/versioning process and no deploy workflow.                                                                                                           | Do not invent one; document requirements instead.                               |
| CI-12 | Docs drift (test counts, workflow filename, CI description).                                                                                                    | Misleads contributors and agents.                                               |

---

## 3. Recommended CI/CD architecture

```txt
Pull request / push to main
        │
        ├── ci.yml
        │   ├── backend   : install → format → lint → typecheck → test → build
        │   ├── frontend  : install → format → lint → test → build
        │   ├── workflows : actionlint (workflow YAML validation)
        │   └── ci-success: aggregate required check (always runs)
        │
        └── security.yml
            ├── codeql             : JS/TS semantic analysis (PR, main, weekly)
            ├── gitleaks           : secret scan (PR, main, weekly)
            ├── dependency-review  : new vulnerable deps only (PR)
            └── audit              : npm audit --audit-level=high (both apps)

Dependabot (weekly): npm /Backend, npm /frontend, github-actions
Deployment: Vercel + Render Git integrations (outside GitHub Actions)
```

Design principles:

- PRs and `main` pushes run CI; no redundant runs on every feature-branch push.
- One required aggregate check (`ci-success`) keeps branch protection stable.
- Security is a separate workflow so its permissions are isolated and CodeQL can run on a schedule.
- No secrets are required for CI or PR security scans.
- No deployment workflow is invented; the existing Vercel/Render integrations remain the deployment mechanism.

---

## 4. Required tools and dependencies

### 4.1 Reused (no new dependency)

| Tool                                     | Where    | Why                                                                 |
| ---------------------------------------- | -------- | ------------------------------------------------------------------- |
| Prettier 3                               | each app | Already configured; authoritative formatting.                       |
| oxlint                                   | Backend  | Already configured; fast correctness linting with `no-unused-vars`. |
| ESLint 9                                 | frontend | Already configured; React hooks + refresh rules.                    |
| `tsc`                                    | Backend  | Already installed; type checking.                                   |
| Node test runner + `tsx`                 | Backend  | Existing 79 tests.                                                  |
| Node test runner                         | frontend | Existing 21 tests.                                                  |
| npm audit                                | CI       | Built-in advisory scanner; no new dependency.                       |
| GitHub secret scanning + push protection | GitHub   | Already enabled; complements Gitleaks.                              |

### 4.2 New tooling (GitHub-native actions, pinned to full commit SHAs)

| Tool                               | Version target | Purpose / justification                                                                                                                                  |
| ---------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions/checkout`                 | v7.x           | Current Node 24-compatible checkout; `fetch-depth: 0` only for Gitleaks.                                                                                 |
| `actions/setup-node`               | v7.x           | Node 22 + built-in npm cache.                                                                                                                            |
| `github/codeql-action`             | v4.x           | Semantic SAST for JavaScript/TypeScript; free for public repos; no extra dependency.                                                                     |
| `actions/dependency-review-action` | v5.x           | Blocks PRs that introduce high-severity vulnerable dependencies; complements (does not duplicate) the full audit.                                        |
| `gitleaks/gitleaks-action`         | v3.x           | Independent secret/entropy scan of history and PR commits; no license needed for a personal public repo.                                                 |
| Dependabot                         | GitHub         | Weekly npm + Actions updates; security updates once enabled in repo settings.                                                                            |
| actionlint                         | v1.7.x         | Validates workflow syntax, expressions, permissions, and shell usage. Run via official Docker image (digest pinned) or a Go install; no repo dependency. |

### 4.3 Explicitly not added

| Tool                             | Why not                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trivy / container scanning       | No Dockerfile, image build, or container deployment. Documented as N/A.                                                                             |
| Semgrep                          | Overlaps CodeQL for this JS/TS repo; would add maintenance without unique coverage.                                                                 |
| Husky / lint-staged / commitlint | Adds local dependencies and hook bypass complexity; CI + branch protection are authoritative. Conventional Commits remain documented by convention. |
| A root npm workspace/package     | Not needed; each app is independently installable. Avoids a third lockfile and workspace behavior changes.                                          |
| Coverage thresholds              | Native coverage exists only experimentally and would create a false gate on unit-only tests. Coverage gap is documented.                            |
| `audit-ci` / `better-npm-audit`  | Native `npm audit --audit-level=high` is sufficient once findings are remediated.                                                                   |

### 4.4 Dependency remediation (approved)

- **Frontend**
  - Remove `nodemailer` from `frontend/package.json`; verified unused in `frontend/src` and `frontend/tests` (only in `package.json`/lockfile).
  - Run `npm audit fix` (non-breaking) to update within existing semver ranges: axios, vite, react-router-dom, socket.io-client chain, postcss, form-data, nanoid, etc.
  - Re-run `npm ci`, build, lint, tests.
- **Backend**
  - Upgrade `nodemailer` to `^10.6.3` (major; required to clear the high advisory). `engines` requires Node >=20, compatible.
  - Verify `src/modules/auth/auth.mailer.ts` API usage, mocked email tests, and typecheck/build.
  - Run `npm audit fix` for the dev `minimatch` advisory; if nodemon still pins `minimatch@^10`, document the remaining **moderate dev-only** advisory (the high gate ignores moderate).
- **Gate:** `npm audit --audit-level=high` must exit 0 for both apps before enabling it as a required check.

---

## 5. GitHub Actions workflow structure

### 5.1 `.github/workflows/ci.yml` (replaces `cicd.yml`)

Triggers: `pull_request` → `main`, `push` → `main`.

Workflow-level:

```yaml
name: CI
permissions:
  contents: read
concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

Jobs:

| Job          | Name          | Steps                                                                                                                                                                     | Timeout |
| ------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `backend`    | Backend       | checkout (`persist-credentials: false`) → setup-node 22 (`cache: npm`, `Backend/package-lock.json`) → `npm ci` → `format:check` → `lint` → `typecheck` → `test` → `build` | 15 min  |
| `frontend`   | Frontend      | checkout → setup-node 22 (`cache: npm`, `frontend/package-lock.json`) → `npm ci` → `format:check` → `lint` → `test` → `build`                                             | 15 min  |
| `workflows`  | Workflow lint | checkout → actionlint                                                                                                                                                     | 5 min   |
| `ci-success` | CI success    | `if: always()`, needs all three; fails if any dependency is not `success`                                                                                                 | 5 min   |

Notes:

- `npm ci` provides deterministic installs and validates lockfile/package.json consistency.
- Build runs after tests so test failures are reported first; both must pass.
- Frontend lint warnings are currently accepted (`eslint` exits 0). The 8 existing warnings are documented; no `--max-warnings=0` until they are fixed.
- The aggregate job is the single required status check for branch protection.

### 5.2 `.github/workflows/security.yml`

Triggers: `pull_request` → `main`, `push` → `main`, weekly `schedule` (e.g. `17 3 * * 1`), `workflow_dispatch`.

Workflow-level: `permissions: contents: read`; concurrency as in CI.

| Job                 | Trigger guard       | Extra permissions                                                             | Steps                                                                                                                  |
| ------------------- | ------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `codeql`            | all triggers        | `security-events: write`, `actions: read`, `packages: read`, `contents: read` | CodeQL init (`javascript-typescript`, build-mode `none`) → analyze                                                     |
| `gitleaks`          | all triggers        | `contents: read`                                                              | checkout `fetch-depth: 0` → gitleaks-action v3, `GITLEAKS_ENABLE_COMMENTS=false`, `GITLEAKS_CONFIG=.gitleaks.toml`     |
| `dependency-review` | `pull_request` only | `contents: read`, `pull-requests: read`                                       | dependency-review-action, `fail-on-severity: high`                                                                     |
| `audit`             | all triggers        | `contents: read`                                                              | matrix `Backend`/`frontend`: checkout → setup-node → `npm audit --audit-level=high` (uses lockfile; no install needed) |

CodeQL caveat documented in `docs/CI-CD.md`: CodeQL uploads SARIF and **does not fail the build on findings by default**; it fails only on analysis errors. Findings appear in the Security tab. This is the standard behavior, not a hidden bypass.

### 5.3 `.github/dependabot.yml`

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /Backend
    schedule: { interval: weekly }
    open-pull-requests-limit: 5
    groups:
      { backend-minor-patch: { patterns: ["*"], update-types: [minor, patch] } }
  - package-ecosystem: npm
    directory: /frontend
    schedule: { interval: weekly }
    open-pull-requests-limit: 5
    groups:
      {
        frontend-minor-patch: { patterns: ["*"], update-types: [minor, patch] },
      }
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: weekly }
```

Major updates arrive individually so they can be reviewed like code. Pinned action SHAs are updated by the `github-actions` ecosystem.

### 5.4 `.github/pull_request_template.md`

Short checklist: scope, commands run, tests added/updated, security/authorization, docs updated, no secrets/uploads/build output.

### 5.5 `.github/workflows/release.yml` — not created

No version tags, changelog, or artifact consumers exist. Creating a release workflow would be ceremony without a product process. Documented as a future option in `docs/CI-CD.md`.

### 5.6 `.github/workflows/deploy.yml` — not created

Vercel and Render deploy from their Git integrations. No deployment tokens/permissions are configured, and inventing a deploy pipeline would risk breaking production. `docs/CI-CD.md` documents the required secrets and the steps to add a gated deploy workflow later.

---

## 6. Security scanning strategy

| Layer                   | Tool                                     | What it catches                                             | Failure behavior                                 | Limitation                                                                 |
| ----------------------- | ---------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| Dependencies (existing) | `npm audit --audit-level=high`           | Known advisories in installed/locked packages               | Fails on high/critical for both apps             | Only advisories published to the npm/GitHub DB; moderate allowed by policy |
| Dependencies (new PRs)  | dependency-review-action                 | New vulnerable packages introduced by a PR                  | Fails at `high`                                  | Only compares the PR diff; does not audit existing tree                    |
| Updates                 | Dependabot                               | Outdated/vulnerable dependencies                            | Opens PRs                                        | Requires manual enablement of security updates; major bumps need review    |
| Code                    | CodeQL                                   | Semantic JS/TS vulnerabilities and data-flow bugs           | Analysis errors fail; findings surface as alerts | Findings do not fail by default; not a runtime test                        |
| Secrets                 | Gitleaks                                 | Hardcoded keys/tokens/entropy in history and PRs            | Fails on findings                                | False positives possible; allowlist narrowly in `.gitleaks.toml`           |
| Secrets (native)        | GitHub secret scanning + push protection | Known provider tokens; blocks pushes                        | Push blocked by GitHub                           | Already enabled; Gitleaks adds custom/entropy coverage                     |
| Workflows               | actionlint                               | Bad expressions, permissions, action inputs, shell mistakes | Fails                                            | Static only                                                                |
| Containers              | N/A                                      | No image build/deploy                                       | N/A                                              | Documented; do not add Trivy without a container pipeline                  |

Supply-chain rules enforced in all workflows:

- Every third-party action pinned to a full commit SHA with a version comment.
- `permissions` declared at workflow level; jobs add only what they need.
- `persist-credentials: false` on checkout unless a job needs push access (none do).
- No `pull_request_target`.
- No secrets printed; no untrusted PR code executed with write tokens.
- No `|| true`, `continue-on-error`, or ignored exit codes added to hide failures.
- Docker image for actionlint pinned by digest if the Docker route is used.

---

## 7. Testing and quality gates

| Gate                      | Command                               | Where         | Blocks merge           |
| ------------------------- | ------------------------------------- | ------------- | ---------------------- |
| Backend formatting        | `cd Backend && npm run format:check`  | CI backend    | Yes                    |
| Backend lint              | `cd Backend && npm run lint`          | CI backend    | Yes                    |
| Backend types             | `cd Backend && npm run typecheck`     | CI backend    | Yes                    |
| Backend unit tests        | `cd Backend && npm test` (79)         | CI backend    | Yes                    |
| Backend build             | `cd Backend && npm run build`         | CI backend    | Yes                    |
| Frontend formatting       | `cd frontend && npm run format:check` | CI frontend   | Yes                    |
| Frontend lint             | `cd frontend && npm run lint`         | CI frontend   | Yes (warnings allowed) |
| Frontend tests            | `cd frontend && npm test` (21)        | CI frontend   | Yes                    |
| Frontend build            | `cd frontend && npm run build`        | CI frontend   | Yes                    |
| Workflow syntax           | actionlint                            | CI workflows  | Yes                    |
| New dep vulnerabilities   | dependency-review                     | Security (PR) | Yes (high)             |
| Known dep vulnerabilities | `npm audit --audit-level=high`        | Security      | Yes                    |
| Secrets                   | Gitleaks                              | Security      | Yes                    |
| CodeQL                    | SARIF upload                          | Security      | No (alerts)            |

Explicit gaps to document, not fake:

1. No Mongo/HTTP/socket integration tests. Requires an app factory + test DB harness (P1-15).
2. No component/browser/E2E tests.
3. No migration validation; backfill scripts are typechecked/built but never run against a database in CI.
4. No frontend type checking (JavaScript project; adding `tsc --checkJs` needs a separate task and dependency).
5. Coverage is not measured or thresholded.

No test DB service, Redis, or PostgreSQL is added: the current suite needs none, and unrelated services would slow CI without covering anything.

---

## 8. Build and deployment strategy

- CI builds both apps to prove they compile; artifacts are **not** published or deployed.
- Frontend deploy: Vercel Git integration (build command `npm run build`, output `dist`, SPA rewrite from `frontend/vercel.json`).
- Backend deploy: Render Git integration (root `Backend/`, build `npm ci && npm run build`, start `npm start`).
- Database: MongoDB Atlas replica set; no migrations.
- No environment secrets are used by CI; PRs (including forks) are safe.
- A future `deploy.yml` should use GitHub Environments `Preview`/`Production`, required reviewers on `Production`, and `VERCEL_TOKEN`/`RENDER_API_KEY` scoped to the environment. It is not implemented until those credentials and a release policy exist.

---

## 9. Required GitHub repository secrets and variables

### Current (after this change)

| Name               | Type      | Required | Purpose                                                     |
| ------------------ | --------- | -------- | ----------------------------------------------------------- |
| `GITHUB_TOKEN`     | automatic | Yes      | Used by Gitleaks for read-only API access. No manual setup. |
| `GITLEAKS_LICENSE` | secret    | No       | Only for organization-owned repos; this repo is personal.   |

No `NPM_TOKEN`, Cloudinary, SMTP, MongoDB, Vercel, or Render secrets are needed in Actions for CI.

### Documented for a future deploy workflow (not configured)

| Name                                                                                                            | Type            | Where                                |
| --------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------ |
| `VERCEL_TOKEN`                                                                                                  | secret          | `Production` / `Preview` environment |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`                                                                            | secret/variable | environment                          |
| `RENDER_API_KEY`, `RENDER_SERVICE_ID`                                                                           | secret          | `Production` environment             |
| Backend runtime env (`MONGO_URI`, `JWT_SECRET`, `SMTP_*`, `API_KEY`, `API_SECRET_KEY`, `CLOUD_NAME`, TURN vars) | host secrets    | Render/Vercel, never GitHub Actions  |

---

## 10. Documentation changes

| File                                | Change                                                                                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/CI-CD-IMPLEMENTATION-PLAN.md` | This plan, committed.                                                                                                                                                                                    |
| `docs/CI-CD.md`                     | New: architecture, workflows/triggers, local commands, quality gates, security tools and limitations, dependency updates, secrets, branch protection, troubleshooting, adding checks, deployment status. |
| `README.md`                         | CI/CD section with status badges, corrected test counts (79/21), commands, link to `docs/CI-CD.md`.                                                                                                      |
| `CONTRIBUTING.md`                   | New: setup, verification commands, PR process, conventional commits, security rules.                                                                                                                     |
| `AGENTS.md`                         | Workflow filenames, commands, test counts, verification checklist, security notes.                                                                                                                       |
| `docs/DEVELOPMENT_GUIDELINES.md`    | Add missing scripts (frontend test/format), test counts, CI + security commands.                                                                                                                         |
| `docs/ARCHITECTURE.md`              | Replace "CI currently misconfigured" with the actual pipeline; note deployment remains external.                                                                                                         |
| `docs/CODEBASE_GUIDE.md`            | Update file map for workflows and CI docs.                                                                                                                                                               |
| `docs/ROADMAP.md`                   | P0-01 status/notes; P1-15 test counts; add CI/security follow-ups.                                                                                                                                       |
| `docs/TECHNICAL_DEBT.md`            | TD-OPS-02 resolution detail; note remaining test/type-safety debt and dev-only audit advisory.                                                                                                           |
| `.gitattributes`                    | `* text=auto eol=lf` plus binary rules; fixes false Prettier failures on Windows.                                                                                                                        |
| `.nvmrc`                            | `22` (matches CI and `engines`).                                                                                                                                                                         |
| `.gitleaks.toml`                    | Extend default rules; allowlist test fixtures and committed media if needed.                                                                                                                             |

Correctness rules: every documented command must exist in a `package.json`; badge URLs must match workflow names/paths; no claim that branch protection or Dependabot security updates are enabled (they require manual settings).

---

## 11. Implementation order

1. **Record baseline** (already done) and commit this plan.
2. **Cross-platform hygiene:** add `.gitattributes`, `.nvmrc`, `engines`; confirm `format:check` on an LF checkout. Do not mass-reformat files.
3. **Dependency remediation:** frontend remove unused `nodemailer`, `npm audit fix`; backend `nodemailer@^10.6.3`, `npm audit fix`; verify `npm ci`, lint, tests, build, and audit for both.
4. **TypeScript tightening:** enable `noUnusedLocals` and `noUnusedParameters`; fix the two unused parameters (`call.controller.ts`, `error-handler.ts`); run typecheck/build/tests. `noImplicitAny` remains `false` and is documented.
5. **CI:** add `ci.yml`; delete `cicd.yml`; locally validate with actionlint (or Docker equivalent) and Prettier.
6. **Security:** add `security.yml`, `.gitleaks.toml`, `dependabot.yml`, PR template; validate YAML; run Gitleaks/audit locally where possible.
7. **Docs:** `docs/CI-CD.md`, README, CONTRIBUTING, AGENTS, guidelines/architecture/codebase/roadmap/debt.
8. **Verification:** full command matrix, workflow trigger/permission review, docs-vs-scripts check.
9. **Final report:** per `AGENTS.md` format, including manual GitHub settings and unresolved risks.

Each step is independently reviewable; dependency remediation and workflow changes should be separate commits.

---

## 12. Verification and acceptance criteria

### 12.1 Commands (must run and pass)

```bash
# Backend
cd Backend
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test          # 79 tests
npm run build
npm audit --audit-level=high

# Frontend
cd frontend
npm ci
npm run format:check
npm run lint      # 0 errors; 8 known warnings
npm test          # 21 tests
npm run build
npm audit --audit-level=high
```

- Windows: `format:check` must pass without reformatting, proving `.gitattributes` fixed the CRLF issue.
- Workflows: actionlint exits 0.
- `npm audit --audit-level=high` exits 0 for both apps (moderate dev-only advisories may remain and are documented).
- No secrets, uploads, `dist`, or `node_modules` staged.

### 12.2 Acceptance criteria

1. CI runs on PRs and `main` pushes, with backend and frontend checks in separate jobs and a stable `ci-success` aggregate check.
2. Security workflow runs CodeQL, Gitleaks, dependency review on PRs, and `npm audit --audit-level=high` for both apps.
3. All actions are pinned to full commit SHAs; workflow permissions are least-privilege; no `pull_request_target`; no secrets exposed to untrusted PRs.
4. Every job has a timeout; concurrency cancels outdated PR runs; npm caching is enabled for both apps.
5. Dependency remediation leaves no high/critical advisories in either app's audit gate.
6. `noUnusedLocals`/`noUnusedParameters` enabled and passing; no existing compiler option weakened.
7. Docs commands match `package.json`; test counts are accurate; no claim that manual GitHub settings are enabled.
8. `docs/CI-CD.md` explains tools, limitations, triggers, local commands, troubleshooting, and how to add checks.
9. No deployment pipeline is fabricated; Vercel/Render status and future secrets are documented.
10. Existing functionality is untouched; only lint/type-quality and dependency updates are made outside `.github/` and docs.

### 12.3 Manual GitHub settings required (not automatically applied)

1. Protect `main`: require PR, require `ci-success` (and security checks), require conversation resolution, disallow force pushes and deletion, optionally require 1 approval for non-solo work.
2. Enable Dependabot security updates (currently disabled).
3. Secret scanning + push protection are already enabled; verify they remain on.
4. Optionally require full SHA pinning for Actions.
5. Enable CodeQL alerts/notifications; no default setup needed because the workflow configures it.
6. Confirm `Production` environment protection (required reviewers) if a deploy workflow is added later.

Provide exact `gh api`/UI steps in `docs/CI-CD.md`, marked as manual.

---

## 13. Risks and rollback

| Risk                                             | Mitigation / rollback                                                                                                                                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm audit fix` changes many transitive packages | Isolated commit; revert the lockfile commit if build/tests fail; verify build + tests before merging. No runtime code changes.                                                           |
| `nodemailer` 10 major breaks the mailer          | Mocked tests + typecheck/build; inspect `auth.mailer.ts`; manual SMTP smoke test recommended before deploying. Revert to 7.x and temporarily document the high advisory if incompatible. |
| Removing frontend `nodemailer`                   | Verified unused in `src`/`tests`; build confirms. Revert if any hidden import appears.                                                                                                   |
| Gitleaks false positives                         | Narrow `.gitleaks.toml` allowlist; never add a broad path/rule exclusion.                                                                                                                |
| CodeQL findings do not block merges              | Documented; use Code Scanning alerts and periodic review. Do not pretend it is a hard gate.                                                                                              |
| SHA-pinned actions become stale                  | Dependabot `github-actions` updates them; review each PR.                                                                                                                                |
| Protected branch blocks solo merges              | Configure required checks without a mandatory second reviewer, or allow admin bypass explicitly; document the choice.                                                                    |
| Security workflow fails for fork PRs             | Jobs use read-only tokens and no secrets; Gitleaks comments disabled.                                                                                                                    |
| Docs drift returns                               | `docs/CI-CD.md` is the single source; PR template asks for verification commands; update counts when tests change.                                                                       |

---

## 14. Out of scope

- Rewriting git history to remove committed media (requires explicit approval, P0-07).
- Building Mongo/HTTP/socket integration tests or an app factory (P1-15).
- Component/E2E/WebRTC tests.
- Frontend TypeScript/`checkJs` migration.
- Enabling `noImplicitAny` (535 pre-existing errors).
- Adding rate limiting, helmet, CSRF, or other application security features (P0-09).
- Creating deployment infrastructure, release versioning, or a fake deploy/release workflow.
- Container scanning (no containers).
