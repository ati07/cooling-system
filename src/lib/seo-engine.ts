import type {
  BrandRecord,
  CompanyRecord,
  LocalityRecord,
  LocationRecord,
  SearchIntent,
  SeoKeywordRecord,
  SeoPageRecord,
  ServiceRecord,
} from '@/lib/types';
import { TENANT } from '@/config/tenant.config';

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SERVICE_SLUG_PREFIX_MAP: Record<string, string> = {
  'ac-general-servicing': 'air-condition',
  'ac-general-service': 'air-condition',
  'ac-repair': 'ac-repair',
  'ac-installation': 'ac-installation',
  'ac-uninstallation': 'ac-uninstallation',
  'ac-deep-cleaning': 'ac-cleaning',
  'ac-cleaning': 'ac-cleaning',
  'ac-gas-filling': 'ac-gas-filling',
  'ac-leakage-repair': 'ac-leakage-repair',
  'ac-pcb-repair': 'ac-pcb-repair',
  'ac-compressor-repair': 'ac-compressor-repair',
  'ac-drainage-repair': 'ac-drainage-repair',
  'ac-maintenance': 'ac-maintenance',
  'ac-amc': 'ac-amc',
  'commercial-ac-servicing': 'commercial-ac',
};

export interface SlugGenerationInput {
  brandSlug?: string | null;
  serviceSlug: string;
  citySlug: string;
  localitySlug?: string | null;
}

/**
 * Generates flat, keyword-focused SEO URLs matching the exact convention:
 * - /air-condition-service-center-lucknow/
 * - /ac-repair-service-center-lucknow/
 * - /ac-cleaning-service-center-lucknow/
 * - /ac-uninstallation-service-center-lucknow/
 * - /daikin-ac-repair-service-center-lucknow/
 * - /ac-repair-service-center-gomti-nagar-lucknow/
 */
export function generateFlatSeoSlug(input: SlugGenerationInput): string {
  const cleanCity = normalizeSlug(input.citySlug);
  const cleanService = normalizeSlug(input.serviceSlug);
  const cleanBrand = input.brandSlug ? normalizeSlug(input.brandSlug) : '';
  const cleanLocality = input.localitySlug ? normalizeSlug(input.localitySlug) : '';

  const serviceSegment =
    SERVICE_SLUG_PREFIX_MAP[cleanService] || cleanService || 'ac-service';

  const parts: string[] = [];
  if (cleanBrand) {
    parts.push(cleanBrand);
  }
  parts.push(serviceSegment);
  parts.push('service-center');
  if (cleanLocality) {
    parts.push(cleanLocality);
  }
  parts.push(cleanCity);

  return normalizeSlug(parts.join('-'));
}

const RESERVED_ROOT_SLUGS = new Set([
  'about',
  'services',
  'contact',
  'book-service',
  'faq',
  'reviews',
  'service-areas',
  'blog',
  'admin',
  'api',
  'sitemap.xml',
  'robots.txt',
  'ac-repair',
  'ac-installation',
  'ac-uninstallation',
  'ac-general-service',
  'ac-deep-cleaning',
  'ac-gas-filling',
  'ac-maintenance',
  'ac-amc',
]);

export function validateSeoSlug(
  candidate: string,
  existingSlugs: string[],
  currentSlug?: string
): { valid: boolean; normalized: string; error?: string } {
  const normalized = normalizeSlug(candidate);
  if (!normalized || normalized.length < 4) {
    return { valid: false, normalized, error: 'Slug must be at least 4 characters.' };
  }
  if (RESERVED_ROOT_SLUGS.has(normalized)) {
    return { valid: false, normalized, error: `"${normalized}" is a reserved core route.` };
  }
  if (normalized.includes('/')) {
    return { valid: false, normalized, error: 'Flat SEO URLs cannot contain nested slashes.' };
  }
  const duplicate = existingSlugs.some(
    (s) => normalizeSlug(s) === normalized && normalizeSlug(s) !== normalizeSlug(currentSlug || '')
  );
  if (duplicate) {
    return { valid: false, normalized, error: `Slug "/${normalized}/" already exists for this company.` };
  }
  return { valid: true, normalized };
}

export function buildCanonicalUrl(siteBaseUrl: string, slug: string): string {
  const base = siteBaseUrl.replace(/\/+$/, '');
  const clean = normalizeSlug(slug);
  if (!clean) return `${base}/`;
  return `${base}/${clean}/`;
}

export function resolveCanonicalUrl(
  siteBaseUrl: string,
  configuredCanonical: string | undefined,
  fallbackSlug: string
): string {
  const base = siteBaseUrl.replace(/\/+$/, '');
  const trimmed = (configuredCanonical || '').trim();
  if (!trimmed) {
    return buildCanonicalUrl(base, fallbackSlug);
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
  }
  return buildCanonicalUrl(base, trimmed);
}

/**
 * Ensures at most ONE primary keyword is assigned to any given SEO page.
 * When `nextKeyword.isPrimary` is true and `nextKeyword.pageId` is set,
 * any other keyword on the same company + pageId is demoted to secondary.
 */
export function applySinglePrimaryKeywordRule(
  keywords: SeoKeywordRecord[],
  updatedOrCreated: SeoKeywordRecord
): SeoKeywordRecord[] {
  return keywords.map((kw) => {
    if (
      updatedOrCreated.isPrimary &&
      updatedOrCreated.pageId &&
      kw.id !== updatedOrCreated.id &&
      kw.companyId === updatedOrCreated.companyId &&
      kw.pageId === updatedOrCreated.pageId &&
      kw.isPrimary
    ) {
      return {
        ...kw,
        isPrimary: false,
        keywordType: 'secondary',
      };
    }
    return kw;
  });
}

export function inferSearchIntent(params: {
  serviceSlug?: string | null;
  brandSlug?: string | null;
  pageType?: SeoPageRecord['pageType'];
}): SearchIntent {
  if (params.brandSlug) return 'brand_service';
  const s = (params.serviceSlug || '').toLowerCase();
  if (s.includes('install') || s.includes('uninstall')) return 'installation';
  if (s.includes('gas')) return 'gas_filling';
  if (s.includes('amc') || s.includes('commercial')) return 'commercial';
  if (s.includes('repair') || s.includes('pcb') || s.includes('compressor') || s.includes('leak')) {
    return 'local_repair';
  }
  return 'local_service';
}

export function buildDynamicPageContent(params: {
  company: CompanyRecord;
  service?: ServiceRecord | null;
  brand?: BrandRecord | null;
  location?: LocationRecord | null;
  locality?: LocalityRecord | null;
  h1: string;
}): {
  seoTitle: string;
  metaDescription: string;
  summary: string;
  bodyMarkdown: string;
  aeoAnswers: Array<{ question: string; answer: string }>;
} {
  const { company, service, brand, location, locality, h1 } = params;
  const city = location?.city || company.city;
  const areaLabel = locality ? `${locality.name}, ${city}` : city;
  const svcName = service?.name || 'AC Service & Repair';
  const brandPrefix = brand ? `${brand.name} ` : '';
  const priceText = service?.startingPriceInr
    ? `Starting at ₹${service.startingPriceInr}`
    : 'Itemized inspection quote';

  const shortBrand = company.name.split(/\s+/)[0];
  const titleArea = locality ? locality.name : city;
  const rawSeoTitle = `${brandPrefix}${svcName} Service Center in ${titleArea} | ${shortBrand}`;
  const seoTitle = rawSeoTitle.length <= 60
    ? rawSeoTitle
    : `${brandPrefix}${svcName} Service Center in ${titleArea}`.slice(0, 60);
  const metaDescription = `Book ${brandPrefix}${svcName.toLowerCase()} in ${areaLabel}${
    locality?.pinCode ? ` (${locality.pinCode})` : ''
  } with ${company.name}. Verified HVAC technicians, upfront pricing, and warranty. Call ${company.primaryPhone}.`.slice(
    0,
    160
  );

  const summary = `Doorstep ${brandPrefix}${svcName} across ${areaLabel}${
    locality?.pinCode ? ` (PIN ${locality.pinCode})` : ''
  }. Upfront inspection estimates, calibrated testing, and ${service?.warrantyText || '30-day service warranty'}.`;

  const checklistBullets =
    service?.checklist && service.checklist.length > 0
      ? service.checklist.map((item) => `- ${item}`).join('\n')
      : `- Full electrical amp-draw and capacitor health test\n- Airflow, thermostat sensor, and drain slope check\n- Pressure & cooling temperature delta verification`;

  const localitySection = locality
    ? `### Local Technician Coverage in ${locality.name}, ${city} (${locality.pinCode})\n${
        locality.description ||
        `Our field engineers serve residential blocks, apartments, and commercial clinics across ${locality.name} (${locality.pinCode}) and adjoining sectors of ${city}.`
      }`
    : `### Local Dispatch Across ${city}\n${
        location?.serviceCoverage
          ? `Active coverage includes ${location.serviceCoverage}.`
          : `Active doorstep service across major residential and commercial sectors of ${city}.`
      }`;

  const brandSection = brand
    ? `### Dedicated ${brand.name} Multi-Brand Expertise\nWe service ${brand.name} ${brand.supportedAcTypes.join(
        ', '
      )} models, troubleshooting issues such as ${brand.commonProblems
        .slice(0, 2)
        .join(' and ')}. *Note: ${company.name} is an independent multi-brand HVAC provider and is not an OEM-authorized manufacturer center unless explicitly noted.*`
    : `### Supported AC Configurations\nService covers Split AC, Window AC, Inverter AC, Cassette AC, and Ductable HVAC systems across leading residential and commercial brands.`;

  const bodyMarkdown = `## ${h1} — Verified Doorstep Service

${company.name} provides ${brandPrefix}${svcName.toLowerCase()} for homes, offices, and retail spaces in **${areaLabel}**. Every booking begins with a physical diagnostic check and written estimate (${priceText}).

${localitySection}

### Technical Inspection & Execution Checklist
${checklistBullets}

${brandSection}

### Transparent Pricing & Warranty
- Inspection & itemized estimate shared prior to repair or refrigerant charging
- Estimated visit duration: **${service?.estimatedDuration || '45–90 mins'}**
- Coverage: **${service?.warrantyText || '30-day workmanship warranty'}**`;

  const aeoAnswers: Array<{ question: string; answer: string }> = [
    {
      question: `How quickly can a technician reach ${areaLabel} for ${brandPrefix}${svcName}?`,
      answer: `${company.name} offers same-day slots across ${areaLabel} during ${company.operatingHours}. Arrival windows are typically 2–4 hours based on technician routing.`,
    },
    {
      question: `What is the starting charge for ${brandPrefix}${svcName} in ${city}?`,
      answer: service?.startingPriceInr
        ? `${svcName} starts at ₹${service.startingPriceInr} for standard residential inspection/work. Final billing depends on unit tonnage, spare parts, or weighed refrigerant after checkup.`
        : `Charges depend on unit type and fault diagnostics. You receive an itemized written quote before work begins.`,
    },
  ];

  if (brand) {
    aeoAnswers.push({
      question: `Do you handle out-of-warranty ${brand.name} inverter and split AC units in ${city}?`,
      answer: `Yes. ${company.name} supports out-of-warranty ${brand.name} split, window, inverter, and cassette AC units as an independent multi-brand service team.`,
    });
  }

  return {
    seoTitle,
    metaDescription,
    summary,
    bodyMarkdown,
    aeoAnswers,
  };
}

export function isValidJsonLd(obj: unknown): boolean {
  if (!obj || typeof obj !== 'object') return false;
  const record = obj as Record<string, unknown>;
  return Boolean(record['@context'] && record['@type']);
}

export function buildPageJsonLd(params: {
  siteUrl: string;
  company: CompanyRecord;
  page?: SeoPageRecord | null;
  service?: ServiceRecord | null;
  brand?: BrandRecord | null;
  location?: LocationRecord | null;
  locality?: LocalityRecord | null;
  breadcrumbs: Array<{ name: string; path: string }>;
  faqs?: Array<{ question: string; answer: string }>;
  aggregateRating?: { ratingValue: number; reviewCount: number };
}): Record<string, unknown>[] {
  const { siteUrl, company, page, service, brand, location, locality, breadcrumbs, faqs, aggregateRating } = params;
  const base = siteUrl.replace(/\/+$/, '');
  const schemas: Record<string, unknown>[] = [];

  const rating = aggregateRating ?? {
    ratingValue: parseFloat(TENANT.ratingValue),
    reviewCount: parseInt(TENANT.reviewCount, 10),
  };

  const organization: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name: company.name,
    url: base,
    telephone: company.primaryPhone,
    email: company.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: company.address,
      addressLocality: company.city,
      addressRegion: company.state,
      postalCode: company.pinCode,
      addressCountry: company.country,
    },
    ...(TENANT.sameAs.length > 0 ? { sameAs: TENANT.sameAs } : {}),
  };
  schemas.push(organization);

  const areaServedName = locality && location
    ? `${locality.name}, ${location.city}`
    : location?.city || company.city;

  const pageUrl = page ? resolveCanonicalUrl(base, page.canonicalUrl, page.slug) : base;

  const hvacBusiness: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'HVACBusiness',
    '@id': `${base}/#business`,
    name: company.name,
    url: pageUrl,
    telephone: company.primaryPhone,
    email: company.email,
    parentOrganization: { '@id': `${base}/#organization` },
    address: {
      '@type': 'PostalAddress',
      streetAddress: location?.localAddress || company.address,
      addressLocality: locality?.name || location?.city || company.city,
      addressRegion: location?.state || company.state,
      postalCode: locality?.pinCode || location?.pinCode || company.pinCode,
      addressCountry: company.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: company.latitude,
      longitude: company.longitude,
    },
    openingHours: company.operatingHours,
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: TENANT.openingHoursSpec.days,
      opens: TENANT.openingHoursSpec.opens,
      closes: TENANT.openingHoursSpec.closes,
    },
    priceRange: TENANT.priceRange,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: String(rating.ratingValue),
      reviewCount: String(rating.reviewCount),
      bestRating: '5',
      worstRating: '1',
    },
    areaServed: locality
      ? { '@type': 'Place', name: areaServedName }
      : location
      ? { '@type': 'City', name: location.city }
      : { '@type': 'Country', name: company.country },
  };
  schemas.push(hvacBusiness);

  // Speakable — marks content suitable for AI assistant citation
  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': pageUrl,
    url: pageUrl,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '.page-summary', '.faq-answer', 'article p:first-child'],
    },
  });

  if (service || page) {
    const serviceSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: page?.h1 || service?.name || 'AC Repair & Servicing',
      description: page?.summary || service?.shortDescription || company.description,
      provider: {
        '@type': 'HVACBusiness',
        '@id': `${base}/#business`,
        name: company.name,
        telephone: company.primaryPhone,
      },
      areaServed: areaServedName,
      serviceType: service?.name || 'Air Conditioning Service',
      ...(brand ? { brand: { '@type': 'Brand', name: brand.name } } : {}),
      ...(service?.startingPriceInr
        ? {
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: String(service.startingPriceInr),
            },
          }
        : {}),
    };
    schemas.push(serviceSchema);
  }

  if (breadcrumbs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((b, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: b.name,
        item: `${base}${b.path}`,
      })),
    });
  }

  // Emit FAQPage schema only when explicit eligible FAQs exist on the page
  if (faqs && faqs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  return schemas.filter(isValidJsonLd);
}

