# Contributing

This is a personal project, but issues and pull requests are welcome. The repository is a
prototype; read `AGENTS.md`, `docs/FEATURES.md`, and `docs/DEVELOPMENT_GUIDELINES.md` before
changing behavior.

## 1. Setup

Prerequisites: Node.js 22+ (see `.nvmrc`), MongoDB, Cloudinary credentials for uploads, and SMTP
credentials if you need real auth emails. Full setup is in `README.md`.

```bash
cd Backend
npm ci
npm run dev

cd ../frontend
npm ci
npm run dev
```

Create `Backend/.env` from `Backend/.env.example`. Never commit `.env`, credentials, cookies, or
user media.

## 2. Before opening a pull request

Run the same checks CI runs:

```bash
cd Backend
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build

cd ../frontend
npm run format:check
npm run lint
npm test
npm run build
```

Also run `npm audit --audit-level=high` in both apps when you change dependencies. Report the
commands and results in the PR; do not claim checks you did not run.

## 3. Scope and commits

- One logical change per pull request. No drive-by refactors or formatting churn.
- Use Conventional Commit prefixes: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`,
  `security:`.
- Reference the roadmap task ID in the commit body when applicable (for example `P0-09`).
- Do not rewrite shared history or force-push a protected branch.
- Do not commit `node_modules`, `dist`, `.env`, coverage output, or uploaded media.

## 4. Pull request process

1. Open a PR against `main` using the repository template.
2. CI (`CI success`) and security checks (`Security success`) must pass.
3. Keep the PR description factual: what changed, verification commands, risks, and follow-ups.
4. Update `docs/API.md`, `docs/DATABASE.md`, `docs/FEATURES.md`, and the roadmap when behavior or
   contracts change.
5. API/schema changes require a compatibility plan; see `AGENTS.md`.

Branch protection and required checks are **manual GitHub settings**. They are recommended in
`docs/CI-CD.md`; do not assume they are enabled.

## 5. Security

- Enforce authorization and validation server-side; never rely on hidden UI.
- Treat client-supplied IDs as untrusted.
- Validate upload MIME type and size for any new upload path.
- Do not add secrets or PII to logs, tests, or documentation.
- Report suspected vulnerabilities privately rather than in a public issue.
- New dependencies are a security decision: check necessity, maintenance, and audit results.

## 6. CI/CD details

Workflow layout, local commands, security tools, dependency updates, and branch-protection
recommendations are documented in [`docs/CI-CD.md`](docs/CI-CD.md).
