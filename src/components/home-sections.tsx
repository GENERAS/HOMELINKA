import { desc, sql } from "drizzle-orm";
import Link from "next/link";

import { ListingCard } from "@/components/listing-card";
import { PropertyGrid } from "@/components/property-grid";
import { getAllDistrictStats, getProvinceStats } from "@/lib/areas";
import { findPublicListings, getPropertyTypeCounts } from "@/lib/listing-queries";
import { PROPERTY_TYPES, PROPERTY_TYPE_DESCRIPTIONS, type PropertyType } from "@/lib/listings";
import { listings } from "@/db/schema";

function formatCount(count: number) { return count === 1 ? "1 home" : `${count} homes`; }

function SectionHeading({ id, title, description, href, action }: { id?: string; title: string; description?: string; href?: string; action?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-secondary">{description}</p>}
      </div>
      {href && action && <Link href={href} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:underline">{action}</Link>}
    </div>
  );
}

export async function HomeSections() {
  const [provinces, districts, featured, recent, typeCounts] = await Promise.all([
    getProvinceStats(),
    getAllDistrictStats(),
    findPublicListings([], 8, [sql`${listings.lastVerifiedAt} desc nulls last`, desc(listings.createdAt)]),
    findPublicListings([], 8, [desc(listings.createdAt)]),
    getPropertyTypeCounts(),
  ]);

  const activeProvinces = provinces.filter((province) => province.listingCount > 0);
  const provinceSlug = new Map(provinces.map((province) => [province.code, province.slug]));
  const popularDistricts = districts.filter((district) => district.listingCount > 0).sort((a, b) => b.listingCount - a.listingCount).slice(0, 4);
  const counts = new Map(typeCounts.map((row) => [row.propertyType, row.listingCount]));
  const activeTypes = PROPERTY_TYPES.filter((type) => (counts.get(type.value) ?? 0) > 0);
  const totalListings = typeCounts.reduce((sum, row) => sum + row.listingCount, 0);

  return (
    <div className="mt-8 space-y-10">
      {totalListings === 0 && (
        <section className="rounded-2xl border border-border bg-white p-6 shadow-card sm:p-8">
          <h2 className="text-xl font-bold text-ink">New rooms are being added across Rwanda</h2>
          <p className="mt-2 max-w-xl text-sm text-secondary">No live rooms are listed yet. Browse by area or list a rental so renters can find it as soon as it is available.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/areas" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Browse areas</Link>
            <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-secondary hover:bg-surface-muted">List your property</Link>
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section aria-labelledby="featured-heading">
          <SectionHeading id="featured-heading" title="Featured properties" description="Recently confirmed available homes across Rwanda." href="/?sort=confirmed" action="See all homes" />
          <PropertyGrid rail>
            {featured.map((listing, index) => <ListingCard key={listing.id} listing={listing} headingLevel={3} priority={index < 2} />)}
          </PropertyGrid>
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="recent-heading">
          <SectionHeading id="recent-heading" title="Recently listed properties" description="The newest live rooms from landlords across Rwanda." href="/?sort=newest" action="See all homes" />
          <PropertyGrid rail>
            {recent.map((listing) => <ListingCard key={listing.id} listing={listing} headingLevel={3} />)}
          </PropertyGrid>
        </section>
      )}

      {activeTypes.length > 0 && (
        <section aria-labelledby="property-types-heading">
          <SectionHeading id="property-types-heading" title="Explore by property type" description={`${formatCount(totalListings)} currently available across Rwanda.`} />
          <div className="grid gap-3 xs:grid-cols-2 lg:grid-cols-4">
            {activeTypes.map((type) => (
              <Link key={type.value} href={`/?type=${encodeURIComponent(type.value)}`} className="group flex min-h-24 items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-card transition hover:border-brand-300 hover:shadow-md">
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink group-hover:text-brand-700">{type.label}</span>
                  <span className="mt-0.5 block text-xs text-secondary">{PROPERTY_TYPE_DESCRIPTIONS[type.value as PropertyType]}</span>
                  <span className="mt-1 block text-xs font-semibold text-brand-700">{formatCount(counts.get(type.value) ?? 0)}</span>
                </span>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true"><path d="m7 4 6 6-6 6" /></svg>
              </Link>
            ))}
          </div>
        </section>
      )}

      {activeProvinces.length > 0 && (
        <section aria-labelledby="explore-rwanda-heading">
          <SectionHeading id="explore-rwanda-heading" title="Explore by location" description="Browse rentals by province and city." href="/areas" action="View all areas" />
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {activeProvinces.map((province) => (
              <Link key={province.code} href={`/${province.slug}`} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-card transition hover:border-brand-300 hover:shadow-md">
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">{province.name}</span>
                  <span className="mt-0.5 block text-xs text-secondary">{formatCount(province.listingCount)}</span>
                </span>
                <span className="text-xs font-semibold text-brand-700">Explore</span>
              </Link>
            ))}
          </div>
          {popularDistricts.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted">Popular areas:</span>
              {popularDistricts.map((district) => {
                const slug = provinceSlug.get(district.provinceCode);
                if (!slug) return null;
                return <Link key={district.code} href={`/${slug}/${district.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-3 text-xs font-semibold text-secondary hover:border-brand-300 hover:text-brand-700">{district.name} ({district.listingCount})</Link>;
              })}
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="how-it-works-heading">
        <SectionHeading id="how-it-works-heading" title="How HomeLinka works" description="Browse and compare for free. Only pay when you are ready to contact the landlord." />
        <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[{ title: "Search and explore", body: "Choose an area, property type and budget." }, { title: "Compare homes", body: "Review rent, deposit, advance, amenities and location." }, { title: "Unlock contact", body: "Pay 500 RWF once to reveal the landlord phone and WhatsApp details." }, { title: "Tour and agree", body: "Contact the landlord, arrange a tour and agree directly." }].map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-border bg-white p-4 shadow-card">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{index + 1}</span>
              <h3 className="mt-3 text-sm font-bold text-ink">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="why-heading" className="rounded-2xl border border-border bg-white p-6 shadow-card">
        <SectionHeading id="why-heading" title="Why renters choose HomeLinka" description="Clear information before you pay to contact a landlord." />
        <div className="grid gap-3 md:grid-cols-2">
          {["Discover properties across Rwanda.", "Compare rental options before contacting.", "See important property information and verification labels.", "Save properties and return with the same verified phone."].map((item) => (
            <p key={item} className="rounded-xl bg-surface-muted p-4 text-sm text-secondary">{item}</p>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-brand-100 bg-brand-50 p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">For landlords</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">List your property on HomeLinka.</h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary">Reach renters looking for homes in your area. Add clear rent, deposit and amenities so renters can decide before they contact you.</p>
          </div>
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-5 text-sm font-semibold text-white hover:bg-brand-600">List your property</Link>
        </div>
      </section>

      <section aria-labelledby="trust-heading" className="rounded-2xl border border-border bg-white p-6 shadow-card">
        <SectionHeading id="trust-heading" title="Trust, verification and safety" description="Verification labels are separate. HomeLinka does not guarantee a tenancy." href="/safety" action="Safety tips" />
        <div className="grid gap-3 md:grid-cols-3">
          {[{ title: "Check labels", body: "Phone, ID, ownership and property confirmation are shown separately when available." }, { title: "Report issues", body: "Report suspicious listings, incorrect prices, or rented properties." }, { title: "Meet safely", body: "Inspect the property in person before paying deposits or rent." }].map((item) => (
            <div key={item.title} className="rounded-xl bg-surface-muted p-4">
              <h3 className="text-sm font-bold text-ink">{item.title}</h3>
              <p className="mt-1 text-sm text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="rounded-2xl border border-border bg-white p-6 shadow-card">
        <SectionHeading id="faq-heading" title="Frequently asked questions" href="/faq" action="All FAQs" />
        <div className="space-y-2">
          {[{ q: "How does HomeLinka work?", a: "Browse homes for free, then verify your phone and pay 500 RWF to unlock a landlord contact." }, { q: "How much does contact unlocking cost?", a: "500 RWF per property contact unlock." }, { q: "Can I report suspicious listings?", a: "Yes. Use the report action on a listing or contact support." }].map((item) => (
            <details key={item.q} className="rounded-xl border border-border bg-surface-muted px-4 py-2">
              <summary className="cursor-pointer py-2 text-sm font-semibold text-ink">{item.q}</summary>
              <p className="pb-2 text-sm text-secondary">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-brand-600 p-6 text-white shadow-card sm:p-8">
        <h2 className="text-2xl font-bold">Ready to find your next home?</h2>
        <p className="mt-2 max-w-xl text-sm text-white/90">Search available rentals across Rwanda or list a property for renters to discover.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/areas" className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-surface-muted">Explore properties</Link>
          <Link href="/list-property" className="inline-flex min-h-11 items-center rounded-xl border border-white/50 px-4 text-sm font-semibold text-white hover:bg-brand-700">List property</Link>
        </div>
      </section>
    </div>
  );
}
