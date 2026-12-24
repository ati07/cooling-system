/**
 * TENANT CONFIG — the single file to change when deploying for a new city.
 *
 * To launch a new city:
 *   1. Edit every field below.
 *   2. Run `npm run db:reset && npm run db:migrate && npm run db:seed`.
 *   3. Push to a new Vercel project and set env vars.
 *
 * Theme options:
 *   "dark-blue"   — dark background, blue + cyan accents (default, tech-forward)
 *   "dark-orange" — dark background, orange + amber accents (energetic, warm markets)
 *   "light-clean" — white background, professional blue (requires component audit)
 */

export type TenantTheme = 'dark-blue' | 'dark-orange' | 'light-clean';

export const TENANT = {
  // ── Identity ──────────────────────────────────────────────────────────────
  /** Stable UUID for this deployment's company in the DB. Never change after first seed. */
  companyId: '11111111-1111-4111-8111-111111111101',
  companyName: 'AirZento',
  slug: 'airzento',
  tagline: 'Precision Residential & Commercial AC Care Across North India',
  description:
    'AirZento provides certified air conditioner repair, inverter PCB diagnostics, foam-jet deep cleaning, R32/R410A gas charging, and commercial VRF maintenance with transparent upfront estimates.',

  // ── Contact ───────────────────────────────────────────────────────────────
  primaryPhone: '+91-7860022615',
  secondaryPhone: '+91-7860022615',
  whatsappNumber: '917860022615',
  whatsappDefaultMessage:
    'Hello AirZento, I need AC service or repair assistance.',
  email: 'info@airzento.in',

  // ── Location ──────────────────────────────────────────────────────────────
  address: 'Opposite Siya College, Sitapur Road',
  city: 'Lucknow',
  state: 'Uttar Pradesh',
  pinCode: '226020',
  country: 'India',
  latitude: 26.8990,
  longitude: 80.9220,
  googleMapsUrl: 'https://maps.google.com/?q=26.8990,80.9220',

  // ── Business details ──────────────────────────────────────────────────────
  operatingHours: 'Mon–Sun: 07:30 AM – 10:00 PM',
  emergencyAvailable: true,
  gstNumber: '09AABCC4821F1Z5',
  registrationNumber: 'UP-HVAC-2019-4821',

  // ── Domain & SEO ──────────────────────────────────────────────────────────
  /** Production domain(s). Used by DB seed and company resolver. */
  domains: ['airzento.in', 'www.airzento.in', 'cooling-system.vercel.app', 'localhost'],
  siteUrl: 'https://airzento.in',

  // ── Local SEO & Schema signals ────────────────────────────────────────────
  /** Star rating for aggregateRating schema. Update as real GBP reviews grow. */
  ratingValue: '4.8',
  reviewCount: '147',
  /** Price range shown in LocalBusiness schema and local pack. */
  priceRange: '₹349–₹4,999',
  /** ISO opening hours for openingHoursSpecification schema. HH:MM 24h format. */
  openingHoursSpec: {
    days: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'] as string[],
    opens: '07:30',
    closes: '22:00',
  },
  /** sameAs entity URLs — add GBP, JustDial, Sulekha once listings are live. */
  sameAs: ['https://maps.app.goo.gl/NcCgaLfgmpZuJR4V8'] as string[],

  // ── Branding ──────────────────────────────────────────────────────────────
  /**
   * theme: picks the CSS variable set loaded at runtime.
   *   dark-blue   → blue/cyan accents on deep-dark backgrounds
   *   dark-orange → orange/amber accents on warm-dark backgrounds
   *   light-clean → blue accents on white/light backgrounds
   */
  theme: 'light-clean' as TenantTheme,

  /**
   * primaryColor / secondaryColor override the theme's default accent values.
   * Set to '' to use the theme's built-in defaults.
   * Example: set primaryColor: '#7C3AED' for a purple-branded city.
   */
  primaryColor: '#1A3A8F',
  secondaryColor: '#00AEEF',

  /** Relative paths under /public, or absolute URLs. Leave empty to show text wordmark. */
  logoUrl: '/big-logo.png',
  faviconUrl: '/Logo.png',

  // ── City-specific page copy (keeps duplicate content off identical templates) ──
  pageContent: {
    homeH1: 'AC Repair, Service & Installation in Lucknow',
    servicesH2: "AC Repair & Servicing Built for Lucknow's Extreme Summer Heat",
    servicesSubtext:
      'Pressure and electrical checks calibrated for peak 45°C summer loads across Gomti Nagar, Hazratganj, and all major localities.',
    whyUsSubtext:
      "Designed for North India's dust season, peak summer loads, and Lucknow's wide locality coverage.",
    whyUsCards: [
      {
        title: 'Dust-Season Deep Cleaning',
        text: "Lucknow's dry summer months clog filters and evaporator coils fast. Our foam-jet process removes fine dust build-up in a single visit.",
      },
      {
        title: 'Upfront Written Estimates',
        text: 'Technicians inspect capacitors, coil pressures, and electrical draw — cost shared before work starts, no surprises on the final bill.',
      },
      {
        title: '10+ Lucknow Localities Covered',
        text: 'Same-day dispatch across Gomti Nagar, Hazratganj, Aliganj, Indira Nagar, and Alambagh with punctual 2-hour arrival windows.',
      },
      {
        title: 'Peak-Load Tested Repairs',
        text: 'Every repair is load-tested against 45°C ambient summer conditions before sign-off — not just checked at room temperature.',
      },
    ],
    residentialDesc:
      'Dust-flush servicing, R410A gas top-ups, and inverter PCB repair for homes and flats across Gomti Nagar, Indira Nagar, and Alambagh.',
    commercialDesc:
      'Preventive AMC plans, VRF diagnostics, and after-hours breakdown cover for offices, clinics, and retail showrooms across Lucknow.',
    howItWorksStep1Desc:
      'Select your Lucknow locality — Gomti Nagar, Hazratganj, or Indira Nagar — your AC type, and a preferred 2-hour slot via web, phone, or WhatsApp.',
    serviceAreasH2: 'AC Repair & Service Across Lucknow Localities',
    aboutH1: "Lucknow's Certified AC Repair Specialists — Residential & Commercial HVAC",
    servicesPageH1: 'AC Repair & Installation Services in Lucknow',
    servicesPageSubtext:
      "Peak-summer diagnostics, dust-season deep cleaning, and commercial HVAC workflows for Lucknow's residential and office zones.",
    serviceAreasPageH1: 'AC Service in Your Lucknow Locality',
    serviceAreasPageSubtext:
      'Select your area for dedicated technician coverage — Gomti Nagar, Hazratganj, Indira Nagar, Aliganj, Alambagh, and 5 more Lucknow localities.',
    blogPageH1: 'Lucknow AC Care & HVAC Technical Guides',
    blogPageSubtext:
      'Practical guides on peak-summer servicing, dust-clog prevention, R410A gas procedures, and inverter PCB care for North India.',
  },
} as const;

/** Resolved accent colors — theme defaults if not overridden in TENANT. */
const THEME_DEFAULTS: Record<TenantTheme, { primary: string; secondary: string }> = {
  'dark-blue':   { primary: '#3B82F6', secondary: '#22D3EE' },
  'dark-orange': { primary: '#F97316', secondary: '#FBBF24' },
  'light-clean': { primary: '#2563EB', secondary: '#0891B2' },
};

export function getAccentColors(): { primary: string; secondary: string } {
  const defaults = THEME_DEFAULTS[TENANT.theme];
  return {
    primary:   TENANT.primaryColor   || defaults.primary,
    secondary: TENANT.secondaryColor || defaults.secondary,
  };
}
