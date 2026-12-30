# HomeLinka Dashboard Roadmap

Authoritative build order for the platform's role-based dashboards.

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
| 10 | Province Administrator | Manage provincial operations | Covered |
| 11 | National Administrator | Manage national operations | Covered |

## Build notes

- **SuperAdmin** (`/admin`) and **Landlord** (`/landlord`) are complete; do not reopen them without a new request.
- **Renter** (`/renter`) is complete; do not reopen it without a new request. It organizes the public seeker surfaces (search, listing detail, unlocks, restore, saved) into a role-aware workspace.
- **Moderator** (`/moderator`) is complete; do not reopen it without a new request. It covers queue review, claim/release, listing decisions, reported listings, assignments, decision history, guidelines and staff profile/access. It also includes the 18-item approval checklist, server-side approval readiness and self-approval block, approved/correction/rejected listing views, heuristic duplicate detection, suspicious-listing review, escalation, internal notes, reopen review, work alerts and account preferences. Duplicate detection uses existing listing metadata (landlord phone, location, title and rent) rather than image fingerprints.
- **Verification Officer** (`/verification`) is complete; do not reopen it without a new request. It covers identity, landlord, organization, property and authorization cases, queue claim/release, approve/request-info/reject decisions, verification stamps, assignments, decision history, guidelines and staff profile/access.
- **Support Agent** (`/support`) is complete; do not reopen it without a new request. It covers ticket queues, claim/release, assignment, requester replies, internal notes, status/priority changes, SLA tracking, decision history, guidelines and staff profile/access.
- **Finance Officer** (`/finance`) is complete; do not reopen it without a new request. It covers transaction overview, reconciliation, refunds, finance audit history, playbook and staff profile/access.
- **Operations Manager** (`/operations`) is complete; do not reopen it without a new request. It covers operations overview, attention required, staff workload, queue monitoring, escalations, department performance, marketplace health, service-level monitoring, regional performance, operational reports, staff coordination, incident management, audit history, playbook and staff profile/access.
- **District Administrator** (`/district`) is complete; do not reopen it without a new request. It covers district overview, assigned properties, landlord activity, local complaints, verification status, authorized staff activity, district reports, geographic content issues, escalations, notifications, playbook and staff profile/access.
- **Province Administrator** (`/province`) is complete; do not reopen it without a new request. It covers province overview, district comparisons, regional property and landlord activity, regional complaints, verification status, district administrator oversight, provincial reports, location issues, escalations, notifications, playbook and staff profile/access.
- **National Administrator** (`/national`) is complete; do not reopen it without a new request. It covers nationwide overview, province and district performance, marketplace activity, operational reports, escalations, staff and regional oversight, policy implementation monitoring, location issues, notifications, playbook and staff profile/access.
- Build one dashboard at a time in this order. Backend permissions must be enforced server-side regardless of nav visibility.
- Staff roles (Moderator, Verification Officer, Support Agent, Finance Officer, Operations Manager, District/Province/National Administrator) are planned under the staff/admin auth system.
