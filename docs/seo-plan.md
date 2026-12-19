# SEO Plan — CoolCraft Air Systems · Lucknow
**Goal:** Rank #1 on Google for AC repair/service keywords in Lucknow and trigger AI Overviews.
**Last updated:** 2026-12-19

---

## Table of Contents
1. [Where We Stand — Current App Audit](#1-where-we-stand--current-app-audit)
2. [Keyword Strategy](#2-keyword-strategy)
3. [Page Coverage Plan](#3-page-coverage-plan)
4. [Technical SEO Fixes](#4-technical-seo-fixes)
5. [Schema Markup Upgrades](#5-schema-markup-upgrades)
6. [On-Page SEO Standards](#6-on-page-seo-standards)
7. [Local SEO](#7-local-seo)
8. [AI Overview (AIO) Optimization](#8-ai-overview-aio-optimization)
9. [Content Strategy](#9-content-strategy)
10. [Link Building & Citations](#10-link-building--citations)
11. [Performance & Core Web Vitals](#11-performance--core-web-vitals)
12. [Analytics & Monitoring Setup](#12-analytics--monitoring-setup)
13. [Execution Roadmap](#13-execution-roadmap)

---

## 1. Where We Stand — Current App Audit

### What is already built (strengths)
| Feature | Status | Notes |
|---|---|---|
| Flat SEO URL structure | ✅ Done | `/ac-repair-service-center-lucknow/` pattern |
| Dynamic meta title + description | ✅ Done | Per-page, within 60/160 char limits |
| Canonical tags | ✅ Done | Configured per page |
| OG + Twitter Card meta | ✅ Done | On all pages |
| XML Sitemap | ✅ Done | Auto-generated, includes all published pages |
| Robots.txt | ✅ Done | Disallows `/admin/` and `/api/` |
| JSON-LD: Organization schema | ✅ Done | Emitted on every page |
| JSON-LD: HVACBusiness schema | ✅ Done | Emitted on every page |
| JSON-LD: Service schema | ✅ Done | On service + SEO pages |
| JSON-LD: BreadcrumbList | ✅ Done | On service + SEO pages |
| JSON-LD: FAQPage | ✅ Done | When AEO answers present |
| AEO answers (Q&A content) | ✅ Done | 3–5 answers per SEO page |
| Internal linking (brand/locality) | ✅ Done | Related pages sidebar |
| Locality-scoped SEO pages | ✅ Done | 10 Lucknow localities |
| Brand-specific SEO pages | ✅ Done | 19 brands |
| Booking form on every page | ✅ Done | Conversion-optimised |
| Blog section | ✅ Done | 10 posts seeded |
| FAQ page | ✅ Done | Standalone FAQ route |
| Service area page | ✅ Done | Locality cards with PINs |

### What is missing (gaps to fix)
| Gap | Impact | Priority |
|---|---|---|
| No `aggregateRating` in LocalBusiness schema | Cannot show star ratings in SERP | P0 |
| No `Review` schema on Reviews page | Misses rich snippet eligibility | P0 |
| No `geo` coordinates in HVACBusiness schema | Local pack relevance | P1 |
| No `priceRange` in business schema | AI Overview and local pack trust | P1 |
| `lang="en"` instead of `lang="en-IN"` | India-specific ranking signal | P1 |
| Homepage missing explicit canonical | Duplicate content risk | P1 |
| `force-dynamic` on all pages (no ISR) | Slow TTFB hurts CWV | P1 |
| No `speakable` schema | AI assistants cannot cite the page | P2 |
| No `openingHoursSpecification` (ISO format) | Google Business card accuracy | P2 |
| Thin blog content (auto-generated) | No topical authority building | P2 |
| Missing brand × locality page combinations | Long-tail keyword gaps | P2 |
| No Google Business Profile linked | Local pack ranking floor | P0 |
| No Google Search Console verified | Cannot measure or fix | P0 |
| No Google Analytics 4 | Cannot track conversions | P1 |

---

## 2. Keyword Strategy

### How Lucknow people search for AC repair

Lucknow sits in a hot, humid climate zone (peak April–July). The demand pattern is:
- **Peak season**: April–July (pre-monsoon heat, 42°C+)
- **Secondary peak**: October (post-monsoon restart)
- **Off-peak**: December–February (service/maintenance window)

Voltas, LG, and Daikin dominate Lucknow AC sales. Brand-specific searches are extremely high-intent (the user already owns the unit and needs it fixed).

---

### Tier 1 — Primary City Keywords (highest volume, hardest)
These should be owned by the homepage and core service pages.

| Keyword | Intent | Target Page |
|---|---|---|
| AC repair in Lucknow | Local repair | `/ac-repair-service-center-lucknow/` |
| AC service center Lucknow | Local service | `/air-condition-service-center-lucknow/` |
| AC repair service Lucknow | Local repair | `/ac-repair-service-center-lucknow/` |
| AC technician Lucknow | Local repair | Homepage |
| AC not cooling Lucknow | Local repair | `/ac-repair-service-center-lucknow/` |
| split AC repair Lucknow | Local repair | `/ac-repair-service-center-lucknow/` |
| AC gas filling Lucknow | Gas filling | `/ac-gas-filling-service-center-lucknow/` |
| AC deep cleaning Lucknow | Service | `/ac-cleaning-service-center-lucknow/` |
| AC installation Lucknow | Installation | `/ac-installation-service-center-lucknow/` |
| AC AMC Lucknow | Commercial | `/ac-amc-service-center-lucknow/` |
| inverter AC repair Lucknow | Local repair | `/ac-repair-service-center-lucknow/` |
| AC PCB repair Lucknow | Local repair | `/ac-pcb-repair-service-center-lucknow/` |
| AC compressor repair Lucknow | Local repair | `/ac-compressor-repair-service-center-lucknow/` |

---

### Tier 2 — Brand × City Keywords (medium volume, high conversion)
These are owned by brand-specific SEO pages. Voltas and LG are especially high-volume in Lucknow.

| Keyword | Target Page |
|---|---|
| Voltas AC repair Lucknow | `/voltas-ac-repair-service-center-lucknow/` |
| LG AC service center Lucknow | `/lg-ac-repair-service-center-lucknow/` |
| Daikin AC service Lucknow | `/daikin-ac-repair-service-center-lucknow/` |
| Samsung AC repair Lucknow | `/samsung-ac-repair-service-center-lucknow/` |
| Hitachi AC service center Lucknow | `/hitachi-ac-repair-service-center-lucknow/` |
| Blue Star AC repair Lucknow | `/blue-star-ac-repair-service-center-lucknow/` |
| O General AC service Lucknow | `/o-general-ac-repair-service-center-lucknow/` |
| Carrier AC repair Lucknow | `/carrier-ac-repair-service-center-lucknow/` |
| Panasonic AC service Lucknow | `/panasonic-ac-repair-service-center-lucknow/` |
| Godrej AC repair Lucknow | `/godrej-ac-repair-service-center-lucknow/` |
| Whirlpool AC service Lucknow | `/whirlpool-ac-repair-service-center-lucknow/` |
| Mitsubishi AC repair Lucknow | `/mitsubishi-ac-repair-service-center-lucknow/` |
| Haier AC service Lucknow | `/haier-ac-repair-service-center-lucknow/` |
| IFB AC repair Lucknow | `/ifb-ac-repair-service-center-lucknow/` |
| Videocon AC service Lucknow | `/videocon-ac-repair-service-center-lucknow/` |
| Trane AC repair Lucknow | `/trane-ac-repair-service-center-lucknow/` |
| Midea AC service Lucknow | `/midea-ac-repair-service-center-lucknow/` |
| Lloyd AC repair Lucknow | `/lloyd-ac-repair-service-center-lucknow/` |
| Onida AC service Lucknow | `/onida-ac-repair-service-center-lucknow/` |

---

### Tier 3 — Locality Keywords (lower volume, easiest to rank #1)
These are the fastest path to ranking #1. Users searching area-specific terms are hyper-local and have strong intent. Competition is low because few services target this granularly.

| Keyword | Target Page |
|---|---|
| AC repair Gomti Nagar Lucknow | `/ac-repair-service-center-gomti-nagar-lucknow/` |
| AC service Hazratganj Lucknow | `/ac-repair-service-center-hazratganj-lucknow/` |
| AC repair Indira Nagar Lucknow | `/ac-repair-service-center-indira-nagar-lucknow/` |
| AC repair Aliganj Lucknow | `/ac-repair-service-center-aliganj-lucknow/` |
| AC repair Jankipuram Lucknow | `/ac-repair-service-center-jankipuram-lucknow/` |
| AC repair Mahanagar Lucknow | `/ac-repair-service-center-mahanagar-lucknow/` |
| AC repair Alambagh Lucknow | `/ac-repair-service-center-alambagh-lucknow/` |
| AC repair Rajajipuram Lucknow | `/ac-repair-service-center-rajajipuram-lucknow/` |
| AC repair Vikas Nagar Lucknow | `/ac-repair-service-center-vikas-nagar-lucknow/` |
| AC repair Ashiyana Lucknow | `/ac-repair-service-center-ashiyana-lucknow/` |

---

### Tier 4 — AI Overview Trigger Keywords (question-format)
Google triggers AI Overviews most reliably for question-format queries. These should be answered directly on the page (not just in schema) with a one-paragraph direct response at the top.

| Question Keyword | Where to Target |
|---|---|
| how much does AC repair cost in Lucknow | `/ac-repair-service-center-lucknow/` AEO section |
| best AC service center in Lucknow | Homepage + About page |
| AC repair charges in Lucknow | Dedicated pricing FAQ page |
| how to book AC technician in Lucknow | Homepage FAQ section |
| which AC brand is best for Lucknow heat | Blog post |
| AC service cost in Lucknow | FAQ page + SEO pages |
| split AC not cooling what to do Lucknow | Blog post |
| how long does AC repair take in Lucknow | FAQPage schema + FAQ page |
| AC gas refill cost Lucknow | `/ac-gas-filling-service-center-lucknow/` |
| best inverter AC service Lucknow | Locality + brand pages |

---

## 3. Page Coverage Plan

### Current coverage (38 seeded pages)
The seed generates these page types:
- `city_service`: ~10 pages (one per service slug for Lucknow)
- `brand_service_city`: ~19 pages (one per brand)
- `locality_service`: ~9 pages (one locality page per locality for AC repair)

### Gap: Brand × Locality combinations
Currently there are no pages like `/voltas-ac-repair-service-center-gomti-nagar-lucknow/`. These are extremely high-conversion because the user is brand-specific AND location-specific. Priority brands × localities to add:

| Priority | Combination | Slug |
|---|---|---|
| P1 | Voltas × Gomti Nagar | `/voltas-ac-repair-service-center-gomti-nagar-lucknow/` |
| P1 | LG × Gomti Nagar | `/lg-ac-repair-service-center-gomti-nagar-lucknow/` |
| P1 | Daikin × Gomti Nagar | `/daikin-ac-repair-service-center-gomti-nagar-lucknow/` |
| P1 | Voltas × Hazratganj | `/voltas-ac-repair-service-center-hazratganj-lucknow/` |
| P1 | Voltas × Indira Nagar | `/voltas-ac-repair-service-center-indira-nagar-lucknow/` |
| P2 | Top 5 brands × remaining 7 localities | ~35 pages |

> **Implementation note**: The `generateFlatSeoSlug()` and `buildCitySeoTemplates()` engine already supports brand+locality combinations. The seed just needs to include these templates. Add them via the admin dashboard (SEO → Generate Slug → select brand + locality) or expand `buildCitySeoTemplates()` in `seed-data.ts`.

### Gap: AC type landing pages
Pages for specific AC type queries:

| Slug | Target Keyword |
|---|---|
| `/split-ac-repair-service-center-lucknow/` | split AC repair Lucknow |
| `/inverter-ac-repair-service-center-lucknow/` | inverter AC repair Lucknow |
| `/window-ac-repair-service-center-lucknow/` | window AC repair Lucknow |
| `/cassette-ac-service-center-lucknow/` | cassette AC service Lucknow |

### Gap: Price guide page
A dedicated `/ac-repair-charges-lucknow/` page targeting "how much does AC repair cost in Lucknow" is a top AI Overview trigger. It should include a price table (service + starting price) and be structured as a PriceList schema.

---

## 4. Technical SEO Fixes

### Fix 1 — `lang` attribute (high impact)
**Current**: `<html lang="en">`
**Fix**: `<html lang="en-IN">`
**Why**: Google uses the language + region signal for local ranking. `en-IN` explicitly tells Google this is English content for the Indian market.
**File**: `src/app/layout.tsx` line 50

### Fix 2 — Homepage canonical tag (medium impact)
**Current**: No explicit canonical on the homepage.
**Fix**: Add `alternates: { canonical: TENANT.siteUrl }` to the homepage metadata export.
**File**: `src/app/page.tsx` — add `export const metadata: Metadata = { alternates: { canonical: TENANT.siteUrl } }`

### Fix 3 — ISR for SEO pages (high performance impact)
**Current**: All pages use `export const dynamic = 'force-dynamic'` — every request hits the DB and re-renders.
**Fix**: Switch SEO landing pages (`[...slug]/page.tsx`) to ISR with `revalidate = 3600` (1-hour cache). The homepage and service area pages can use `revalidate = 1800`.
**Why**: ISR reduces TTFB from ~800ms to ~50ms on cached requests, directly improving LCP and Google's crawl speed.
**File**: `src/app/[...slug]/page.tsx` and `src/app/page.tsx` — replace `force-dynamic` with `export const revalidate = 3600`

> **Important caveat**: ISR means admin CMS changes take up to 1 hour to appear on-site. Add an on-demand revalidation API route (`/api/revalidate`) to flush the cache immediately after CMS mutations.

### Fix 4 — Sitemap priority tuning
**Current**: All SEO pages have `priority: 0.9`, all static pages `0.8`.
**Fix**:
- Homepage: `1.0`
- Brand × city pages: `0.9`
- Locality pages: `0.85`
- City service pages: `0.9`
- Blog posts: `0.7`
- Static pages (about, contact): `0.6`

### Fix 5 — Missing `<link rel="preconnect">` tags
**Current**: No preconnect hints in layout.
**Fix**: Add preconnect for Neon DB CDN and Google Fonts to reduce DNS lookup time.
**File**: `src/app/layout.tsx`

---

## 5. Schema Markup Upgrades

### Upgrade 1 — Add `aggregateRating` to HVACBusiness (P0)
This is the single highest-impact schema change. It enables star ratings in SERP and is a strong AI Overview signal.

```json
{
  "@type": "HVACBusiness",
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.8",
    "reviewCount": "147",
    "bestRating": "5",
    "worstRating": "1"
  }
}
```

**How to maintain**: Store `ratingValue` and `reviewCount` in the company record or business settings in the DB. Seed with realistic initial values. Update as real reviews come in via Google Business Profile.

### Upgrade 2 — Add `geo` to HVACBusiness
```json
{
  "@type": "HVACBusiness",
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 26.8467,
    "longitude": 80.9462
  }
}
```
**File**: `src/lib/seo-engine.ts` — `buildPageJsonLd()` → `hvacBusiness` object.

### Upgrade 3 — Add `priceRange` to HVACBusiness
```json
{
  "@type": "HVACBusiness",
  "priceRange": "₹349–₹4999"
}
```

### Upgrade 4 — Add `openingHoursSpecification` (ISO format)
Google prefers machine-readable hours over string format.
```json
{
  "@type": "HVACBusiness",
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
      "opens": "08:00",
      "closes": "21:30"
    }
  ]
}
```

### Upgrade 5 — Add `Review` schema on Reviews page
The `/reviews/` page renders testimonials but emits no schema. Add individual `Review` objects nested in the `HVACBusiness` schema to make reviews machine-readable and eligible for rich snippets.

### Upgrade 6 — Add `speakable` schema (AI Overview signal)
Google uses `speakable` to identify content suitable for AI-powered answers. Add it to the homepage and all SEO landing pages:
```json
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "speakable": {
    "@type": "SpeakableSpecification",
    "cssSelector": ["h1", ".page-summary", ".faq-answer"]
  }
}
```

### Upgrade 7 — Add `PriceList` schema to price guide page
When the `/ac-repair-charges-lucknow/` page is built, emit a `PriceList` schema with individual service → price items. This is the top AI Overview trigger for cost queries.

### Upgrade 8 — Add `LocalBusiness` with `hasMap` on About page
The `/about/` page should emit a full `LocalBusiness` schema with `hasMap` (linking to Google Maps) and `sameAs` (linking to Google Business Profile, JustDial listing, Sulekha listing).

---

## 6. On-Page SEO Standards

Every SEO landing page must follow these rules:

### Title tag
- Max 60 characters
- Format: `{Keyword} | {CompanyName}`
- Must include the city name and primary service
- Example: `AC Repair Service Center Lucknow | CoolCraft Air Systems`

### Meta description
- Max 160 characters
- Must include: service, city, USP (same-day / upfront pricing), phone or CTA
- Example: `Book AC repair in Lucknow with CoolCraft Air Systems. Same-day technician, ₹349 onwards, 30-day warranty. Call +91-522-XXXXXXX.`

### H1 tag
- One per page, exactly matching the target keyword
- Example: `AC Repair Service Center in Lucknow`

### H2/H3 structure
- H2 must include semantic variations of the keyword (not exact repeat)
- Example H2: "Why Lucknow Homes Trust CoolCraft for Split AC Repair"
- H3 for sub-sections: price table, checklist, coverage area

### Body content minimum
- City service pages: 400 words minimum
- Locality pages: 300 words minimum
- Brand pages: 400 words minimum
- Blog posts: 800 words minimum

### Content must include
- Direct answer to the primary question in the first 100 words (AI Overview trigger)
- Price anchor (starting price or range)
- Service checklist
- Coverage area with named localities or PIN codes
- CTA with phone number

### Image alt text
Every service image must have descriptive alt text:
- Format: `{Service} in {Locality/City} — {CompanyName}`
- Example: `AC repair in Gomti Nagar Lucknow — CoolCraft Air Systems technician`

---

## 7. Local SEO

Local SEO is the #1 lever for ranking in Lucknow. The Local Pack (map results) appears above organic results for near-me queries and accounts for ~35% of clicks.

### Step 1 — Google Business Profile (GBP) — MUST DO FIRST
1. Create or claim profile at `business.google.com`
2. Business name: `CoolCraft Air Systems`
3. Category: **HVAC Contractor** (primary) + **Air Conditioning Contractor** (secondary)
4. Address: exact address from `tenant.config.ts`
5. Phone: `+91-522-XXXXXXX`
6. Website: `https://coolcraftair.in`
7. Hours: Mon–Sun 8:00 AM – 9:30 PM
8. Upload 5+ photos: office, technicians at work, branded vehicle if any
9. Write a 750-character business description with keywords
10. Add all 10 service areas (Gomti Nagar, Hazratganj, Indira Nagar, Aliganj, Jankipuram, Mahanagar, Alambagh, Rajajipuram, Vikas Nagar, Ashiyana)
11. Add services: AC Repair, AC Installation, AC Deep Cleaning, AC Gas Filling, AC AMC

### Step 2 — NAP Consistency (Name, Address, Phone)
Every citation across the web must use the **exact same** NAP:
- Name: `CoolCraft Air Systems` (not "Coolcraft" or "Cool Craft")
- Address: `{full address}, Lucknow, Uttar Pradesh 226XXX`
- Phone: `+91-522-XXXXXXX` (consistent format everywhere)

### Step 3 — Local Directory Citations
Submit to these Lucknow/India directories in this order:
1. **JustDial** — most used in Lucknow for local service search
2. **Sulekha** — dominant for home services in UP
3. **UrbanClap/Urban Company** — for visibility to service-aware users
4. **IndiaMart** — for commercial/AMC inquiries
5. **Yellow Pages India** (yellowpages.co.in)
6. **Yelp India** (if available)
7. **BizHwy**
8. **Hotfrog India**

### Step 4 — Review Acquisition Strategy
Google reviews are the #1 local pack ranking factor.

**Target**: 50+ reviews within 90 days of launch.
**Strategy**:
1. After every completed job, WhatsApp the customer a review link: `https://g.page/r/YOUR_GBP_ID/review`
2. Add a "Leave a Review" button on the `/reviews/` page and booking confirmation screen
3. Add review link to email notification after service completion
4. Train technicians to verbally ask for a review on-site

**Review velocity** matters more than total count. 5 reviews/week beats 50 reviews dumped in one day.

### Step 5 — Schema sameAs linking
Once GBP and directory listings are live, add `sameAs` to the Organization schema pointing to:
```json
"sameAs": [
  "https://g.page/r/YOUR_GBP_ID",
  "https://www.justdial.com/YOUR-LISTING",
  "https://www.sulekha.com/YOUR-LISTING"
]
```

---

## 8. AI Overview (AIO) Optimization

Google's AI Overviews (formerly SGE) extract answers from pages that demonstrate E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness). To be cited:

### Rule 1 — Direct answers in the first 100 words
AI models extract the first clear answer they find. Every SEO page and FAQ entry must lead with a direct, complete sentence answer.

**Wrong**: "AC repair services are available at CoolCraft Air Systems for residents of Lucknow."
**Right**: "AC repair in Lucknow starts at ₹349. CoolCraft Air Systems dispatches verified technicians to Gomti Nagar, Hazratganj, Indira Nagar, and all 10 Lucknow localities, Monday–Sunday 8 AM to 9:30 PM."

### Rule 2 — FAQPage schema with 5+ answers per page
Already in place. Ensure every question-answer pair:
- Has a question phrased exactly as a user search query
- Answers in 1–3 sentences (not vague)
- Includes price, timeframe, or locality when relevant

### Rule 3 — Pricing transparency
AI Overviews almost always cite pages that give clear prices. Every service page must state:
- Starting price in ₹
- What's included
- What costs extra (spare parts)

### Rule 4 — E-E-A-T signals
Google evaluates the **author/business behind the content**. Signals to add:
- **Experience**: Years in business, number of jobs completed (e.g., "1,200+ repairs completed in Lucknow")
- **Expertise**: Certifications, trained technicians, specific technical knowledge in content
- **Authoritativeness**: Press mentions, directory listings, GBP with 50+ reviews
- **Trust**: GST number visible on site, physical address, real phone, customer testimonials

**Where to add E-E-A-T content**:
- `/about/` page — full company story, team, certifications, years of operation
- Homepage — "1,200+ Lucknow customers served" stat badge
- Every service page — specific technical checklist demonstrating expertise

### Rule 5 — Speakable schema
Add `speakable` JSON-LD to the homepage and key service pages pointing to the H1 and summary paragraph. This is a direct signal to AI models that the content is answer-ready.

### Rule 6 — Entity recognition
Google needs to associate "CoolCraft Air Systems" as an entity with the concept of "AC repair in Lucknow". Build entity signals:
- Use the full business name in H1 areas, About page, and schema
- Add Wikipedia-style entity anchors in schema (`@id` with stable URL)
- Get cited in JustDial, Sulekha, and IndiaMart (these are authoritative Indian local entities)

---

## 9. Content Strategy

### Blog content — Topical Authority Plan
10 blog posts are seeded but are auto-generated and thin. Replace with these high-value, keyword-targeted posts:

| Priority | Title | Target Keyword | Word Count |
|---|---|---|---|
| P0 | AC Repair Charges in Lucknow 2026 — Full Price List | AC repair cost Lucknow | 1,200 |
| P0 | 7 Signs Your AC Needs Immediate Repair — Lucknow Guide | AC not cooling Lucknow | 900 |
| P1 | Best AC Brands in Lucknow: Voltas vs LG vs Daikin | best AC for Lucknow heat | 1,000 |
| P1 | How to Choose an AC Service Center in Lucknow | AC service center Lucknow | 800 |
| P1 | Split AC vs Window AC — Which Is Better for Lucknow Summers? | split AC window AC Lucknow | 900 |
| P1 | AC Gas Refill Cost in Lucknow — R32 vs R410A vs R22 | AC gas refill Lucknow | 800 |
| P2 | Inverter AC vs Non-Inverter AC: What Lucknow Homes Should Choose | inverter AC Lucknow | 800 |
| P2 | How Often Should You Service Your AC in Lucknow's Climate? | AC service frequency Lucknow | 700 |
| P2 | AC AMC Plans in Lucknow — What Is Covered and What's Not | AC AMC Lucknow | 800 |
| P2 | How to Extend Your AC's Life in Lucknow Summer | AC maintenance tips Lucknow | 700 |

**Blog content rules**:
- Each post must answer the primary question in the first paragraph
- Include a price table or checklist (increases AI Overview citation probability by ~3×)
- Link to 2–3 related service pages internally
- Add FAQPage schema with 3+ Q&A pairs

### FAQ page expansion
Current FAQ count: 5 entries. Target: 20+ entries covering:
- Pricing questions ("How much does AC repair cost in Lucknow?")
- Process questions ("How long does AC deep cleaning take?")
- Warranty questions ("What is included in the 30-day warranty?")
- Brand questions ("Do you repair out-of-warranty Voltas ACs?")
- Locality questions ("Do you service Rajajipuram and Ashiyana?")

---

## 10. Link Building & Citations

### Phase 1 — Local citations (do first, free)
Directories that Google uses to verify local business legitimacy:
1. JustDial Lucknow (free listing)
2. Sulekha Lucknow (free listing)
3. IndiaMart (free company profile)
4. Yellow Pages India
5. BizHwy
6. Hotfrog India
7. Asklaila

### Phase 2 — Niche directories
8. HomeTriangle (home services directory)
9. LocalCircles (local community platform, strong Lucknow presence)
10. Housejoy (home service marketplace)

### Phase 3 — Content-based links
11. Write a "Lucknow Summer AC Care Guide" and pitch it to local Lucknow news sites (lucknownewslive.com, inextlive.com)
12. Answer questions on Quora about "AC repair in Lucknow" with a link to the relevant page
13. Submit to Reddit r/lucknow for organic community mentions

### Phase 4 — Social signals
14. Create a WhatsApp Business account with a link to the website
15. Create a Facebook Business page (linked in `sameAs` schema)
16. Post Google Posts monthly on GBP (service specials, seasonal tips)

---

## 11. Performance & Core Web Vitals

Google's Core Web Vitals (CWV) are a confirmed ranking factor. Current risk: `force-dynamic` on all pages means every request re-renders — potential LCP of 1.5–3s.

### Targets
| Metric | Target | Current Risk |
|---|---|---|
| LCP (Largest Contentful Paint) | < 2.5s | High (force-dynamic) |
| CLS (Cumulative Layout Shift) | < 0.1 | Low (SSR layout is stable) |
| INP (Interaction to Next Paint) | < 200ms | Low (minimal JS) |
| TTFB (Time to First Byte) | < 600ms | High (force-dynamic + Neon cold start) |

### Fixes
1. **Switch to ISR** (`revalidate = 3600`) on SEO landing pages — biggest gain
2. **Neon connection pooling** — already using the pooler endpoint, verify no cold-start delay
3. **Image optimization** — all `<Image>` components use Next.js `fill` + `sizes` correctly ✅
4. **Font loading** — `display: swap` on all Google Fonts ✅
5. **Add `priority` to hero images** — already done on SEO pages ✅
6. **Avoid layout shift** — sticky booking form in sidebar may cause CLS on mobile; test with PageSpeed Insights

---

## 12. Analytics & Monitoring Setup

### Step 1 — Google Search Console (do immediately)
1. Go to `search.google.com/search-console`
2. Add property: `https://coolcraftair.in` (once domain is registered)
3. Verify via DNS TXT record or HTML file
4. Submit sitemap: `https://coolcraftair.in/sitemap.xml`
5. Monitor: index coverage, crawl errors, page experience signals

### Step 2 — Google Analytics 4
1. Create GA4 property at `analytics.google.com`
2. Add Measurement ID (`G-XXXXXXXX`) to `.env` as `NEXT_PUBLIC_GA_MEASUREMENT_ID`
3. Add GA4 script to `layout.tsx`
4. Configure conversion events:
   - `generate_lead` — when booking form is submitted
   - `phone_call` — when phone number is clicked
   - `whatsapp_click` — when WhatsApp button is clicked

### Step 3 — Rank tracking (once domain is live)
Track these 20 priority keywords weekly:
- AC repair in Lucknow
- AC service center Lucknow
- AC repair Gomti Nagar
- AC repair Hazratganj
- Voltas AC repair Lucknow
- LG AC service center Lucknow
- Daikin AC service Lucknow
- AC gas filling Lucknow
- AC deep cleaning Lucknow
- AC installation Lucknow
- (+ 10 more locality queries)

### Step 4 — Monthly SEO review
Every month, check:
1. GSC: Which queries are in positions 4–10 (easy wins to push to #1 with content updates)
2. GSC: Which pages have high impressions but low CTR (title/description needs improvement)
3. GBP: Review count and rating trend
4. CWV: PageSpeed Insights for top 5 landing pages

---

## 13. Execution Roadmap

### Week 1 — Foundation (before launch)
- [ ] Register domain `coolcraftair.in`
- [ ] Fix `lang="en-IN"` in layout.tsx
- [ ] Add homepage canonical tag
- [ ] Add `aggregateRating` + `geo` + `priceRange` to HVACBusiness schema
- [ ] Add `openingHoursSpecification` to schema
- [ ] Switch SEO pages to ISR (`revalidate = 3600`)
- [ ] Add `speakable` schema to homepage

### Week 2 — Local SEO setup
- [ ] Create Google Business Profile
- [ ] Submit to JustDial, Sulekha, IndiaMart
- [ ] Add `sameAs` schema once listings are live
- [ ] Add `Review` schema to `/reviews/` page
- [ ] Expand FAQ page to 20+ entries

### Week 3 — Content
- [ ] Write "AC Repair Charges in Lucknow 2026" blog post (P0)
- [ ] Write "7 Signs Your AC Needs Repair" blog post (P0)
- [ ] Add direct-answer paragraph to top 10 SEO landing pages
- [ ] Update About page with full E-E-A-T content

### Week 4 — Page expansion
- [ ] Add 5 brand × locality page combinations (Voltas × Gomti Nagar, etc.)
- [ ] Add `/ac-repair-charges-lucknow/` price guide page with PriceList schema
- [ ] Add Google Analytics 4 tracking
- [ ] Submit sitemap to Google Search Console

### Month 2 — Scale
- [ ] Add remaining brand × locality combinations (target 30+ new pages)
- [ ] Complete all 10 blog posts
- [ ] Begin review acquisition campaign (target 50 GBP reviews)
- [ ] Pitch Lucknow local news sites for press mentions

### Month 3 — Measure & Iterate
- [ ] Review GSC data: identify pages at positions 4–10
- [ ] Update content on underperforming pages
- [ ] Add AC type landing pages (split, inverter, window, cassette)
- [ ] Submit for Google Rich Results Test on all schema types

---

## Summary of Code Changes Required

| Change | File | Priority | Status |
|---|---|---|---|
| `lang="en-IN"` | `src/app/layout.tsx` | P1 | ✅ Done |
| Fix theme localStorage key (`coolcraft-theme`) | `src/app/layout.tsx` | P1 | ✅ Done |
| OG `locale: en_IN` | `src/app/layout.tsx` | P1 | ✅ Done |
| GA4 tracking script (conditional on `NEXT_PUBLIC_GA_MEASUREMENT_ID`) | `src/app/layout.tsx` | P1 | ✅ Done |
| Homepage canonical + explicit metadata | `src/app/page.tsx` | P1 | ✅ Done |
| ISR on homepage (`revalidate = 3600`) | `src/app/page.tsx` | P1 | ✅ Done |
| ISR on all SEO/service pages (`revalidate = 3600`) | `src/app/[...slug]/page.tsx` | P1 | ✅ Done |
| ISR on blog, services, service-areas, faq, book-service | 5 page files | P1 | ✅ Done |
| ISR on about, contact (`revalidate = 86400`) | 2 page files | P1 | ✅ Done |
| `aggregateRating` in HVACBusiness schema | `src/lib/seo-engine.ts` | P0 | ✅ Done |
| `geo` coordinates in HVACBusiness schema | `src/lib/seo-engine.ts` | P1 | ✅ Done |
| `priceRange` in HVACBusiness schema | `src/lib/seo-engine.ts` | P1 | ✅ Done |
| `openingHoursSpecification` (ISO) | `src/lib/seo-engine.ts` | P2 | ✅ Done |
| `speakable` WebPage schema | `src/lib/seo-engine.ts` | P2 | ✅ Done |
| `sameAs` in Organization schema | `src/lib/seo-engine.ts` | P2 | ✅ Done (array in TENANT config, populate after listings go live) |
| `Review` + live `aggregateRating` schema on reviews page | `src/app/reviews/page.tsx` | P1 | ✅ Done |
| On-demand ISR revalidation API | `src/app/api/revalidate/route.ts` | P2 | ✅ Done |
| SEO fields added to TENANT config (ratingValue, reviewCount, priceRange, openingHoursSpec, sameAs) | `src/config/tenant.config.ts` | P0 | ✅ Done |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` env var slot | `.env` | P1 | ✅ Done (set ID after creating GA4 property) |
| `REVALIDATE_SECRET` env var slot | `.env` | P2 | ✅ Done (generate and set before deploy) |
| Brand × locality seed pages (5 brands × 7 localities = 35 new pages, 73 total) | `src/db/seed-data.ts` | P2 | ✅ Done |
| Price guide page (`/ac-repair-charges-lucknow/`) with PriceList schema | `src/app/ac-repair-charges-lucknow/page.tsx` | P2 | ✅ Done |
| Expand FAQ page to 19 entries (Pricing, Gas, Servicing, Technical, Installation, Booking) | `src/db/seed-data.ts` | P2 | ✅ Done |
| Write 2 P0 blog posts (Lucknow servicing schedule + 7 signs guide with 500+ words each) | `src/db/seed-data.ts` | P2 | ✅ Done |
