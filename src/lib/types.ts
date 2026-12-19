export type RoleName =
  | 'super_admin'
  | 'company_admin'
  | 'manager'
  | 'seo_editor'
  | 'technician'
  | 'viewer';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Follow-up'
  | 'Scheduled'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'Lost';

export type LeadSource =
  | 'contact_form'
  | 'booking_form'
  | 'phone_cta'
  | 'whatsapp_cta'
  | 'email_inquiry';

export type PageStatus = 'draft' | 'published' | 'unpublished';

export type ActivityEventName =
  | 'page_view'
  | 'page_exit'
  | 'scroll_milestone'
  | 'service_click'
  | 'brand_click'
  | 'location_click'
  | 'phone_click'
  | 'whatsapp_click'
  | 'email_click'
  | 'booking_cta'
  | 'form_interaction'
  | 'form_submit'
  | 'nav_click'
  | 'external_link_click';

export interface CompanyRecord {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  description: string;
  primaryPhone: string;
  secondaryPhone: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  googleMapsUrl: string;
  latitude: number;
  longitude: number;
  operatingHours: string;
  emergencyAvailable: boolean;
  gstNumber: string;
  registrationNumber: string;
  primaryColor: string;
  secondaryColor: string;
  domains: string[];
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AcTypeRecord {
  id: string;
  companyId: string;
  name: string;
  slug: string;
  category: 'residential' | 'commercial';
  description: string;
  isActive: boolean;
}

export interface ServiceRecord {
  id: string;
  companyId: string;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  startingPriceInr: number | null;
  estimatedDuration: string;
  warrantyText: string;
  category: 'residential' | 'commercial';
  imageUrl: string;
  checklist: string[];
  isPublished: boolean;
  sortOrder: number;
}

export interface BrandRecord {
  id: string;
  companyId: string;
  name: string;
  slug: string;
  logoUrl: string;
  description: string;
  supportedAcTypes: string[];
  commonProblems: string[];
  officialAuthorized: boolean;
  isPublished: boolean;
}

export interface LocalityRecord {
  id: string;
  companyId: string;
  locationId: string;
  name: string;
  slug: string;
  pinCode: string;
  description: string;
  isPublished: boolean;
}

export interface LocationRecord {
  id: string;
  companyId: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  localAddress: string;
  description: string;
  serviceCoverage: string;
  isServiceAvailable: boolean;
  isPublished: boolean;
}

export type SearchIntent =
  | 'local_repair'
  | 'local_service'
  | 'installation'
  | 'gas_filling'
  | 'brand_service'
  | 'commercial'
  | 'informational';

export interface SeoPageRecord {
  id: string;
  companyId: string;
  slug: string;
  pageType: 'core' | 'service' | 'city_service' | 'brand_service_city' | 'locality_service' | 'brand_locality';
  title: string;
  h1: string;
  summary: string;
  bodyMarkdown: string;
  brandId: string | null;
  serviceId: string | null;
  locationId: string | null;
  localityId: string | null;
  aeoAnswers: { question: string; answer: string }[];
  status: PageStatus;
  noindex: boolean;
  revisionNumber: number;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords: string[];
  relatedKeywords: string[];
  searchIntent: SearchIntent;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  robotsDirective: string;
  schemaTypes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SeoKeywordRecord {
  id: string;
  companyId: string;
  keyword: string;
  keywordType: 'primary' | 'secondary' | 'related';
  isPrimary: boolean;
  searchIntent: SearchIntent;
  serviceId: string | null;
  locationId: string | null;
  localityId: string | null;
  brandId: string | null;
  pageId: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SearchConsoleMetricRecord {
  id: string;
  companyId: string;
  date: string;
  pagePath: string;
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  source: 'gsc_api' | 'csv_import';
  syncedAt: string;
}

export interface RedirectRecord {
  id: string;
  companyId: string;
  fromSlug: string;
  toSlug: string;
  statusCode: 301 | 302;
  createdAt: string;
}

export interface FaqRecord {
  id: string;
  companyId: string;
  category: string;
  question: string;
  answer: string;
  brandId: string | null;
  serviceId: string | null;
  isPublished: boolean;
  sortOrder: number;
}

export interface TestimonialRecord {
  id: string;
  companyId: string;
  customerName: string;
  customerRole: string;
  city: string;
  serviceName: string;
  rating: number;
  quote: string;
  isVerified: boolean;
  isPublished: boolean;
  createdAt: string;
}

export interface BlogPostRecord {
  id: string;
  companyId: string;
  slug: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  authorName: string;
  reviewerName: string;
  category: string;
  tags: string[];
  featuredImage: string;
  readingMinutes: number;
  seoTitle: string;
  metaDescription: string;
  status: PageStatus;
  publishedAt: string;
  updatedAt: string;
}

export interface VisitorSessionRecord {
  id: string;
  companyId: string;
  anonymousId: string;
  sessionToken: string;
  landingPage: string;
  referrer: string;
  trafficSource: string;
  device: string;
  browser: string;
  os: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  durationSeconds: number;
  pageViewCount: number;
  isReturning: boolean;
  isActive: boolean;
  startedAt: string;
  lastActivityAt: string;
}

export interface ActivityEventRecord {
  id: string;
  companyId: string;
  visitorId: string;
  sessionId: string;
  leadId: string | null;
  eventName: ActivityEventName;
  pageUrl: string;
  pageTitle: string;
  elementName: string;
  referrer: string;
  trafficSource: string;
  device: string;
  browser: string;
  os: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  occurredAt: string;
}

export interface LeadNoteRecord {
  id: string;
  leadId: string;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface LeadRecord {
  id: string;
  leadCode: string;
  companyId: string;
  customerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  locality: string;
  pinCode: string;
  acBrand: string;
  acType: string;
  requestedService: string;
  problemDescription: string;
  preferredDate: string;
  preferredTime: string;
  source: LeadSource;
  landingPage: string;
  assignedStaff: string;
  status: LeadStatus;
  notes: LeadNoteRecord[];
  followUpDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailNotificationRecord {
  id: string;
  companyId: string;
  leadId: string | null;
  recipient: string;
  subject: string;
  provider: string;
  status: 'sent' | 'queued' | 'failed' | 'unconfigured';
  errorMessage: string;
  sentAt: string;
}

export interface NotificationTemplateRecord {
  id: string;
  companyId: string;
  eventKey: string;
  subject: string;
  bodyTemplate: string;
  isActive: boolean;
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: RoleName;
  companyIds: string[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  companyId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export type ServiceJobStatus = 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
export type ServiceJobPaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface ServiceJobRecord {
  id: string;
  companyId: string;
  jobCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  acBrand: string;
  acModel: string;
  issueDescription: string;
  servicePerformed: string;
  technicianName: string;
  chargeAmountInr: number;
  paymentStatus: ServiceJobPaymentStatus;
  jobDate: string;
  status: ServiceJobStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportScheduleRecord {
  id: string;
  companyId: string;
  reportType: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  recipientEmail: string;
  format: 'csv' | 'xlsx' | 'pdf';
  isActive: boolean;
  createdAt: string;
}

export interface PlatformDataset {
  companies: CompanyRecord[];
  acTypes: AcTypeRecord[];
  services: ServiceRecord[];
  brands: BrandRecord[];
  locations: LocationRecord[];
  localities: LocalityRecord[];
  pages: SeoPageRecord[];
  seoKeywords: SeoKeywordRecord[];
  searchConsoleMetrics: SearchConsoleMetricRecord[];
  redirects: RedirectRecord[];
  faqs: FaqRecord[];
  testimonials: TestimonialRecord[];
  blogPosts: BlogPostRecord[];
  sessions: VisitorSessionRecord[];
  events: ActivityEventRecord[];
  leads: LeadRecord[];
  emailNotifications: EmailNotificationRecord[];
  notificationTemplates: NotificationTemplateRecord[];
  users: UserRecord[];
  auditLogs: AuditLogRecord[];
  reportSchedules: ReportScheduleRecord[];
  serviceJobs: ServiceJobRecord[];
}
