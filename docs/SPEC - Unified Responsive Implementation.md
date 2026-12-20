# HomeLinka - Unified Responsive Implementation Specification

Version: 1.0  
Date: 2026-12-08  
Status: implementation contract  
Applies to: the existing project in `C:\Users\PC\inzu-direct`

## 1. Purpose

Implement one consistent responsive HomeLinka experience across mobile, tablet, laptop and desktop without rebuilding working functionality.

This specification supersedes conflicting visual and commercial decisions in older project notes. In particular:

- Contact unlock remains 500 RWF.
- There is no paid "featured" ranking in public discovery.
- Public discovery shows available listings only.
- Landlord phone numbers and hidden directions remain private until a completed unlock.
- Existing working routes, payment logic, privacy rules and role permissions must be preserved unless this specification explicitly changes them.

The deliverable is not a collection of page-by-page mockups. Build one design system, then apply it to every surface.

## 2. Non-Negotiable Rules

1. One responsive application, not separate mobile and desktop applications.
2. All public and workspace surfaces use the approved light identity.
3. No black dashboard backgrounds and no leftover dark-theme sections unless a future dark mode is explicitly approved.
4. Property photography dominates property cards.
5. All approved photos and useful property facts remain free.
6. Only private landlord contact details require the 500 RWF unlock.
7. No public API or HTML response may include `landlordPhone` or `hiddenDirections` before entitlement.
8. No fake properties, ratings, reviews, counts, prices, verification claims or availability.
9. Search state must survive refresh and be shareable through the URL.
10. Filters must change server-side results, not just the visible card list.
11. Active filters must be visible and individually removable.
12. Touch targets must be at least 44 x 44 CSS pixels.
13. Status must not be communicated by color alone.
14. All drawers and dialogs must be keyboard accessible and manage focus correctly.
15. Backend authorization is identical on every device.
16. Public discovery excludes `pending`, `under_review`, `rented` and `expired` listings.
17. Paid `isFeatured` state must not affect ranking or recommendations.
18. No working existing feature may be removed merely to match a visual reference.
19. Do not add data-dependent UI before its migration and API exist. Show honest loading, empty and unavailable states instead.
20. No emojis in UI or generated implementation copy.

## 3. Current Baseline

The following capabilities already exist and must be extended, not recreated.

### 3.1 Public marketplace

- `/` renders the homepage with no filters and search results when filters are present.
- Search supports administrative location, property type, rent band, minimum/maximum rent, amenities, query text, nearby coordinates and sorting.
- `/areas`, `/[province]`, `/[province]/[district]` and `/[province]/[district]/[sector]` provide location discovery.
- `/listings/[id]` provides details, gallery, map, save, share, report and contact unlock.
- `/map` provides map discovery.
- `/saved` stores saved and recently viewed listings locally.
- `/restore`, `/unlocks` and `/account` provide seeker access, paid contacts and account information.
- `/list-property` and `/manage/[token]` provide landlord submission and tokenized management.
- `/help`, `/terms`, `/privacy` and `/offline` provide support and policy pages.

### 3.2 Existing data and security

- Listings, media, seekers, unlocks, reports, blocked phones, area alerts, search events, staff, OTPs and audit logs exist.
- Listing verification has separate timestamps for landlord phone, identity and property.
- Payment initiation and completion are idempotent; pending payment is not success.
- Staff roles are `moderator`, `support`, `finance`, `admin` and `superadmin`.
- Admin permissions are enforced server-side through `src/lib/staff-auth.ts`.

### 3.3 Known gaps

- Search results use a persistent sidebar rather than quick filters plus an advanced drawer.
- No active filter chip row, filter count, page-size or pagination contract.
- No bedrooms, bathrooms, property condition, ownership verification or additional-feature filters.
- Saved listings are local-only and cannot receive server-side availability updates.
- No notification centre or durable saved-listing records.
- No authenticated landlord workspace, representatives or landlord performance dashboard.
- Admin has moderation and finance foundations but not the full operational modules described in phase 5.
- No superadmin settings/configuration surface.
- No language selector or translation framework.
- Property cards are functional but do not yet match the final photography-led visual standard.
- Some legacy `dark:` styling remains and conflicts with the light-only direction.

## 4. Decisions and Compatibility

### 4.1 Route compatibility

Keep existing public URLs. Do not create a parallel `/properties` site.

- `/` with no search parameters remains the homepage.
- `/` with any recognized search parameter remains the canonical shareable result URL.
- Existing query parameters remain valid.
- New filter parameters may be added; old links must never break.
- `/saved`, `/unlocks`, `/account`, `/restore`, `/list-property`, `/manage/[token]`, `/areas` and `/map` keep their current paths.
- Admin and superadmin remain under `/admin`; use permission-gated tabs instead of duplicating product shells.

A future `/search` alias may redirect to `/` with the same query string, but it is not required in this implementation.

### 4.2 Landlord access

The existing tokenized `/manage/[token]` remains valid and becomes the landlord dashboard entry point. Token links are capabilities and must continue to work.

Authenticated landlord accounts, representatives and landlord settings are a new capability. They must be added only after the phase 4 schema and authorization contract are implemented. Never simulate them with client-side-only controls.

### 4.3 Verification language

Keep these states distinct:

- Phone verified: possession of the landlord phone was verified.
- Identity verified: the person's identity was checked.
- Ownership verified: ownership or authority to rent the property was checked.
- Property confirmed: availability/photos/details were recently checked.

Never collapse them into a single "verified" badge unless every required check is genuinely complete. Each badge must name the check it represents.

### 4.4 Deprecated behavior

- Remove paid featured placement from public ranking, recommendations and listing forms.
- Keep the `isFeatured` database column temporarily for migration safety, but stop reading it for discovery order and stop offering it as a paid product.
- Do not reintroduce ratings or reviews without genuine transactional evidence and a separate product decision.

## 5. Design System Contract

### 5.1 Tokens

Use these values consistently:

| Token | Value |
| --- | --- |
| Primary teal | `#087E73` |
| Primary hover | `#06685F` |
| Coral | `#F06B56` |
| Coral hover | `#D95743` |
| White | `#FFFFFF` |
| Page background | `#F7F8F7` |
| Charcoal text | `#26332F` |
| Muted text | `#78847F` |
| Border | `#E5EAE7` |
| Success | `#21865B` |
| Danger | `#B84331` |

Required global changes:

- Set `color-scheme: light` for the product.
- Remove public/workspace `dark:` background and text overrides unless a deliberate component-level exception is documented.
- Use Inter consistently.
- Use visible focus rings on every interactive element.
- Respect `prefers-reduced-motion`.
- Use semantic HTML landmarks and heading order.

### 5.2 Layout and spacing

- Public container maximum: 1440px, centered.
- Large-screen maximum: 1600px for four-column discovery grids; do not stretch cards beyond a readable width.
- Workspace container: full width with a 240px desktop sidebar and a fluid main area.
- Admin container: compact but still light; optimize for scanning, not marketing.
- Base spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Inputs and buttons: 44px minimum height.
- Card radii: 14px to 18px. Avoid excessive pill shapes outside chips and badges.
- Shadows: subtle only. Use borders for most separation.

### 5.3 Responsive breakpoints

The project's Tailwind breakpoints are:

- `xs`: 375px
- `sm`: 768px
- `md`: 1024px
- `lg`: 1440px
- `xl`: 1920px

Add one intermediate breakpoint for two-column mobile cards, or use a min-width utility:

- 320-519px: one column.
- 520-767px: two columns when cards remain readable.
- 768-1023px: two columns; three only for short summary cards.
- 1024-1439px: three property columns.
- 1440-1919px: four property columns.
- 1920px and above: four columns within the controlled maximum width.

The layout must be checked between breakpoints, including 360, 390, 900 and 1280.

### 5.4 Property card

Create one reusable property card and use it everywhere.

Required structure:

1. 4:3 image area.
2. Save/favourite control.
3. Availability badge.
4. Property type/title.
5. Monthly rent.
6. Location.
7. Explicit verification badges where data exists.
8. Optional published or confirmed date.
9. Entire image and title link to the detail page.

Rules:

- No landlord phone, hidden directions or private contact action in the card.
- The first above-the-fold card may use priority image loading; later cards lazy-load.
- Use `next/image` with accurate `sizes`.
- Availability is text plus visual treatment; never color-only.
- If no photo exists, render a consistent branded placeholder, not a broken image.
- Do not show "verified" unless the corresponding timestamp exists.
- Do not show a bedroom count when the field is null.

### 5.5 Shared components

Implement or consolidate these components:

- `PropertyCard`
- `PropertyGrid`
- `PropertyGallery`
- `SearchBar`
- `LocationCombobox`
- `QuickFilters`
- `AdvancedFilterPanel`
- `FilterChip`
- `FilterSheet`
- `PriceDisplay`
- `AvailabilityBadge`
- `VerificationBadge`
- `EmptyState`
- `LoadingSkeleton`
- `Pagination`
- `NotificationItem`
- `ConfirmationDialog`
- `ResponsiveNavigation`
- `WorkspaceShell`
- `DashboardSidebar`
- `DataTable`

Each component must define mobile, tablet and desktop behavior once. Do not fork components per page.

## 6. Search and Filter Contract

### 6.1 URL parameters

Keep current keys and add:

| Key | Meaning |
| --- | --- |
| `province` | Province code |
| `district` | District code |
| `sector` | Sector code |
| `cell` | Cell code |
| `village` | Village code |
| `type` | Comma-separated property types |
| `rent` | Existing rent band |
| `min` | Minimum monthly rent in RWF |
| `max` | Maximum monthly rent in RWF |
| `beds` | `studio`, `1`, `2`, `3`, `4plus` |
| `baths` | `1`, `2`, `3plus` |
| `furnished` | `yes` or `no` |
| `amenities` | Comma-separated amenity values |
| `condition` | `new`, `renovated`, `standard` |
| `features` | `balcony`, `garden`, `private_kitchen`, `compound` |
| `phone_verified` | `1` |
| `identity_verified` | `1` |
| `ownership_verified` | `1` |
| `availability` | Always available; do not expose rented discovery |
| `q` | Area, landmark or text query |
| `sort` | Existing sort values |
| `lat`, `lng`, `locality` | Manual geolocation |
| `page` | One-based result page |

Canonical serialization and parsing must live in one shared module so client links and server queries cannot drift.

### 6.2 Query behavior

- Public discovery always adds `status = 'available'`.
- `type`, `beds`, `baths`, `condition`, `furnished`, `amenities`, `features`, verification flags and rent constraints combine with AND.
- Multi-select values within one filter combine with OR where appropriate; document the chosen semantics in the parser.
- Preserve location fallback behavior: village -> cell -> sector -> district -> province, with an explicit notice when broadening.
- Preserve nearby search behavior with explicit radii and an honest fallback message.
- Sorting options remain:
  - Recommended
  - Recently added
  - Lowest rent
  - Highest rent
  - Nearest to selected location
  - Recently confirmed available
- No paid ranking. Recommended sort uses availability, freshness, location match and completeness, never `isFeatured`.
- Pagination is server-side. Default 24 results, maximum 48. Homepage sections load at most 4 items each.
- Search result counts must use the same filters as the result query.

### 6.3 Quick filters

Always visible on the results surface:

- Location
- Property type
- Budget
- Bedrooms
- More filters
- Clear all when any filter is active
- Sort control on the right

Desktop: quick controls sit above the property grid. Advanced filters open in a left drawer or collapsible sidebar.

Mobile: quick controls remain compact. More filters opens a full-height sheet with a sticky Apply action. Never squeeze the desktop sidebar into mobile.

### 6.4 Advanced filters

The advanced panel includes:

- Province, district, sector, cell and village.
- Property type.
- Minimum and maximum rent in RWF.
- Bedrooms: studio, 1, 2, 3, 4+.
- Bathrooms: 1, 2, 3+.
- Furnishing.
- Amenities.
- Condition.
- Availability now.
- Separate phone, identity and ownership verification controls.
- Additional features: private kitchen, compound, balcony, garden.

Required panel behavior:

- Draft state until Apply.
- Clear all resets draft and URL filters.
- Show active filter count.
- Show selected chips.
- Show result count when available.
- Close and return focus to the trigger.
- Trap focus while open.
- `Escape` closes without applying.
- Apply updates the URL and results.
- Refresh and browser back/forward reproduce the same filtered view.

### 6.5 Empty and loading states

- Skeleton cards preserve the final grid dimensions.
- Empty results explain which filters are active.
- Empty results offer broader area, clear filters, browse areas and alert creation where applicable.
- Never show fabricated fallback listings.
- Search events must not contain phone numbers, precise private coordinates or other PII.

## 7. Page Requirements

### 7.1 Homepage

Required order:

1. Minimal header.
2. Search-first hero with location, type, budget, manual geolocation and recent areas.
3. Recommended near you with a clear View all action.
4. Explore by property type, showing only types with available inventory.
5. Explore Rwanda, using real available counts.
6. Recently added.
7. How HomeLinka works, four steps.
8. Landlord invitation.
9. Grouped footer.

Rules:

- No automatic geolocation prompt.
- Never show inactive property categories.
- Homepage loads a limited selection only.
- Recommended fallback copy must be honest when no location is selected.
- No fake social proof.

### 7.2 Areas and location discovery

- Support province, district and area search.
- Show real available listing counts.
- Use the administrative hierarchy consistently.
- Add location photography only from approved assets; do not use unrelated stock imagery as if it were a specific area.
- Provide no-results suggestions.
- Mobile uses compact searchable cards; desktop uses a photographic grid.

### 7.3 Search results

- Quick filters above the grid.
- Advanced filter drawer/sidebar.
- Active chips.
- Property grid.
- Sort control.
- Pagination.
- Optional map/list switch linking to `/map` with preserved filters.
- Shareable URL and refresh-safe state.
- Loading, empty and error states.

### 7.4 Property details

- Large gallery with keyboard and swipe support.
- Rent, deposit and advance.
- Type, bedrooms, bathrooms, furnishing and condition where known.
- Amenities and additional features.
- Full administrative location.
- Approximate public map location.
- Availability confirmation date.
- Separate verification information.
- Save, share and report.
- 500 RWF contact unlock with existing idempotency and privacy rules.
- Mobile sticky contact action that does not obscure content.
- No private contact data in initial HTML or unauthenticated APIs.

### 7.5 Renter workspace

Use existing routes where possible:

- `/account`: workspace overview.
- `/unlocks`: purchased contacts and receipts.
- `/saved`: saved and recently viewed properties.
- `/account/settings` or an account settings section: phone/security/device/privacy controls.
- Notifications: add a notification centre only after the notifications schema exists.

Desktop: shared workspace sidebar plus content area.

Mobile: retain the existing Home, Explore, Saved, Unlocks, Account bottom navigation.

Saved-listing rules:

- Preserve existing localStorage saved data.
- When a seeker signs in, merge local saved data into server saved records.
- Server records enable availability updates and notifications.
- Never silently delete local saved items that cannot be merged.
- Unavailable saved listings remain visible with an honest status.

### 7.6 Landlord workspace

Phase 4A: extend tokenized management.

- Dashboard with active, pending, expired and rented counts.
- Listing status and moderation notes.
- Views, saves and completed contact unlocks.
- Availability confirmation.
- Edit listing without losing existing media.
- Photo upload from gallery or camera.
- Upload progress, compression and failure recovery.
- Numeric price inputs and draft saving.

Phase 4B: only after schema and authorization exist.

- Landlord account and OTP authentication.
- Link existing listings by verified phone.
- Representatives with explicit scopes.
- Verification statuses separated.
- Notification settings.

Tokenized access must remain available as a recovery path.

### 7.7 Admin and superadmin

Keep `/admin` as the entry point. Add permission-gated modules:

- Operations overview.
- Property moderation.
- Landlord management.
- Renter management.
- Transactions and unlock ledger.
- Refunds.
- Complaints and reports.
- Location management.
- Support tickets.
- User roles.
- Superadmin platform settings, analytics, verification management, audit logs and privileged access.

Rules:

- Permission checks stay server-side.
- Wide tables become labelled cards or controlled horizontal scrolling on mobile.
- Sensitive actions require confirmation and audit logging.
- Refunds must not mutate completed transaction amounts; use a separate refund record.
- Secrets remain in environment variables, never in database settings or client payloads.

## 8. Data Model Additions

Add migrations in dependency order. Existing data must remain readable.

### 8.1 Listing fields

Add nullable fields first, then backfill only where the mapping is factual:

- `bedrooms` smallint nullable.
- `bathrooms` smallint nullable.
- `condition` enum `listing_condition`: `new`, `renovated`, `standard`, nullable.
- `ownership_verified_at` timestamp nullable.
- `has_balcony` boolean default false.
- `has_garden` boolean default false.
- `private_kitchen` boolean default false if distinct from existing kitchen.
- `available_from` date nullable only if product requirements require future availability.

Safe backfill:

- `house_1br` -> 1 bedroom.
- `house_2br` -> 2 bedrooms.
- `house_3br` -> 3 bedrooms.
- `studio` -> 0 bedrooms where the UI defines studio separately.
- Leave `entire_house`, `single_room`, `self_contained`, `annex` and `shared_room` null unless a verified source exists.

Do not infer bathrooms, condition or ownership verification.

Add indexes only after query plans show a need; start with status/rent/location/created indexes already present.

### 8.2 Media metadata

Add nullable `width`, `height` and `alt_text` to `listing_media` for stable aspect ratios and accessibility. New uploads must populate them. Existing media may remain null until reindexed.

### 8.3 Saved listings

Add `saved_listings`:

- `id`
- `seeker_phone`
- `listing_id`
- `created_at`
- unique (`seeker_phone`, `listing_id`)

Server routes require a verified seeker session.

### 8.4 Notifications

Add `notifications`:

- `id`
- `seeker_phone`
- `type`
- `title`
- `body`
- `href`
- `read_at`
- `created_at`

Events may come from area alerts, listing status changes and successful unlocks. Do not send email/SMS until a provider is configured and consent is explicit.

### 8.5 Landlord accounts and representatives

Phase 4B only:

- `landlords`: id, name, phone, phone_verified_at, identity_verified_at, status, created_at.
- `listings.landlord_id`: nullable FK; backfill by normalized phone only after verification.
- `landlord_representatives`: landlord_id, phone, role, scopes, invited_at, accepted_at, revoked_at.
- Landlord authentication must use the same OTP security standard as seekers.

### 8.6 Refunds and support

- `refunds`: id, unlock_id, amount_rwf, reason, status, gateway_reference, actor, created_at.
- `support_tickets`: id, seeker_phone or staff-visible requester, subject, status, priority, created_at, updated_at.
- `support_messages`: ticket_id, author_type, author_id, body, created_at.

Do not expose private contact data in support views unless the staff role has explicit permission and the access is audited.

### 8.7 Platform settings and staff sessions

- `platform_settings`: key, value_json, updated_by, updated_at. No secrets.
- Add staff session invalidation or a session version if privileged access management requires immediate revocation.
- Every privileged action writes to `audit_logs`.

### 8.8 Search events

Extend `search_events` with non-PII filter dimensions:

- bedrooms, bathrooms, condition, furnished, sort, page, result_count.

Never store phone numbers, names, precise private coordinates or free text that may contain personal data.

## 9. API and Server Contracts

- Add a shared parser/serializer for search parameters.
- Add a paginated public listing query returning results and total count.
- Add filter metadata for property types, bedroom options, amenities, conditions and features.
- Add saved-listing APIs:
  - list
  - save
  - remove
  - merge local items after sign-in
- Add notification APIs:
  - list
  - mark one read
  - mark all read
- Add landlord dashboard APIs only behind token or authenticated landlord authorization.
- Add admin module APIs behind existing permission checks.
- Preserve contact privacy:
  - Public listing serializers must select columns explicitly.
  - `landlordPhone` and `hiddenDirections` must never be present in public responses.
  - Contact unlock must verify a completed entitlement server-side.
- Preserve idempotency for payment initiation, webhook completion and unlock reuse.
- Add loading and error states to every client mutation.
- Keep database and cookie access inside Suspense boundaries where required by the current Next.js version.
- Use request-time reads for search data and cache only safe public reference data.

## 10. Implementation Phases

### Phase 1 - Global visual foundation

Deliverables:

- Approve tokens and remove conflicting dark styling.
- Add light-only global theme and focus styles.
- Consolidate container, typography, button, input, badge, card and skeleton primitives.
- Add responsive navigation and workspace shell foundations.
- Add the shared property card contract and grid.
- Add reduced-motion behavior.
- Verify existing pages still work before changing their content.

Gate:

- Lint and build pass.
- No overflow at 320, 360, 390, 768, 1024, 1440 and 1920.
- No target below 44px on public primary controls.
- No lost routes or permissions.

### Phase 2 - Public marketplace

Deliverables:

- Homepage final structure.
- Search hero and shareable URL state.
- Quick filters, advanced panel, chips and clear-all.
- Paginated server-side results.
- Sorting and optional map link.
- Property grid and final property card.
- Areas and location discovery improvements.
- Property detail alignment.
- Empty, loading and error states.

Gate:

- Filters demonstrably change query results.
- Refresh and back/forward preserve state.
- No rented listings in discovery.
- No contact data in public HTML or APIs.
- All filter combinations validate and degrade safely.

### Phase 3 - Renter workspace

Deliverables:

- Workspace overview.
- Saved listings persisted for signed-in seekers with local merge.
- Notification centre after schema exists.
- Account/security/device settings in the existing account area.
- Desktop sidebar and preserved mobile bottom navigation.
- Availability updates for saved listings.

Gate:

- Local saved data survives sign-in merge.
- Unlocks and receipts remain correct.
- No private contact data leaks outside entitled views.
- Signed-out users receive clear sign-in paths, not fake workspace data.

### Phase 4 - Landlord workspace

Phase 4A:

- Tokenized dashboard.
- Status overview, performance, availability confirmation.
- Edit listing without media loss.
- Mobile photo upload and draft handling.

Phase 4B:

- Landlord accounts and OTP.
- Representatives and scoped permissions.
- Verification management and notification settings.

Gate:

- Existing manage links continue to work.
- Token guessing and unauthorized access are rejected.
- Upload and edit failures preserve existing data.
- Landlord permissions are enforced server-side.

### Phase 5 - Admin and superadmin

Deliverables:

- Permission-gated modules and responsive tables/cards.
- Transaction and refund views.
- Landlord, renter and unlock management.
- Reports, support and location management.
- Roles and privileged access.
- Superadmin analytics, settings, verification and audit views.
- Confirmation dialogs and audit logging for sensitive actions.

Gate:

- Every role sees only authorized modules and data.
- Moderator, support, finance, admin and superadmin behavior is verified.
- Refunds are append-only and audited.
- No secrets appear in client bundles, HTML or audit metadata.

### Phase 6 - Quality assurance

Deliverables:

- Responsive matrix.
- Accessibility checks.
- Performance measurements.
- Security and privacy regression tests.
- Real-data validation.
- Visual review on real devices.

Gate:

- All acceptance criteria below pass.

## 11. Verification Matrix

### 11.1 Viewports

Test at least:

- 320 x 568
- 360 x 800
- 390 x 844
- 768 x 1024
- 900 x 1200
- 1024 x 768
- 1280 x 800
- 1440 x 900
- 1920 x 1080
- 2560 x 1440

At each width check:

- No accidental horizontal overflow.
- No clipped text.
- Images retain 4:3 proportions.
- Grid column counts match the specification.
- Touch targets are at least 44px.
- Sticky actions do not obscure content.
- Drawers and dialogs fit and scroll correctly.

### 11.2 Routes

Public:

- `/`
- `/` with location filters
- `/` with every advanced filter
- `/areas`
- province, district and sector area pages
- `/listings/[id]`
- `/map`
- `/saved`
- `/restore`
- `/unlocks`
- `/account`
- `/list-property`
- `/help`
- `/terms`
- `/privacy`
- `/offline`

Workspace:

- `/manage/[token]`
- authenticated landlord routes when implemented
- `/admin` and every role-gated module
- `/admin/login`

### 11.3 Role checks

Verify guest, seeker, landlord token holder, landlord account holder, moderator, support, finance, admin and superadmin.

For every role confirm:

- Direct URL access is blocked or allowed correctly.
- APIs enforce the same permissions as the UI.
- Sensitive actions are hidden and rejected server-side when unauthorized.
- Mobile and desktop authorization are identical.

### 11.4 Search and filter checks

- Every filter changes results.
- Combined filters use documented semantics.
- Invalid values are ignored or rejected without crashing.
- Empty result state is honest and actionable.
- Clear-all restores the unfiltered result view.
- Chips remove exactly one filter.
- Active filter count matches chips.
- URL is shareable and reload-safe.
- Pagination preserves filters.
- Sorting preserves filters.
- Browser back/forward restores prior filter state.
- Map link preserves filters.

### 11.5 Privacy and payment checks

- `landlordPhone` absent from public HTML and APIs.
- `hiddenDirections` absent from public HTML and APIs.
- Contact endpoint returns unauthorized without a valid session.
- Contact endpoint returns unauthorized without a completed unlock.
- No double charge for the same seeker and listing.
- Pending payment is never treated as success.
- Refund does not erase the original transaction.
- Search events contain no PII.
- Admin logs do not contain secrets or unnecessary phone numbers.

### 11.6 Accessibility checks

- Keyboard-only navigation for all interactive controls.
- Visible focus at every step.
- Correct labels and error associations.
- Dialog/sheet focus trap and restore.
- Semantic headings and landmarks.
- Status text accompanies color.
- Images have useful alternative text.
- Reduced-motion preference is honored.
- Browser zoom does not clip or hide content.

### 11.7 Performance checks

Measure on realistic mobile throttling:

- LCP under 2.5s.
- INP under 200ms.
- CLS under 0.1.

Also verify:

- Homepage does not load every listing.
- Images use responsive sizes and lazy loading below the fold.
- The first hero/property image is prioritized appropriately.
- Search pagination prevents excessive payloads.

## 12. Acceptance Criteria

The redesign is complete only when:

1. Every page uses the approved light identity.
2. No unintended dark-theme sections remain.
3. Navigation works across all widths.
4. Property images display consistently at 4:3.
5. Search and filters work against server data.
6. Location navigation follows Rwanda's hierarchy.
7. All workspaces have responsive layouts.
8. Every role sees only authorized data and actions.
9. Important actions have loading, success and error states.
10. Contact details remain protected until successful payment.
11. No fake property data appears in production.
12. No existing working functionality has been removed.
13. All automated lint/build checks pass.
14. Responsive, accessibility, privacy and payment regression checks pass.

## 13. Known External Blockers

These do not block implementation behind mocks, but they block live verification:

- MTN MoMo and Airtel Money credentials and webhook approval.
- Cloudinary credentials for live image upload and transformation.
- SMS or WhatsApp OTP provider credentials.
- Human visual review on real devices.
- Approved Kinyarwanda translations before enabling a language selector.

Do not mark these integrations complete without a real provider test or explicitly documented mock evidence.
