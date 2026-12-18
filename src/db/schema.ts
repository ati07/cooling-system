import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  doublePrecision,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

// ============================================================================
// CORE MULTI-COMPANY & RBAC TABLES
// ============================================================================

export const companies = pgTable(
  'companies',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    tagline: text('tagline').notNull().default(''),
    logoUrl: text('logo_url').default(''),
    faviconUrl: text('favicon_url').default(''),
    description: text('description').notNull().default(''),
    primaryPhone: text('primary_phone').notNull(),
    secondaryPhone: text('secondary_phone').default(''),
    whatsappNumber: text('whatsapp_number').notNull(),
    whatsappDefaultMessage: text('whatsapp_default_message')
      .notNull()
      .default('Hello, I would like to book an AC service.'),
    email: text('email').notNull(),
    address: text('address').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    pinCode: text('pin_code').notNull(),
    country: text('country').notNull().default('India'),
    googleMapsUrl: text('google_maps_url').default(''),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    operatingHours: text('operating_hours').notNull().default('Mon–Sun: 08:00 AM – 09:00 PM'),
    emergencyAvailable: boolean('emergency_available').notNull().default(true),
    gstNumber: text('gst_number').default(''),
    registrationNumber: text('registration_number').default(''),
    primaryColor: text('primary_color').notNull().default('#3B82F6'),
    secondaryColor: text('secondary_color').notNull().default('#22D3EE'),
    socialLinks: jsonb('social_links').$type<Record<string, string>>().default({}),
    seoDefaults: jsonb('seo_defaults').$type<{
      titleSuffix: string;
      defaultDescription: string;
      ogImage?: string;
    }>(),
    isActive: boolean('is_active').notNull().default(true),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('companies_active_idx').on(table.isActive)]
);

export const companyDomains = pgTable(
  'company_domains',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    domain: text('domain').notNull().unique(),
    isPrimary: boolean('is_primary').notNull().default(false),
    verified: boolean('verified').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('company_domains_company_idx').on(table.companyId)]
);

export const businessSettings = pgTable('business_settings', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  autoAssignLeads: boolean('auto_assign_leads').notNull().default(true),
  emailNotificationsEnabled: boolean('email_notifications_enabled').notNull().default(true),
  whatsappCtaEnabled: boolean('whatsapp_cta_enabled').notNull().default(true),
  captchaEnabled: boolean('captcha_enabled').notNull().default(true),
  dataRetentionDays: integer('data_retention_days').notNull().default(365),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const roles = pgTable('roles', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(), // super_admin, company_admin, manager, seo_editor, technician, viewer
  label: text('label').notNull(),
  description: text('description').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const permissions = pgTable('permissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  module: text('module').notNull(),
  description: text('description').default(''),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  roleId: uuid('role_id').references(() => roles.id),
  isSuperAdmin: boolean('is_super_admin').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userCompanyRoles = pgTable(
  'user_company_roles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    roleId: uuid('role_id')
      .references(() => roles.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_company_unique_idx').on(table.userId, table.companyId),
  ]
);

// ============================================================================
// WEBSITE CMS, SERVICES, BRANDS, LOCATIONS & SEO TABLES
// ============================================================================

export const acTypes = pgTable(
  'ac_types',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    category: text('category').notNull().default('residential'), // residential | commercial
    description: text('description').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('ac_types_company_slug_idx').on(table.companyId, table.slug)]
);

export const services = pgTable(
  'services',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    shortDescription: text('short_description').notNull(),
    fullDescription: text('full_description').notNull(),
    startingPriceInr: integer('starting_price_inr'),
    estimatedDuration: text('estimated_duration').default('45–90 mins'),
    warrantyText: text('warranty_text').default('30-day service warranty'),
    category: text('category').notNull().default('residential'),
    imageUrl: text('image_url').default(''),
    checklist: jsonb('checklist').$type<string[]>().default([]),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('services_company_slug_idx').on(table.companyId, table.slug)]
);

export const acBrands = pgTable(
  'ac_brands',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    logoUrl: text('logo_url').default(''),
    description: text('description').notNull(),
    supportedAcTypes: jsonb('supported_ac_types').$type<string[]>().default([]),
    commonProblems: jsonb('common_problems').$type<string[]>().default([]),
    officialAuthorized: boolean('official_authorized').notNull().default(false),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('ac_brands_company_slug_idx').on(table.companyId, table.slug)]
);

export const locations = pgTable(
  'locations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    country: text('country').notNull().default('India'),
    pinCode: text('pin_code').notNull().default(''),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    localAddress: text('local_address').default(''),
    description: text('description').notNull(),
    serviceCoverage: text('service_coverage').notNull().default(''),
    isServiceAvailable: boolean('is_service_available').notNull().default(true),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('locations_company_slug_idx').on(table.companyId, table.slug)]
);

export const localities = pgTable(
  'localities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    locationId: uuid('location_id')
      .references(() => locations.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    pinCode: text('pin_code').notNull(),
    description: text('description').default(''),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('localities_company_slug_idx').on(table.companyId, table.slug)]
);

export const serviceLocations = pgTable(
  'service_locations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    serviceId: uuid('service_id')
      .references(() => services.id, { onDelete: 'cascade' })
      .notNull(),
    locationId: uuid('location_id')
      .references(() => locations.id, { onDelete: 'cascade' })
      .notNull(),
    isActive: boolean('is_active').notNull().default(true),
  },
  (table) => [
    uniqueIndex('service_locations_unique_idx').on(
      table.companyId,
      table.serviceId,
      table.locationId
    ),
  ]
);

export const brandServices = pgTable(
  'brand_services',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    brandId: uuid('brand_id')
      .references(() => acBrands.id, { onDelete: 'cascade' })
      .notNull(),
    serviceId: uuid('service_id')
      .references(() => services.id, { onDelete: 'cascade' })
      .notNull(),
    isActive: boolean('is_active').notNull().default(true),
  },
  (table) => [
    uniqueIndex('brand_services_unique_idx').on(table.companyId, table.brandId, table.serviceId),
  ]
);

export const pages = pgTable(
  'pages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    slug: text('slug').notNull(), // flat URL without leading/trailing slash, e.g. air-condition-service-center-lucknow
    pageType: text('page_type').notNull(), // core | service | city_service | brand_service_city | locality_service
    title: text('title').notNull(),
    h1: text('h1').notNull(),
    summary: text('summary').notNull(),
    bodyMarkdown: text('body_markdown').notNull(),
    brandId: uuid('brand_id').references(() => acBrands.id, { onDelete: 'set null' }),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'set null' }),
    locationId: uuid('location_id').references(() => locations.id, { onDelete: 'set null' }),
    localityId: uuid('locality_id').references(() => localities.id, { onDelete: 'set null' }),
    aeoAnswers: jsonb('aeo_answers').$type<{ question: string; answer: string }[]>().default([]),
    status: text('status').notNull().default('published'), // draft | published | unpublished
    noindex: boolean('noindex').notNull().default(false),
    revisionNumber: integer('revision_number').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('pages_company_slug_idx').on(table.companyId, table.slug),
    index('pages_status_idx').on(table.status),
  ]
);

export const pageSeo = pgTable(
  'page_seo',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    pageId: uuid('page_id')
      .references(() => pages.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    seoTitle: text('seo_title').notNull(),
    metaDescription: text('meta_description').notNull(),
    focusKeyword: text('focus_keyword').default(''),
    secondaryKeywords: jsonb('secondary_keywords').$type<string[]>().default([]),
    relatedKeywords: jsonb('related_keywords').$type<string[]>().default([]),
    searchIntent: text('search_intent').notNull().default('local_service'),
    canonicalUrl: text('canonical_url').default(''),
    ogTitle: text('og_title').default(''),
    ogDescription: text('og_description').default(''),
    ogImage: text('og_image').default(''),
    robotsDirective: text('robots_directive').notNull().default('index, follow'),
    schemaTypes: jsonb('schema_types').$type<string[]>().default(['HVACBusiness', 'Service']),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  }
);

export const seoKeywords = pgTable(
  'seo_keywords',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    keyword: text('keyword').notNull(),
    keywordType: text('keyword_type').notNull().default('secondary'), // primary | secondary | related
    isPrimary: boolean('is_primary').notNull().default(false),
    searchIntent: text('search_intent').notNull().default('local_service'),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'set null' }),
    locationId: uuid('location_id').references(() => locations.id, { onDelete: 'set null' }),
    localityId: uuid('locality_id').references(() => localities.id, { onDelete: 'set null' }),
    brandId: uuid('brand_id').references(() => acBrands.id, { onDelete: 'set null' }),
    pageId: uuid('page_id').references(() => pages.id, { onDelete: 'cascade' }),
    notes: text('notes').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('seo_keywords_company_page_idx').on(table.companyId, table.pageId),
    index('seo_keywords_primary_idx').on(table.companyId, table.isPrimary),
  ]
);

export const searchConsoleMetrics = pgTable(
  'search_console_metrics',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    date: text('date').notNull(),
    pagePath: text('page_path').notNull(),
    query: text('query').notNull(),
    clicks: integer('clicks').notNull().default(0),
    impressions: integer('impressions').notNull().default(0),
    ctr: doublePrecision('ctr').notNull().default(0),
    position: doublePrecision('position').notNull().default(0),
    source: text('source').notNull().default('csv_import'), // gsc_api | csv_import
    syncedAt: timestamp('synced_at').defaultNow().notNull(),
  },
  (table) => [
    index('gsc_metrics_company_date_idx').on(table.companyId, table.date),
    index('gsc_metrics_query_idx').on(table.companyId, table.query),
  ]
);

export const redirects = pgTable(
  'redirects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    fromSlug: text('from_slug').notNull(),
    toSlug: text('to_slug').notNull(),
    statusCode: integer('status_code').notNull().default(301),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('redirects_company_from_idx').on(table.companyId, table.fromSlug)]
);

export const faqs = pgTable('faqs', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull().default('general'),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  brandId: uuid('brand_id').references(() => acBrands.id, { onDelete: 'set null' }),
  serviceId: uuid('service_id').references(() => services.id, { onDelete: 'set null' }),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerRole: text('customer_role').default('Homeowner'),
  city: text('city').notNull(),
  serviceName: text('service_name').notNull(),
  rating: integer('rating').notNull().default(5),
  quote: text('quote').notNull(),
  isVerified: boolean('is_verified').notNull().default(true),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const blogPosts = pgTable(
  'blog_posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    excerpt: text('excerpt').notNull(),
    contentMarkdown: text('content_markdown').notNull(),
    authorName: text('author_name').notNull(),
    reviewerName: text('reviewer_name').notNull(),
    category: text('category').notNull(),
    tags: jsonb('tags').$type<string[]>().default([]),
    featuredImage: text('featured_image').default('/images/service-deep-cleaning.jpg'),
    readingMinutes: integer('reading_minutes').notNull().default(5),
    seoTitle: text('seo_title').notNull(),
    metaDescription: text('meta_description').notNull(),
    status: text('status').notNull().default('published'),
    publishedAt: timestamp('published_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('blog_posts_company_slug_idx').on(table.companyId, table.slug)]
);

export const mediaAssets = pgTable('media_assets', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  url: text('url').notNull(),
  altText: text('alt_text').notNull(),
  mimeType: text('mime_type').notNull().default('image/jpeg'),
  width: integer('width'),
  height: integer('height'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// ANALYTICS & REAL-TIME VISITOR TRACKING TABLES
// ============================================================================

export const visitors = pgTable(
  'visitors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    anonymousId: text('anonymous_id').notNull(),
    city: text('city').default('Unknown'),
    state: text('state').default('Unknown'),
    country: text('country').default('India'),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    visitCount: integer('visit_count').notNull().default(1),
    firstSeenAt: timestamp('first_seen_at').defaultNow().notNull(),
    lastSeenAt: timestamp('last_seen_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('visitors_company_anon_idx').on(table.companyId, table.anonymousId),
  ]
);

export const visitorSessions = pgTable(
  'visitor_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    visitorId: uuid('visitor_id')
      .references(() => visitors.id, { onDelete: 'cascade' })
      .notNull(),
    sessionToken: text('session_token').notNull().unique(),
    landingPage: text('landing_page').notNull(),
    referrer: text('referrer').default('direct'),
    trafficSource: text('traffic_source').notNull().default('Direct'),
    device: text('device').notNull().default('Desktop'),
    browser: text('browser').notNull().default('Chrome'),
    os: text('os').notNull().default('Windows'),
    city: text('city').default('Lucknow'),
    state: text('state').default('Uttar Pradesh'),
    country: text('country').default('India'),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    pageViewCount: integer('page_view_count').notNull().default(1),
    isActive: boolean('is_active').notNull().default(true),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    lastActivityAt: timestamp('last_activity_at').defaultNow().notNull(),
  },
  (table) => [index('sessions_company_started_idx').on(table.companyId, table.startedAt)]
);

export const activityEvents = pgTable(
  'activity_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    visitorId: uuid('visitor_id').references(() => visitors.id, { onDelete: 'set null' }),
    sessionId: uuid('session_id').references(() => visitorSessions.id, { onDelete: 'set null' }),
    leadId: uuid('lead_id'),
    eventName: text('event_name').notNull(), // page_view | phone_click | whatsapp_click | email_click | form_submit | booking_cta | scroll_milestone | service_click | brand_click | location_click
    pageUrl: text('page_url').notNull(),
    pageTitle: text('page_title').default(''),
    elementName: text('element_name').default(''),
    referrer: text('referrer').default(''),
    trafficSource: text('traffic_source').default('Direct'),
    device: text('device').default('Desktop'),
    browser: text('browser').default('Chrome'),
    os: text('os').default('Windows'),
    city: text('city').default('Lucknow'),
    state: text('state').default('Uttar Pradesh'),
    country: text('country').default('India'),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    occurredAt: timestamp('occurred_at').defaultNow().notNull(),
  },
  (table) => [
    index('activity_events_company_time_idx').on(table.companyId, table.occurredAt),
    index('activity_events_name_idx').on(table.eventName),
  ]
);

export const visitorConsents = pgTable('visitor_consents', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  anonymousId: text('anonymous_id').notNull(),
  analyticsAllowed: boolean('analytics_allowed').notNull().default(true),
  geolocationAllowed: boolean('geolocation_allowed').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// CRM & LEAD MANAGEMENT TABLES
// ============================================================================

export const leads = pgTable(
  'leads',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    leadCode: text('lead_code').notNull().unique(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(),
    whatsapp: text('whatsapp').default(''),
    email: text('email').default(''),
    city: text('city').notNull(),
    locality: text('locality').default(''),
    pinCode: text('pin_code').default(''),
    acBrand: text('ac_brand').default(''),
    acType: text('ac_type').default(''),
    requestedService: text('requested_service').notNull(),
    problemDescription: text('problem_description').default(''),
    preferredDate: text('preferred_date').default(''),
    preferredTime: text('preferred_time').default(''),
    source: text('source').notNull().default('booking_form'), // contact_form | booking_form | phone_cta | whatsapp_cta | email_inquiry
    landingPage: text('landing_page').default('/'),
    assignedStaff: text('assigned_staff').default('Unassigned'),
    status: text('status').notNull().default('New'), // New | Contacted | Follow-up | Scheduled | In Progress | Completed | Cancelled | Lost
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('leads_company_status_idx').on(table.companyId, table.status),
    index('leads_created_idx').on(table.createdAt),
  ]
);

export const leadNotes = pgTable('lead_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  leadId: uuid('lead_id')
    .references(() => leads.id, { onDelete: 'cascade' })
    .notNull(),
  authorName: text('author_name').notNull(),
  note: text('note').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const leadAssignments = pgTable('lead_assignments', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  leadId: uuid('lead_id')
    .references(() => leads.id, { onDelete: 'cascade' })
    .notNull(),
  staffUserId: uuid('staff_user_id').references(() => users.id, { onDelete: 'set null' }),
  staffName: text('staff_name').notNull(),
  assignedAt: timestamp('assigned_at').defaultNow().notNull(),
});

export const appointments = pgTable('appointments', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  leadId: uuid('lead_id')
    .references(() => leads.id, { onDelete: 'cascade' })
    .notNull(),
  scheduledDate: text('scheduled_date').notNull(),
  scheduledSlot: text('scheduled_slot').notNull(),
  technicianName: text('technician_name').default('Unassigned'),
  status: text('status').notNull().default('Scheduled'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const followUps = pgTable('follow_ups', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  leadId: uuid('lead_id')
    .references(() => leads.id, { onDelete: 'cascade' })
    .notNull(),
  dueAt: timestamp('due_at').notNull(),
  reminderNote: text('reminder_note').notNull(),
  completed: boolean('completed').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// COMMUNICATION & SYSTEM TABLES
// ============================================================================

export const notificationTemplates = pgTable('notification_templates', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  eventKey: text('event_key').notNull(), // new_lead | new_booking | lead_assigned | appointment_reminder | completion
  subject: text('subject').notNull(),
  bodyTemplate: text('body_template').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const emailNotifications = pgTable('email_notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  provider: text('provider').notNull().default('resend'),
  status: text('status').notNull().default('queued'), // sent | queued | failed | unconfigured
  errorMessage: text('error_message').default(''),
  sentAt: timestamp('sent_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'set null' }),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').default(''),
  details: jsonb('details').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const integrations = pgTable('integrations', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  provider: text('provider').notNull(), // google_maps | ga4 | gtm | resend | cloudinary | sentry
  enabled: boolean('enabled').notNull().default(false),
  config: jsonb('config').$type<Record<string, string>>().default({}),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reports = pgTable('reports', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  reportType: text('report_type').notNull(),
  format: text('format').notNull(), // csv | xlsx | pdf
  dateRange: text('date_range').notNull(),
  generatedBy: text('generated_by').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const serviceJobs = pgTable(
  'service_jobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    companyId: uuid('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    jobCode: text('job_code').notNull().unique(),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    customerEmail: text('customer_email').default(''),
    customerAddress: text('customer_address').notNull(),
    acBrand: text('ac_brand').default(''),
    acModel: text('ac_model').default(''),
    issueDescription: text('issue_description').notNull(),
    servicePerformed: text('service_performed').default(''),
    technicianName: text('technician_name').default('Unassigned'),
    chargeAmountInr: integer('charge_amount_inr').notNull().default(0),
    paymentStatus: text('payment_status').notNull().default('unpaid'), // unpaid | partial | paid
    jobDate: text('job_date').notNull(),
    status: text('status').notNull().default('Pending'), // Pending | In Progress | Completed | Cancelled
    notes: text('notes').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('service_jobs_company_status_idx').on(table.companyId, table.status),
    index('service_jobs_created_idx').on(table.createdAt),
  ]
);

export const reportSchedules = pgTable('report_schedules', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  reportType: text('report_type').notNull(),
  frequency: text('frequency').notNull(), // daily | weekly | monthly
  recipientEmail: text('recipient_email').notNull(),
  format: text('format').notNull().default('pdf'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
