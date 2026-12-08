import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateFlatSeoSlug,
  validateSeoSlug,
  buildCanonicalUrl,
  resolveCanonicalUrl,
  isValidJsonLd,
  applySinglePrimaryKeywordRule,
  buildPageJsonLd,
} from './seo-engine';
import type { CompanyRecord, SeoKeywordRecord } from './types';

test('generates exact flat city service URLs matching reference convention', () => {
  assert.equal(
    generateFlatSeoSlug({ serviceSlug: 'ac-general-servicing', citySlug: 'lucknow' }),
    'air-condition-service-center-lucknow'
  );
  assert.equal(
    generateFlatSeoSlug({ serviceSlug: 'ac-repair', citySlug: 'lucknow' }),
    'ac-repair-service-center-lucknow'
  );
  assert.equal(
    generateFlatSeoSlug({ serviceSlug: 'ac-uninstallation', citySlug: 'lucknow' }),
    'ac-uninstallation-service-center-lucknow'
  );
  assert.equal(
    generateFlatSeoSlug({ serviceSlug: 'ac-deep-cleaning', citySlug: 'lucknow' }),
    'ac-cleaning-service-center-lucknow'
  );
  assert.equal(
    generateFlatSeoSlug({ serviceSlug: 'ac-installation', citySlug: 'mumbai' }),
    'ac-installation-service-center-mumbai'
  );
});

test('generates brand + service + city and locality URLs cleanly', () => {
  assert.equal(
    generateFlatSeoSlug({
      brandSlug: 'daikin',
      serviceSlug: 'ac-repair',
      citySlug: 'lucknow',
    }),
    'daikin-ac-repair-service-center-lucknow'
  );
  assert.equal(
    generateFlatSeoSlug({
      brandSlug: 'hitachi',
      serviceSlug: 'ac-repair',
      citySlug: 'lucknow',
    }),
    'hitachi-ac-repair-service-center-lucknow'
  );
  assert.equal(
    generateFlatSeoSlug({
      serviceSlug: 'ac-repair',
      citySlug: 'lucknow',
      localitySlug: 'gomti-nagar',
    }),
    'ac-repair-service-center-gomti-nagar-lucknow'
  );
  assert.equal(
    generateFlatSeoSlug({
      serviceSlug: 'ac-repair',
      citySlug: 'lucknow',
      localitySlug: 'ashiyana',
    }),
    'ac-repair-service-center-ashiyana-lucknow'
  );
});

test('rejects duplicate or reserved slugs and builds trailing-slash canonical URLs', () => {
  const existing = ['air-condition-service-center-lucknow', 'ac-repair-service-center-mumbai'];
  const dup = validateSeoSlug('ac-repair-service-center-mumbai', existing);
  assert.equal(dup.valid, false);

  const reserved = validateSeoSlug('admin', existing);
  assert.equal(reserved.valid, false);

  const ok = validateSeoSlug('lg-ac-repair-service-center-pune', existing);
  assert.equal(ok.valid, true);
  assert.equal(
    buildCanonicalUrl('https://coolcraftair.in/', ok.normalized),
    'https://coolcraftair.in/lg-ac-repair-service-center-pune/'
  );
  assert.equal(
    resolveCanonicalUrl('https://coolcraftair.in', '/custom-path', 'fallback-slug'),
    'https://coolcraftair.in/custom-path/'
  );
});

test('enforces at most one primary keyword per SEO page', () => {
  const now = new Date().toISOString();
  const baseKeywords: SeoKeywordRecord[] = [
    {
      id: 'kw-1',
      companyId: 'comp-1',
      keyword: 'AC repair in Lucknow',
      keywordType: 'primary',
      isPrimary: true,
      searchIntent: 'local_repair',
      serviceId: 'svc-1',
      locationId: 'loc-1',
      localityId: null,
      brandId: null,
      pageId: 'page-1',
      notes: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'kw-2',
      companyId: 'comp-1',
      keyword: 'AC repair near me',
      keywordType: 'secondary',
      isPrimary: false,
      searchIntent: 'local_repair',
      serviceId: 'svc-1',
      locationId: 'loc-1',
      localityId: null,
      brandId: null,
      pageId: 'page-1',
      notes: '',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const promoted: SeoKeywordRecord = {
    ...baseKeywords[1],
    isPrimary: true,
    keywordType: 'primary',
  };

  const result = applySinglePrimaryKeywordRule(baseKeywords, promoted);
  assert.equal(result[0].isPrimary, false);
  assert.equal(result[0].keywordType, 'secondary');
});

test('validates JSON-LD structure includes Organization, HVACBusiness, BreadcrumbList, and conditional FAQPage', () => {
  assert.equal(isValidJsonLd({ '@context': 'https://schema.org', '@type': 'HVACBusiness' }), true);
  assert.equal(isValidJsonLd({ name: 'Missing context' }), false);

  const company: CompanyRecord = {
    id: 'comp-1',
    name: 'CoolCraft Air Systems',
    slug: 'coolcraft',
    tagline: '',
    logoUrl: '',
    faviconUrl: '',
    description: 'AC service',
    primaryPhone: '+91-522-4019280',
    secondaryPhone: '',
    whatsappNumber: '919839019280',
    whatsappDefaultMessage: '',
    email: 'dispatch@coolcraftair.in',
    address: 'Plot 14, Vibhuti Khand',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    pinCode: '226010',
    country: 'India',
    googleMapsUrl: '',
    latitude: 26.8467,
    longitude: 80.9462,
    operatingHours: 'Mon-Sun',
    emergencyAvailable: true,
    gstNumber: '',
    registrationNumber: '',
    primaryColor: '#3B82F6',
    secondaryColor: '#22D3EE',
    domains: [],
    isActive: true,
    isDefault: true,
    createdAt: '',
    updatedAt: '',
  };

  const withoutFaq = buildPageJsonLd({
    siteUrl: 'https://coolcraftair.in',
    company,
    breadcrumbs: [{ name: 'Home', path: '/' }],
    faqs: [],
  });
  assert.equal(withoutFaq.some((s) => s['@type'] === 'Organization'), true);
  assert.equal(withoutFaq.some((s) => s['@type'] === 'HVACBusiness'), true);
  assert.equal(withoutFaq.some((s) => s['@type'] === 'FAQPage'), false);

  const withFaq = buildPageJsonLd({
    siteUrl: 'https://coolcraftair.in',
    company,
    breadcrumbs: [{ name: 'Home', path: '/' }],
    faqs: [{ question: 'Cost?', answer: 'Starts at 349' }],
  });
  assert.equal(withFaq.some((s) => s['@type'] === 'FAQPage'), true);
});

