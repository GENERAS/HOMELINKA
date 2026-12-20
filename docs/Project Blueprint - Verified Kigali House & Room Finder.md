# Project Blueprint: Verified Kigali House & Room Finder

## 1. Core Concept & Value Proposition

A mobile-first web platform that connects house seekers in Kigali directly with verified landlords and caretakers—eliminating middleman (umukomisiyoneri) fees, fake listings, and wasted transport money.

- **For Tenants:** Browse verified rooms and houses for free; pay a small 500–700 RWF fee via MTN MoMo / Airtel Money to unlock the landlord's direct phone number and exact directions.
- **For Landlords & Caretakers:** List vacant rooms for free and receive serious, ready-to-visit tenants within hours.
- **For You (System Owner):** Earn micro-payments on every contact unlock plus optional landlord featured boosts, running on near-zero infrastructure costs with zero credit card barriers.

## 2. Target Launch Scope (Kigali First)

Do not launch nationwide on Day 1. Dominate high-turnover Kigali neighborhoods first where students and workers move daily:

- **Phase 1 Neighborhoods:** Kimisagara, Nyamirambo, Remera, Kimironko, Gikondo, Kacyiru.
- **Property Types:** Single rooms, annexes (inzu yo mu gipangu), shared rooms, and 1–3 bedroom houses.

## 3. User Roles & How They Use the System

### A. House Seeker (Tenant)

- **Who they are:** University students (UR Nyarugenge, ULK, Mount Kigali), young professionals, and families tired of brokers.
- **How they use it:** Filters by neighborhood and rent budget, inspects real photos and utility details, pays 500–700 RWF via MoMo to unlock the landlord's contact, messages on WhatsApp, and visits the room.

### B. Landlord / Caretaker (Nyir'inzu / Umuzamu)

- **Who they are:** Property owners or compound caretakers with empty rooms.
- **How they use it:** Submits room photos/details via WhatsApp or a simple "List Free" form, confirms availability every 48 hours, and optionally pays 3,000 RWF to pin a listing at the top of the homepage.

### C. System Owner (You)

- **How you use it:** Approves and uploads verified listings from your phone in 60 seconds, prevents brokers from sneaking in, handles "Report Taken" alerts, and tracks daily MoMo earnings.

## 4. Complete Feature List (MVP)

### Public Browsing & Trust Features

- **Fast Neighborhood & Budget Filters:** Filter by Sector/Neighborhood, Property Type, and Monthly Rent (e.g., Under 60k, 60k–120k, 120k–250k RWF).
- **Honest Kigali Listing Cards:**
  - Auto-compressed WebP photos via Cloudinary (`f_auto,q_auto,w_1200`) showing room, bathroom/toilet, compound (ipangu), and road access.
  - Exact rent + deposit terms (e.g., "75,000 RWF/month • 1 month advance").
  - Local essentials: Water (inside vs. shared tap), Cashpower (separate vs. shared meter), Gate/Security, and walking minutes to tarmac/bus stop.
  - Live Freshness Badge: "Verified available today at 10:15 AM".
- **"Rented" Social Proof Banners:** Taken rooms stay visible for 48 hours with a "RENTED IN 16 HOURS" badge (unlock button disabled) so new visitors see real momentum.

### Monetization & Payment Features

- **MoMo Pay-to-Unlock Paywall:** Blurs/hides the landlord's phone number and exact directions until the user completes a 500–700 RWF MTN MoMo or Airtel Money USSD prompt (via Paypack, Flutterwave, or DPO).
- **One-Tap WhatsApp Handoff:** Unlocks the landlord's number immediately after payment with a pre-filled WhatsApp message button.
- **"Restore My Unlocks" Lookup:** Users enter their phone number (078... / 073...) to re-open any room they already paid for—even if their internet disconnected right after approving the MoMo PIN.

### Anti-Failure & Trust Protection System

- **48-Hour Auto-Expiry:** Listings automatically hide after 48 hours unless renewed, preventing ghost listings.
- **Crowd "Report Taken" + Free Credit Refund:** After unlocking a number, users can tap "Report: Already Taken". Once verified, the listing closes and the user automatically receives +1 Free Unlock Credit tied to their phone number.
- **Anti-Broker Gatekeeping:** Admin verification before publishing + a "Report Broker Commission" button that permanently bans middlemen phone numbers.

## 5. End-to-End Real-Life User Journey

1. **Awareness:** At 1:00 PM in Kimisagara, Jean-Claude sees a 15-second TikTok/WhatsApp Status tour of a clean 75,000 RWF annex with "Direct landlord number in bio — NO commission."
2. **Inspection:** He opens your fast-loading site, checks 6 Cloudinary-optimized photos, sees "Separate Cashpower, water inside, 4 mins from bus stop", and sees "Verified available 2 hours ago".
3. **Payment (You Earn Money):** He taps "Unlock Landlord Contact — 700 RWF", enters 078..., and approves the MoMo PIN prompt. 700 RWF settles into your merchant account.
4. **Connection & Move-In:** The page reveals Mama Aline (0788XXXXXX) and directions near Kimisagara Youth Centre. He taps "Chat on WhatsApp", visits at 5:30 PM, and rents the room directly—saving ~35,000 RWF in broker fees.
5. **Lifecycle Close:** Mama Aline confirms the room is taken; you mark it RENTED, stopping any future unlock charges and turning the listing into social proof.

## 6. Technical Architecture (Zero-Pause, No Credit Card & AI-Automated)

- **Frontend & Backend:** Next.js 15 (App Router, TypeScript, Tailwind CSS), hosted on Vercel ($0/month).
- **Database:** Neon Serverless Postgres ($0/month free tier, never pauses, connected directly to OpenCode via Neon MCP + API key for automated branch, schema, and migration management).
- **Image Storage & CDN:** Cloudinary ($0/month free tier up to 25 monthly credits, no credit card required), automatically resizing phone photos to 1200px width and delivering lightweight WebP/AVIF images (`f_auto,q_auto`) over global CDN so pages load fast on Kigali mobile data.
- **Payments:** Paypack or Flutterwave (instant MTN MoMo & Airtel Money collection + webhook confirmation).

### Core Neon Database Schema

- **listings:** id, title, neighborhood, property_type, rent_rwf, deposit_months, water_type, electricity_type, walk_to_road_mins, public_description, hidden_directions, landlord_name, landlord_phone, is_featured, status (pending | available | under_review | rented | expired), last_verified_at, expires_at, rented_at, created_at.
- **listing_media:** id, listing_id, cloudinary_public_id, secure_url, sort_order.
- **seekers:** phone_number (primary key), free_unlock_credits, is_blocked, created_at.
- **unlocks:** id, seeker_phone, listing_id, amount_rwf, payment_method (mtn_momo | airtel_money | free_credit), gateway_reference, status (pending | completed | failed), created_at.
- **reports:** id, listing_id, seeker_phone, reason (already_taken | broker_commission | inaccurate_info), admin_status (open | confirmed_refunded | dismissed), created_at.
- **blocked_phones:** phone_number (primary key), reason, blocked_at.

## 7. Launch Action Plan (First 14 Days)

- **Days 1–5 (Build):** Connect OpenCode to Neon MCP + Cloudinary env keys, generate the schema, build the mobile listing feed, admin upload form, and MoMo unlock webhook.
- **Days 6–8 (Seed Supply):** Walk around Kimisagara, Nyamirambo, and Remera, talk to landlords and caretakers (abazamu), and upload 30–40 real, verified rooms from your phone before sharing the link publicly.
- **Days 9–14 (Traffic & First Revenue):** Post 2 short room-tour videos per day on TikTok, Instagram Reels, and Kigali WhatsApp groups, and call landlords every 48 hours to keep every listing 100% real.
