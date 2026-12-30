<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Platform dashboard roadmap

Build dashboards in this order (see `docs/ROADMAP - Dashboards.md`):

| Order | Dashboard | Main purpose | Status |
| --- | --- | --- | --- |
| 1 | SuperAdmin | Control the entire platform | Covered |
| 2 | Landlord | Manage properties and teams | Covered |
| 3 | Renter | Discover and manage rental searches | Covered |
| 4 | Moderator | Review property listings | Covered |
| 5 | Verification Officer | Verify landlords and properties | Covered |
| 6 | Support Agent | Handle customer issues | Covered |
| 7 | Finance Officer | Manage transactions and refunds | Covered |
| 8 | Operations Manager | Coordinate daily operations | Covered |
| 9 | District Administrator | Manage district operations | Covered |
| 10 | Province Administrator | Manage provincial operations | Next |
| 11 | National Administrator | Manage national operations | Planned |

Current target is **Province Administrator**. Do not start later dashboards without a new request.

## System health reporting rule

- For new server/API failures, use `reportSystemIssue` / `reportSystemIssueAsync` from `src/lib/system-health-server.ts` (never block the user response on reporting).
- For new client boundaries, use `reportClientIssue` from `src/lib/system-health-client.ts` or the existing `SystemHealthMonitor`/error boundaries.
- Never log secrets, OTPs, tokens, passwords, raw cookies, or full sensitive payloads; use `sanitizeSystemHealthContext`.
- When fixing an issue, include root cause, fix, and a regression check in the PR/commit notes.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Master checklist

Daily product reference: `docs/MASTER-CHECKLIST - Product Completion.md`

