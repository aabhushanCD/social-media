# AI-Assisted Development Workflow

> This document defines how AI agents should execute work in this repository.
> It complements `AGENTS.md` (short contract) and `docs/DEVELOPMENT_GUIDELINES.md` (standards).
> The goal is small, verified, reversible changes that preserve the existing architecture.

## 0. Non-Negotiable Rules

1. **Read before writing.** Never propose or implement a change without inspecting the relevant source files.
2. **Do not trust the README or issue text as a feature spec.** Verify in code and `docs/FEATURES.md`.
3. **One task, one scope.** Do not refactor unrelated code or “fix while here.”
4. **Preserve the architecture.** Keep module factories, repository/service/controller layering, and feature folders.
5. **Never claim verification you did not perform.** State exactly which commands ran and their results.
6. **Do not add dependencies, schema fields, endpoints, or breaking API changes without explicit approval.**
7. **Never expose secrets, tokens, cookies, `.env` values, or user data.**
8. **Do not touch the uncommitted TypeScript migration or committed uploads unless the task explicitly says so.**
9. **If information is missing or ambiguous, stop and ask.** Do not invent requirements.
10. **Update documentation** (`docs/API.md`, `docs/DATABASE.md`, `docs/FEATURES.md`, roadmap status) when behavior changes.

---

## 1. Understand the Task

Before touching code:

- Restate the task in one or two sentences.
- Identify the user-visible outcome.
- Identify explicit non-goals.
- Identify whether this is a feature, bug fix, refactor, review, or investigation.
- Check `docs/ROADMAP.md` for a matching task ID. If none exists, ask whether to add one.
- Confirm the task is small enough to complete and verify in one pass. If not, propose a split.

**Output of this step:** a short problem statement + scope + non-goals.

## 2. Read Relevant Documentation

Mandatory reading order:

1. `AGENTS.md`
2. `docs/PROJECT_OVERVIEW.md`
3. `docs/FEATURES.md` (the relevant feature section)
4. `docs/ARCHITECTURE.md` (relevant flow)
5. `docs/CODEBASE_GUIDE.md` (where files live)
6. `docs/API.md` / `docs/DATABASE.md` if the change touches contracts or data
7. `docs/DEVELOPMENT_GUIDELINES.md` and the specific roadmap task

Do not proceed until you can explain how the relevant feature currently works.

## 3. Inspect the Existing Implementation

- Locate every frontend and backend file involved.
- Trace the full path: UI → service → route → controller → service → repository → model.
- Identify existing validation, authorization, error handling, and response shape.
- Check for duplicate/dead implementations (see `docs/CODEBASE_GUIDE.md` §7).
- Check tests (currently none) and verification commands.
- Search for all consumers of anything you plan to change.

**Evidence standard:** cite file paths and line-level behavior in your plan. Do not say “the app probably…” when you can read it.

## 4. Identify Dependencies and Affected Modules

List:

- Backend modules/services/repositories/models touched.
- Frontend features/components/services touched.
- API endpoints and socket events added/changed/removed.
- Database fields/indexes/migrations.
- Shared utilities and third-party integrations (Cloudinary, Socket.IO).
- Other features that consume the changed behavior (feed, notifications, profile, search).
- Documentation that must be updated.

If the change crosses more than ~3 modules or changes a core contract, propose a phased plan.

## 5. Prepare an Implementation Plan

The plan must include:

- Ordered steps with file paths.
- Data/contract changes (if any).
- Authorization and validation rules.
- Error/edge-case behavior.
- Test plan.
- Rollback/risk notes.
- Explicit out-of-scope items.

Template:

```md
## Plan: <task>
### Goal
### Current behavior (evidence)
### Proposed changes (ordered)
1. file — change
2. ...
### API/data changes
### Authorization/validation
### Tests
### Risks / rollback
### Out of scope
```

Get approval if the task is ambiguous, requires new dependencies, changes a public contract, or touches security-critical code.

## 6. Identify Risks and Edge Cases

Always consider:

- **Authorization:** can another user perform this action?
- **Validation:** missing, malformed, oversized, Unicode, duplicate, empty.
- **Concurrency:** double submit, toggles, race conditions, stale UI.
- **Data integrity:** partial failures, orphaned refs/assets, transactions/replica set.
- **Realtime:** disconnected socket, duplicate events, ordering, multi-tab.
- **Privacy:** PII in responses/logs, visibility rules.
- **Performance:** N+1, unbounded lists, missing indexes, large media.
- **Compatibility:** existing frontend callers, persisted data, API paths.
- **Accessibility:** keyboard, screen reader, focus.
- **Failure modes:** Cloudinary/SMTP/Mongo unavailable.
- **Security:** injection, XSS, CSRF, upload abuse, secret leakage.

For each material risk, state the mitigation or why it is acceptable.

## 7. Implement Only the Approved Scope

- Follow the layering and naming in `docs/DEVELOPMENT_GUIDELINES.md`.
- Make the smallest coherent change.
- Keep commits/patches reviewable.
- Do not reformat unrelated files.
- Do not rename public paths/fields without a compatibility plan.
- Add tests alongside the change when feasible.
- Update docs in the same change.
- If you discover a blocking issue outside scope, report it; do not silently expand.

## 8. Run Relevant Tests and Checks

Minimum verification for this repository today:

```bash
cd Backend && npm run typecheck && npm run build
cd frontend && npm run lint && npm run build
```

Additionally:

- Run any tests you added (no suite exists yet; add scripts when introducing one).
- Exercise the changed flow manually if it is UI/realtime/database-dependent.
- Verify authorization with a second user for access-controlled changes.
- Verify error paths, not just the happy path.
- Check that no secrets/uploads/build output were added (`git status`).

If a command fails for a pre-existing reason, document it and show that your change did not worsen it.

## 9. Review the Final Changes

Self-review checklist:

- [ ] Diff contains only intended files.
- [ ] No debug logs, commented-out code, TODOs without a task ID, or dead code.
- [ ] No unrelated formatting churn.
- [ ] Authorization enforced server-side.
- [ ] Validation covers edge cases.
- [ ] Error messages are safe and useful.
- [ ] Loading/empty/error states handled.
- [ ] Existing consumers updated.
- [ ] Docs updated.
- [ ] Tests pass (or documented exception).
- [ ] No secrets/PII/uploads.
- [ ] Rollback is possible.

If possible, review the diff as if you were a different engineer: what would break? What is untested?

## 10. Report Completed Work and Remaining Issues

Use the report template below. Be factual and concise.

```md
## Summary
<what changed and why>

## Files changed
- path — purpose

## Verification
- `command` — result
- Manual: <what was tested, with which roles/data>

## API/data changes
- endpoints/schemas/events

## Risks / limitations
- ...

## Follow-ups
- task IDs or issues

## Not done
- explicit out-of-scope items
```

Do not say “fully tested” unless the relevant paths were exercised. Do not hide failing checks.

---

# Reusable Prompts

Copy these into a new agent session. Replace `<...>` placeholders. Keep the repository rules intact.

## 1. Feature Implementation

```text
You are implementing a feature in the social-media repository.

Task: <feature + roadmap ID if any>
Goal: <user-visible outcome>
Non-goals: <what must not change>

Before coding:
1. Read AGENTS.md, docs/PROJECT_OVERVIEW.md, docs/FEATURES.md, docs/ARCHITECTURE.md, docs/CODEBASE_GUIDE.md, and the relevant API/DB docs.
2. Inspect every existing frontend/backend file involved and trace the request path.
3. Identify authorization, validation, data, realtime, and performance implications.
4. Produce a plan with ordered file changes, API/DB changes, edge cases, tests, and out-of-scope items.

Rules:
- Preserve the module factory + repository/service/controller architecture.
- Do not add dependencies without approval.
- Enforce authorization server-side.
- Do not break existing API paths or response consumers.
- Add/update tests and documentation.

Then implement only the approved plan. Verify with backend typecheck/build, frontend lint/build, and any relevant tests/manual checks. Report what changed, how it was verified, and what remains.
```

## 2. Bug Fixing

```text
You are fixing a bug in the social-media repository.

Bug: <observable behavior>
Expected: <correct behavior>
Reproduction: <steps / user roles / data>

Process:
1. Read AGENTS.md and the relevant sections of docs/FEATURES.md, docs/ARCHITECTURE.md, and docs/CODEBASE_GUIDE.md.
2. Reproduce the bug by tracing the code path. Identify the root cause, not just the symptom.
3. Check whether the same bug exists in similar flows (e.g., another list/notification path).
4. Propose the smallest fix, including a regression test.
5. State any related issues you will NOT fix (out of scope).

Rules:
- Do not refactor unrelated code.
- Preserve existing API shapes unless the bug is caused by the contract itself.
- Verify the fix and the original failing path. Report exact commands/results.
```

## 3. Code Refactoring

```text
You are refactoring part of the social-media repository without changing behavior.

Target: <module/file/pattern>
Motivation: <duplication/coupling/readability>
Constraints: <public APIs, data shapes, behavior that must not change>

Process:
1. Read AGENTS.md, docs/ARCHITECTURE.md, docs/CODEBASE_GUIDE.md, and docs/DEVELOPMENT_GUIDELINES.md.
2. Map all consumers and contracts.
3. Define the target structure and a step-by-step migration.
4. Identify behavior-preserving tests (add them first if none exist).
5. Refactor in small steps; run typecheck/lint/build after each.

Rules:
- No behavior changes, no new dependencies, no schema changes.
- Keep public endpoints/fields stable.
- Stop and report if the refactor requires a contract change.
Report the before/after structure and verification evidence.
```

## 4. Architecture Review

```text
You are reviewing the architecture of the social-media repository.

Scope: <whole system / module / proposed change>
Questions: <scalability, coupling, security, data model, etc.>

Process:
1. Read docs/ARCHITECTURE.md, docs/DATABASE.md, docs/API.md, and the relevant source.
2. Verify claims against code; distinguish confirmed facts from hypotheses.
3. Identify strengths to preserve, risks, and concrete improvement options.
4. For each recommendation: impact, effort, dependencies, and whether it requires a rewrite.
5. Prefer incremental improvements over redesign.

Output:
- Current-state diagram/description
- Strengths
- Risks (severity + evidence)
- Options with trade-offs
- Recommended next 3 actions
Do not modify code.
```

## 5. Security Review

```text
You are performing a security review of the social-media repository.

Scope: <feature/module/whole app>

Check at minimum:
- Authentication and session handling (cookies, JWT, revocation)
- Authorization on every read/write, including sockets
- Input validation, injection (Mongo/regex), XSS
- Upload handling (type/size/storage/cleanup)
- Rate limiting, CSRF, CORS, security headers
- PII exposure in APIs/logs
- Secret handling and repository hygiene
- Realtime event spoofing
- Dependency risks

Process:
1. Read AGENTS.md and the security-relevant source.
2. For each finding: severity, evidence (file/behavior), exploit scenario, fix, effort.
3. Separate confirmed issues from potential/environment-dependent ones.
4. Do not modify code unless explicitly asked; propose patches separately.

Output a prioritized findings table and a short remediation plan.
```

## 6. Code Review

```text
You are reviewing a pull request in the social-media repository.

Diff/PR: <reference or paste>

Process:
1. Read the task/roadmap item and the relevant docs.
2. Verify the diff matches the stated scope.
3. Check layering, naming, error handling, validation, and authorization.
4. Check edge cases, concurrency, realtime behavior, and data integrity.
5. Check tests and whether they actually cover the change.
6. Check docs/API/DB updates and secret/PII hygiene.
7. Run or inspect verification commands if possible.

Output:
- Blocking issues (must fix)
- Non-blocking suggestions
- Questions/assumptions
- Verification performed
- Verdict: approve / request changes
Do not rewrite the code unless asked.
```

## 7. Testing and Verification

```text
You are adding or running verification for the social-media repository.

Target: <feature/bug/PR>
Risk areas: <auth, data, realtime, UI...>

Process:
1. Read the implementation and docs/DEVELOPMENT_GUIDELINES.md §5.
2. List the behaviors that need coverage: happy path, validation, authorization, failure, concurrency.
3. Choose the smallest useful test layer (unit/integration/component/e2e).
4. Add deterministic tests with fakes for Cloudinary/SMTP/sockets where needed.
5. Run the suite and report exact commands/results.
6. Identify gaps you could not cover and why.

Rules:
- No production services or credentials in tests.
- No flaky time/network-dependent assertions.
- A bug fix should include a regression test.
```

---

# Task Sizing Guidance

| Size | Typical scope | Examples |
|---|---|---|
| S | One file/one flow, no contract change | Fix notification state; pass a missing prop; add an index |
| M | 2–5 files, one module, maybe a small contract addition | Upload validation; friend decline; notification actions |
| L | Cross-module or schema/contract change | Post privacy; pagination; socket auth + client changes |
| XL | New subsystem | Stories, groups, E2EE |

If a task grows beyond its estimate, stop and split it. Do not “push through” a large unreviewable change.

# Handling Missing Information

Stop and ask when:

- A product policy is undefined (messaging restrictions, privacy defaults, call scope).
- A deployment/environment fact is required (replica set, SMTP, domains).
- A change would break existing data or API consumers.
- A security fix requires choosing between incompatible approaches.
- The task conflicts with the current architecture.

When asking, state what you verified, what is unknown, and the options with trade-offs.

# Definition of a Good AI Handoff

A future agent should be able to continue from your work using only:

1. The task ID and status.
2. The files changed.
3. The decisions made and why.
4. Verification commands/results.
5. Known limitations and next steps.

If that is not true, improve the handoff before finishing.
