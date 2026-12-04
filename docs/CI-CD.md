# CI/CD

> Verified against `.github/workflows/` and the repository settings on 2026-12-04.
> This document describes what is implemented. Manual GitHub settings are called out explicitly
> and are **not** applied by the repository.

## 1. Architecture overview

```txt
pull request / push to main
        │
        ├── ci.yml
        │   ├── Backend   install → format → lint → typecheck → test → build
        │   ├── Frontend  install → format → lint → test → build
        │   ├── Workflow lint (actionlint)
        │   └── CI success   ← stable aggregate check for branch protection
        │
        └── security.yml
            ├── CodeQL             JS/TS code scanning (PR, main, weekly)
            ├── Secret scan        Gitleaks (PR, main, weekly)
            ├── Dependency review  new vulnerable dependencies (PR only)
            ├── Audit              npm audit --audit-level=high (both apps)
            └── Security success   ← stable aggregate check

Dependabot: weekly npm (/Backend, /frontend) + github-actions updates
Deployment: Vercel (frontend) and Render (backend) Git integrations
```

CI requires **no repository secrets**. Security scans use the read-only `GITHUB_TOKEN`.
Deployment is intentionally not part of GitHub Actions yet (see §8).

## 2. Workflows and triggers

| Workflow   | File                             | Triggers                                                                | Purpose                                                 |
| ---------- | -------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------- |
| CI         | `.github/workflows/ci.yml`       | `pull_request` → `main`, `push` → `main`                                | Formatting, lint, types, tests, builds, workflow syntax |
| Security   | `.github/workflows/security.yml` | `pull_request` → `main`, `push` → `main`, weekly (`17 3 * * 1`), manual | CodeQL, secrets, dependency review, audits              |
| Dependabot | `.github/dependabot.yml`         | Weekly schedule                                                         | Dependency/action update PRs                            |

Both workflows declare `permissions: contents: read` at the top, add only the scopes a job
needs, use `persist-credentials: false` on checkout, have per-job `timeout-minutes`, and cancel
outdated PR runs through `concurrency`.

### 2.1 CI jobs

| Job             | What it runs                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| `Backend`       | `npm ci --no-audit --no-fund`, `format:check`, `lint`, `typecheck`, `test`, `build`                               |
| `Frontend`      | `npm ci --no-audit --no-fund`, `format:check`, `lint`, `test`, `build`                                            |
| `Workflow lint` | actionlint 1.7.12 (pinned Docker digest) against `.github/workflows/`, plus a tracked-generated-file/`.env` guard |
| `CI success`    | Fails if any required job failed or was cancelled; use this name in branch protection                             |

### 2.2 Security jobs

| Job                                    | Trigger       | What it does                                                                          |
| -------------------------------------- | ------------- | ------------------------------------------------------------------------------------- |
| `CodeQL`                               | all triggers  | `javascript-typescript` analysis without a build step; uploads SARIF to code scanning |
| `Secret scan`                          | all triggers  | Gitleaks v3 with full history (`fetch-depth: 0`) and `.gitleaks.toml`                 |
| `Dependency review`                    | pull requests | Fails when a PR introduces a high-severity vulnerable dependency                      |
| `Audit (Backend)` / `Audit (frontend)` | all triggers  | `npm audit --package-lock-only --audit-level=high`                                    |
| `Security success`                     | all triggers  | Fails if any required security job failed or was cancelled                            |

## 3. Local quality commands

Node **22+** is required (`.nvmrc` and `engines`). Use npm with the committed lockfiles.

```bash
# Backend
cd Backend
npm ci
npm run format:check
npm run lint          # oxlint
npm run typecheck     # tsc --noEmit
npm test              # 79 unit tests
npm run build
npm audit --audit-level=high

# Frontend
cd frontend
npm ci
npm run format:check
npm run lint          # ESLint; currently 0 errors / 8 react-refresh warnings
npm test              # 21 helper tests
npm run build
npm audit --audit-level=high
```

### Formatting on Windows

Prettier is configured with `endOfLine: "lf"`. `.gitattributes` enforces LF so Windows and
Linux agree. If an older checkout still has CRLF files and `format:check` fails, re-checkout the
affected files (for example `git checkout -- .`) or re-clone; do **not** reformat unrelated files
to fix a line-ending mismatch. Verify the cause with:

```bash
npx prettier --check --end-of-line auto <file>
```

## 4. Quality gates and what they catch

| Gate             | Catches                                                                    | Blocks merge |
| ---------------- | -------------------------------------------------------------------------- | ------------ |
| Prettier         | Formatting drift                                                           | Yes          |
| oxlint           | Backend correctness issues, unused variables/imports                       | Yes          |
| ESLint           | Frontend hooks/refresh issues and unused variables                         | Yes (errors) |
| `tsc`            | Backend type errors; `noUnusedLocals` and `noUnusedParameters` are enabled | Yes          |
| Node test runner | Unit regressions (79 backend, 21 frontend)                                 | Yes          |
| Vite/tsc build   | Broken imports and non-compiling code                                      | Yes          |
| actionlint       | Workflow expressions, permissions, action inputs                           | Yes          |

Known TypeScript limitation: `noImplicitAny` remains `false` because enabling it surfaces 535
pre-existing errors. Enabling it is tracked as future debt; new code must still type its data.

Known frontend limitation: there is no frontend type checker. Component, browser, API, socket,
and WebRTC integration suites do not exist yet (roadmap P1-15). CI runs the existing suites only;
it does not pretend those gaps are covered.

## 5. Security scanning

| Tool                                     | Purpose                                        | Limitation                                                                                              |
| ---------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| CodeQL                                   | Semantic JS/TS analysis and data-flow findings | Findings appear as code-scanning alerts and do **not** fail the workflow by default; analysis errors do |
| Gitleaks                                 | Hardcoded secrets and entropy in history/PRs   | Pattern/entropy based; false positives are possible and must be allowlisted narrowly                    |
| GitHub secret scanning + push protection | Known provider tokens; blocks pushes           | Enabled at the repository level; not managed by this repo                                               |
| dependency-review-action                 | New vulnerable dependencies in a PR            | Compares only the PR changes, not the whole existing tree                                               |
| `npm audit`                              | Known advisories in the lockfile               | Depends on the advisory database; the gate is `high`                                                    |
| actionlint                               | Workflow syntax and permission mistakes        | Static only                                                                                             |

Security choices that were intentionally not made:

- **No container scanning** (Trivy or similar): the repository has no Dockerfile or image build.
- **No Semgrep**: it would duplicate CodeQL for this JavaScript/TypeScript codebase.
- **No `pull_request_target`**: PR workflows never receive write tokens or secrets.
- **No broad Gitleaks exclusions**: only committed binary media is excluded.

### 5.1 Dependency audit policy

`npm audit --audit-level=high` must pass for both apps. Current state after remediation:

- Backend: no high/critical advisories. Two **moderate, dev-only** advisories remain
  (`nodemon` → `minimatch`); they do not fail the high gate.
- Frontend: zero advisories.
- `frontend/package.json` contains a `ws` override (`^8.23.1`) because `engine.io-client@6.6.8`
  pins `ws ~8.21.0`, which is below the fixed `8.23.0`. Remove the override once
  `socket.io-client` updates its transitive range; Dependabot will surface that update.
- `nodemailer` was upgraded to `^10.6.3` in the backend to clear a high advisory. The mailer
  API usage is unchanged; run a real SMTP smoke test before the next production deploy.

## 6. Dependency updates

1. Dependabot opens weekly grouped minor/patch PRs for `/Backend`, `/frontend`, and
   `github-actions`; major updates arrive individually.
2. Review the PR like code: read the release notes, run the local checks, confirm the audit gate.
3. Action SHAs are pinned; the `github-actions` ecosystem updates both the SHA and the trailing
   version comment.
4. Never merge a Dependabot PR with failing CI. Do not force-update across a major version without
   a migration note.

Dependabot **security updates** are currently disabled in the repository settings and must be
enabled manually (§7).

## 7. Required GitHub settings (manual)

None of these are applied by code. Apply them in **Settings → Branches / Code security** or with
`gh`.

### 7.1 Branch protection for `main`

Recommended:

- Require a pull request before merging.
- Require the status checks **`CI success`** and **`Security success`**.
- Require conversations to be resolved.
- Dismiss stale approvals when new commits are pushed (if approvals are required).
- Restrict force pushes and branch deletion.
- Do not allow bypassing the above settings for administrators unless you accept that risk.
- If the repository has more than one maintainer, require at least one approval. For a solo
  project, decide explicitly whether self-merge without approval is acceptable.

The check names come from the aggregate jobs. Do not require individual matrix job names
(`Audit (Backend)` etc.); they change more often.

### 7.2 Code security

- Enable **Dependabot security updates** (currently disabled).
- Keep **Secret scanning** and **Push protection** enabled (currently enabled).
- CodeQL is configured by `security.yml`; do not also enable CodeQL default setup, or analyses
  will be duplicated.
- Optionally enable **Require actions to be pinned to a full-length commit SHA**. Every action in
  this repository is already pinned.

### 7.3 Environments

`Preview` and `Production` environments exist (created by Vercel) but have no protection rules.
If a deployment workflow is added later, require reviewers on `Production`.

### 7.4 Secrets and variables

| Name               | Type              | Required | Purpose                                                                                                  |
| ------------------ | ----------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `GITHUB_TOKEN`     | automatic         | Yes      | Read-only API access for Gitleaks and dependency review. No setup needed.                                |
| `GITLEAKS_LICENSE` | repository secret | No       | Only required if the repository belongs to an organization. This repository is under a personal account. |

CI and the security scans need **no application secrets**. Do not add MongoDB, SMTP, Cloudinary,
JWT, Vercel, or Render credentials to Actions for CI. Deployment credentials, if a workflow is added
later, belong to the `Preview`/`Production` environments (§8).

## 8. Deployment

Current deployments are handled by the hosting integrations, not this repository:

- **Frontend:** Vercel builds `frontend/` (`npm run build`, output `dist`) and applies the SPA
  rewrite in `frontend/vercel.json`.
- **Backend:** Render builds `Backend/` (`npm ci && npm run build`) and runs `npm start`.
- **Database:** MongoDB Atlas replica set.
- **Media:** Cloudinary.

CI verifies that both apps build; it does **not** deploy. A dedicated `deploy.yml` was not added
because no deployment credentials are configured and the existing integrations already deploy on
push. If a gated workflow is added later, store credentials as GitHub **environment** secrets:

| Secret                                               | Environment              | Purpose                |
| ---------------------------------------------------- | ------------------------ | ---------------------- |
| `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | `Preview` / `Production` | Vercel CLI deploy      |
| `RENDER_API_KEY`, `RENDER_SERVICE_ID`                | `Production`             | Render deploy hook/API |

Runtime backend secrets (`MONGO_URI`, `JWT_SECRET`, `SMTP_*`, Cloudinary, TURN) stay in the
hosting provider. Never add them to GitHub Actions for CI.

There is no release/versioning workflow because the project has no tags, changelog, or artifact
consumers. Add `release.yml` only when a release policy exists.

## 9. Troubleshooting

| Symptom                                    | Likely cause                                   | Fix                                                                                                                   |
| ------------------------------------------ | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `format:check` fails only on Windows       | CRLF worktree from an older checkout           | Re-checkout with `.gitattributes` (`git checkout -- .`), or verify with `--end-of-line auto`; do not mass-reformat    |
| `npm ci` fails with lockfile mismatch      | `package.json` and lockfile diverged           | Run `npm install` locally, commit both files, re-run CI                                                               |
| Audit job fails                            | New high/critical advisory or a new dependency | Inspect `npm audit`; upgrade/fix or, if genuinely unfixable, document a scoped exception (no silent ignores)          |
| Gitleaks flags a fixture                   | Test data contains an entropy-like string      | Add the narrowest possible path/rule allowlist in `.gitleaks.toml`; never allowlist real source paths                 |
| CodeQL job fails on a fork PR              | Fork tokens are read-only                      | This is a GitHub limitation; review the PR manually or run CodeQL after merge. Do not switch to `pull_request_target` |
| CodeQL has alerts but CI is green          | SARIF findings do not fail the run by default  | Review the Security → Code scanning alerts tab; use the alert as a blocking review item                               |
| Dependency review fails on an unrelated PR | The PR adds/updates a vulnerable package       | Update the package; do not disable the check                                                                          |
| Action SHA-version comment is stale        | Dependabot updated the SHA                     | Update the trailing comment in the same PR                                                                            |
| `CI success` is the only failing check     | A required job failed/was cancelled            | Open the failed job; the aggregate job intentionally hides nothing                                                    |

## 10. Adding a new check

1. Add the command as an npm script in the relevant `package.json` (so it is documented and
   runnable locally).
2. Add it to the matching job in `ci.yml` (or a new job with `timeout-minutes` and minimal
   `permissions`).
3. If it is a new job, add it to the `needs:` list of `CI success`.
4. For security tooling, add it to `security.yml` and to `Security success`.
5. Pin any new action to a full commit SHA and add a version comment.
6. Update this document and the PR template.
7. Validate with actionlint, then run the command locally.

## 11. Test coverage gaps (tracked, not hidden)

- No Mongo/HTTP/socket integration tests; `Backend/index.ts` is not an app factory and there is no
  test database harness.
- No React component tests, browser/E2E tests, or WebRTC device tests.
- No migration framework; the backfill scripts are typechecked/built but not executed in CI.
- No coverage thresholds; coverage is not currently collected.

These are tracked in `docs/TECHNICAL_DEBT.md` and roadmap P1-15. Adding them is a separate task.
