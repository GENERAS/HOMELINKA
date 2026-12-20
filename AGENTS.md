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
| 7 | Finance Officer | Manage transactions and refunds | Next |
| 8 | Operations Manager | Coordinate daily operations | Planned |
| 9 | District Administrator | Manage district operations | Planned |
| 10 | Province Administrator | Manage provincial operations | Planned |
| 11 | National Administrator | Manage national operations | Planned |

Current target is **Finance Officer**. Do not start later dashboards without a new request.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Master checklist

Daily product reference: `docs/MASTER-CHECKLIST - Product Completion.md`

