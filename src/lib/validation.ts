import { z } from 'zod';

export const bookingFormSchema = z.object({
  companyId: z.string().min(1, 'Company selection is required'),
  customerName: z.string().trim().min(2, 'Please enter your full name').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^([+\d][\d\s-]{8,16})?$/, 'Enter a valid 10–15 digit phone number')
    .optional()
    .default(''),
  whatsapp: z.string().trim().max(20).optional().default(''),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .or(z.literal(''))
    .optional()
    .default(''),
  city: z.string().trim().min(2, 'Please select or enter your city'),
  locality: z.string().trim().max(100).optional().default(''),
  pinCode: z
    .string()
    .trim()
    .regex(/^(\d{5,6})?$/, 'Enter a valid 5 or 6 digit PIN code')
    .optional()
    .default(''),
  acBrand: z.string().trim().max(80).optional().default(''),
  acType: z.string().trim().max(80).optional().default(''),
  requestedService: z.string().trim().min(2, 'Please choose a service'),
  problemDescription: z.string().trim().max(1000).optional().default(''),
  preferredDate: z.string().trim().optional().default(''),
  preferredTime: z.string().trim().optional().default(''),
  source: z
    .enum(['contact_form', 'booking_form', 'phone_cta', 'whatsapp_cta', 'email_inquiry'])
    .default('booking_form'),
  landingPage: z.string().trim().default('/'),
  captchaChallengeAnswer: z.string().trim().min(1, 'Complete verification check'),
  captchaExpected: z.string().trim().min(1),
  honeypot: z.string().max(0, 'Bot detection triggered').optional().default(''),
});

export type BookingFormValues = z.infer<typeof bookingFormSchema>;

export const companySchema = z.object({
  name: z.string().trim().min(2, 'Company name is required').max(120),
  slug: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(180).optional().default(''),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  primaryPhone: z.string().trim().min(7, 'Primary phone is required').max(24),
  secondaryPhone: z.string().trim().max(24).optional().default(''),
  whatsappNumber: z.string().trim().min(8, 'WhatsApp number is required').max(24),
  whatsappDefaultMessage: z.string().trim().max(300).optional().default('Hello, I would like to book an AC service.'),
  email: z.string().trim().email('Valid business email required'),
  address: z.string().trim().min(5, 'Address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pinCode: z.string().trim().min(4, 'PIN code is required').max(12),
  country: z.string().trim().min(2).default('India'),
  operatingHours: z.string().trim().min(3).default('Mon–Sun: 08:00 AM – 09:00 PM'),
  emergencyAvailable: z.boolean().default(true),
  gstNumber: z.string().trim().max(30).optional().default(''),
  registrationNumber: z.string().trim().max(50).optional().default(''),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#3B82F6'),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#22D3EE'),
  domains: z.array(z.string().trim()).optional().default([]),
  isActive: z.boolean().default(true),
});

export const searchIntentSchema = z.enum([
  'local_repair',
  'local_service',
  'installation',
  'gas_filling',
  'brand_service',
  'commercial',
  'informational',
]);

export const seoPageCreateSchema = z.object({
  companyId: z.string().min(1),
  slug: z.string().trim().min(4),
  pageType: z.enum(['core', 'service', 'city_service', 'brand_service_city', 'locality_service']),
  title: z.string().trim().min(4),
  h1: z.string().trim().min(4),
  summary: z.string().trim().min(10),
  bodyMarkdown: z.string().trim().min(10),
  brandId: z.string().nullable().optional().default(null),
  serviceId: z.string().nullable().optional().default(null),
  locationId: z.string().nullable().optional().default(null),
  localityId: z.string().nullable().optional().default(null),
  seoTitle: z.string().trim().min(10).max(160),
  metaDescription: z.string().trim().min(20).max(320),
  focusKeyword: z.string().trim().optional().default(''),
  secondaryKeywords: z.array(z.string().trim()).optional().default([]),
  relatedKeywords: z.array(z.string().trim()).optional().default([]),
  searchIntent: searchIntentSchema.optional().default('local_service'),
  canonicalUrl: z.string().trim().optional().default(''),
  status: z.enum(['draft', 'published', 'unpublished']).default('published'),
  noindex: z.boolean().default(false),
});

export const seoKeywordSchema = z.object({
  companyId: z.string().min(1),
  keyword: z.string().trim().min(2, 'Keyword must be at least 2 characters').max(140),
  keywordType: z.enum(['primary', 'secondary', 'related']).default('secondary'),
  isPrimary: z.boolean().default(false),
  searchIntent: searchIntentSchema.default('local_service'),
  serviceId: z.string().nullable().optional().default(null),
  locationId: z.string().nullable().optional().default(null),
  localityId: z.string().nullable().optional().default(null),
  brandId: z.string().nullable().optional().default(null),
  pageId: z.string().nullable().optional().default(null),
  notes: z.string().trim().max(400).optional().default(''),
});

