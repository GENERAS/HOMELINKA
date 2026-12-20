# HomeLinka — Roles, Permissions & Pages (Authoritative Spec)

## 1. Actors

The system has 3 human user types plus 1 automated system actor (Background System / Cron & Webhooks).

| Actor | Auth Method | Core Role |
| --- | --- | --- |
| 1. House Seeker (Tenant) | No password; identified by Phone Number (078... / 073...) + browser localStorage | Discovers rooms, filters, pays 500–700 RWF via MoMo (or free credit) to unlock landlord contact, visits property, reports taken rooms/brokers. |
| 2. Landlord / Caretaker (Nyir'inzu / Umuzamu) | No password; submits via public form or WhatsApp | Lists vacant rooms for free, confirms every 48 hours if still empty, optionally pays 3,000 RWF to pin room at top. |
| 3. System Owner / Admin (You) | Password-protected (ADMIN_PASSWORD / HTTP-only session cookie) | Verifies & publishes listings, uploads compressed photos, renews 48h timers, marks rented, resolves reports, bans brokers, tracks MoMo revenue. |
| 4. Automated System (Cron + Webhooks) | Server-side secret keys (CRON_SECRET, Gateway Webhook HMAC) | Confirms MoMo payments automatically, auto-expires listings at 48h, strips private phone numbers from public APIs, grants +1 free_unlock_credit. |

## 2. Detailed Breakdown

### User 1: House Seeker (Tenant)

- **Allowed:** Browse available & recently rented listings; filter by neighborhood/type/rent; view unlocked contact details; initiate MoMo/Airtel payment or redeem free credit; restore past unlocks by phone number; report an unlocked listing as "Already Taken" or "Asked Broker Fee".
- **Forbidden:** Cannot see `landlord_phone` or `hidden_directions` before paying (even via DevTools); cannot report a listing they never unlocked; cannot edit/delete any listing.
- **System does:** Serve ultra-light WebP images; never charge twice for the same room (detect existing completed unlock); auto-give +1 Free Unlock Credit if an unlocked room is confirmed taken.

### User 2: Landlord / Caretaker (Nyir'inzu / Umuzamu)

- **Allowed:** Submit new room (`status = 'pending'`); attach photos + utility details; request 3,000 RWF featured boost; confirm availability every 48h.
- **Forbidden:** Cannot publish live without Admin verification; cannot submit if phone is in `blocked_phones`; cannot view seeker phone numbers until seeker calls/WhatsApps.
- **System does:** Free exposure, zero commission; filters out window shoppers (only paying seekers get the number); auto-hides listing after 48h.

### User 3: System Owner / Admin (You)

- **Allowed:** Create listings directly as available; approve/reject pending submissions; upload/delete Cloudinary photos; renew `expires_at` (+48h); mark rented; confirm/dismiss reports; issue free unlock credits; ban broker numbers; view revenue metrics.
- **Forbidden:** Cannot alter completed MoMo gateway transaction amounts (clean auditing).
- **System does:** Pauses payments (`status = 'under_review'`) when a room is reported taken; auto-hides expired rooms at 48h.

## 3. Page-by-Page Map

### Page 1: Home & Listing Feed (`/`)

- **Access:** Everyone (Public).
- **Shows:** Sticky filter bar (Neighborhood, Type, Max Rent); header links "Restore My Unlocks" & "List Your House Free"; listing cards (Cloudinary cover, "Verified 2h ago" badge, rent + deposit, utility pills, CTA "Unlock Contact — 700 RWF"); 1–2 "RENTED IN X HOURS" social-proof cards with disabled buttons.
- **Can:** Filter, scroll, tap available cards.
- **Cannot:** See phone numbers or unlock RENTED cards.

### Page 2: Property Detail & Unlock Checkout (`/listings/[id]`)

- **Access:** Everyone (Public), dynamic unlocked state for paying seekers.
- **Shows:** Full gallery; full specs; before unlock blurred contact box + "Unlock Landlord Number & Directions — 700 RWF" (or "Unlock Free (1 Credit Available)"); checkout modal (phone input + MoMo USSD spinner); after unlock landlord name, click-to-call, one-tap WhatsApp, exact directions, and feedback buttons "✅ Still Available" / "🚫 Report Taken / Broker".
- **Can:** Inspect photos, pay via MoMo, redeem credit, call/WhatsApp, report.
- **Cannot:** Unlock expired/under_review/rented room; report without unlocking first.

### Page 3: Restore My Unlocks (`/restore`)

- **Access:** Everyone (Public).
- **Shows:** Phone input; current Free Unlock Credits balance; list of properties that phone has unlocked (with call/WhatsApp).
- **Can:** Look up unlocks and credits tied to a phone number.
- **Cannot:** See unlocks of another phone without entering it.

### Page 4: Landlord Free Property Submission (`/list-property`)

- **Access:** Landlords & Caretakers (Public).
- **Shows:** Form (Name, Phone, Neighborhood, Property Type, Monthly Rent, Deposit Months, Water/Cashpower, Landmark Directions, Photo Uploader 3–6 photos); optional "Feature at top for 72h (3,000 RWF)".
- **Can:** Submit details and upload photos.
- **Cannot:** Publish live without Admin approval; submit using blacklisted broker phone.

### Page 5: Admin Login (`/admin/login`) & Console (`/admin`)

- **Access:** Admin only.
- **Shows:** KPI cards (Today's MoMo Revenue, Total Unlocks Today, Active Verified Listings, Open Reports); Tab 1 Add Verified Listing; Tab 2 Pending Submissions (Approve & Publish / Reject); Tab 3 Active & Expiring (Renew +48h, Mark Rented, Toggle Featured, Edit); Tab 4 Reports & Broker Bans (Confirm Taken & Refund → +1 credit; Ban Broker → `blocked_phones`).
- **Can:** Full CRUD, approve/reject, resolve reports, issue credits, ban numbers.
- **Cannot:** Be accessed unauthenticated (redirect to `/admin/login`).

## 4. Security Rules (cross-cutting)

- `landlord_phone` and `hidden_directions` never sent to client before a completed unlock; strip server-side in public APIs (not just CSS blur).
- Admin routes protected by `ADMIN_PASSWORD` + HTTP-only session cookie.
- Cron/webhook routes protected by `CRON_SECRET` and gateway HMAC verification.
- Seekers identified by phone + localStorage; no passwords.
- One completed unlock per (seeker_phone, listing_id) — never charge twice.
- Free unlock credit refund tied to seeker phone on confirmed "taken".
