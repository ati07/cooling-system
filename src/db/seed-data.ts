import type {
  PlatformDataset,
  CompanyRecord,
  AcTypeRecord,
  ServiceRecord,
  BrandRecord,
  LocationRecord,
  LocalityRecord,
  SeoPageRecord,
  SeoKeywordRecord,
  SearchIntent,
  FaqRecord,
  TestimonialRecord,
  BlogPostRecord,
  VisitorSessionRecord,
  ActivityEventRecord,
  LeadRecord,
  EmailNotificationRecord,
  NotificationTemplateRecord,
} from '@/lib/types';
import { buildDynamicPageContent, inferSearchIntent } from '@/lib/seo-engine';
import { TENANT, getAccentColors } from '@/config/tenant.config';

function daysAgoIso(daysAgo: number, hoursOffset = 0): string {
  const d = new Date(Date.now() - daysAgo * 86400000 - hoursOffset * 3600000);
  return d.toISOString();
}

/** Deterministic UUID (v4-flavored) from a string seed — required for uuid columns. */
function mkid(seed: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const p = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  const a = p(h);
  const b = p(Math.imul(h, 0xdeadbeef) >>> 0);
  const c = p((h ^ 0xcafebabe) >>> 0);
  const d = p(Math.imul(h, 0x9e3779b9) >>> 0);
  return `${a}-${b.slice(0, 4)}-4${b.slice(5, 8)}-${(8 | (parseInt(c[0], 16) & 3)).toString(16)}${c.slice(1, 4)}-${c.slice(4)}${d}`;
}

const COMPANY_IDS = {
  tenant: TENANT.companyId,
};

const { primary: tenantPrimary, secondary: tenantSecondary } = getAccentColors();

const SEED_COMPANIES: CompanyRecord[] = [
  {
    // ── Built from tenant.config.ts — edit that file, not here ──
    id: TENANT.companyId,
    name: TENANT.companyName,
    slug: TENANT.slug,
    tagline: TENANT.tagline,
    logoUrl: TENANT.logoUrl,
    faviconUrl: TENANT.faviconUrl,
    description: TENANT.description,
    primaryPhone: TENANT.primaryPhone,
    secondaryPhone: TENANT.secondaryPhone,
    whatsappNumber: TENANT.whatsappNumber,
    whatsappDefaultMessage: TENANT.whatsappDefaultMessage,
    email: TENANT.email,
    address: TENANT.address,
    city: TENANT.city,
    state: TENANT.state,
    pinCode: TENANT.pinCode,
    country: TENANT.country,
    googleMapsUrl: TENANT.googleMapsUrl,
    latitude: TENANT.latitude,
    longitude: TENANT.longitude,
    operatingHours: TENANT.operatingHours,
    emergencyAvailable: TENANT.emergencyAvailable,
    gstNumber: TENANT.gstNumber,
    registrationNumber: TENANT.registrationNumber,
    primaryColor: tenantPrimary,
    secondaryColor: tenantSecondary,
    domains: [...TENANT.domains],
    isActive: true,
    isDefault: true,
    createdAt: daysAgoIso(180),
    updatedAt: daysAgoIso(1),
  },
];

const AC_TYPES_BASE: Array<{ name: string; slug: string; category: 'residential' | 'commercial'; description: string }> = [
  { name: 'Split AC', slug: 'split-ac', category: 'residential', description: 'Wall-mounted residential and office indoor/outdoor split cooling systems (0.8–2.5 Ton).' },
  { name: 'Window AC', slug: 'window-ac', category: 'residential', description: 'Single-chassis window-mounted air conditioners with compact condenser and evaporator.' },
  { name: 'Inverter AC', slug: 'inverter-ac', category: 'residential', description: 'Variable-speed BLDC compressor systems requiring precision PCB and refrigerant pressure tuning.' },
  { name: 'Non-Inverter AC', slug: 'non-inverter-ac', category: 'residential', description: 'Fixed-speed rotary and reciprocating compressor air conditioners.' },
  { name: 'Cassette AC', slug: 'cassette-ac', category: 'commercial', description: 'Ceiling-recessed 4-way and round-flow commercial cassette units for offices and retail.' },
  { name: 'Tower AC', slug: 'tower-ac', category: 'commercial', description: 'Floor-standing high-airflow cooling units for halls, showrooms, and banquet spaces.' },
  { name: 'Ductable AC', slug: 'ductable-ac', category: 'commercial', description: 'Concealed split ducted units distributing conditioned air across multiple zones.' },
  { name: 'Central AC', slug: 'central-ac', category: 'commercial', description: 'Chiller, AHU, and package central HVAC infrastructure for multi-floor buildings.' },
  { name: 'Commercial HVAC', slug: 'commercial-hvac', category: 'commercial', description: 'VRV/VRF variable refrigerant flow networks and industrial thermal management systems.' },
];

const SERVICES_BASE: Array<{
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
}> = [
  {
    name: 'AC Repair',
    slug: 'ac-repair',
    shortDescription: 'Root-cause fault diagnosis for low cooling, noise, tripping, and sensor faults.',
    fullDescription: 'Comprehensive mechanical and electrical inspection covering capacitor testing, thermistor calibration, fan motor diagnostics, and airflow balancing.',
    startingPriceInr: 349,
    estimatedDuration: '45–75 mins',
    warrantyText: '30-day repair workmanship warranty',
    category: 'residential',
    imageUrl: '/images/hero-ac-technician.jpg',
    checklist: ['Voltage & amp draw verification', 'Thermostat & sensor resistance check', 'Blower wheel & drain inspection', 'Post-repair temperature delta test'],
  },
  {
    name: 'AC Installation',
    slug: 'ac-installation',
    shortDescription: 'Laser-leveled indoor mounting, copper flaring, vacuuming, and pressure commissioning.',
    fullDescription: 'Standard and core-drilled split or window AC installation using precision torque flaring, 500-micron vacuum evacuation, and insulated drain routing.',
    startingPriceInr: 1499,
    estimatedDuration: '90–150 mins',
    warrantyText: '60-day installation warranty',
    category: 'residential',
    imageUrl: '/images/service-ac-installation.jpg',
    checklist: ['Spirit-level mounting plate alignment', 'Torque-calibrated flare joints', 'Vacuum pump moisture removal', 'Drain slope & leak verification'],
  },
  {
    name: 'AC Uninstallation',
    slug: 'ac-uninstallation',
    shortDescription: 'Safe refrigerant pump-down and damage-free dismantling for relocation.',
    fullDescription: 'Controlled refrigerant recovery into the outdoor condenser before disconnecting copper lines, electrical cables, and wall brackets.',
    startingPriceInr: 699,
    estimatedDuration: '45–60 mins',
    warrantyText: 'Gas lock-in pressure verified',
    category: 'residential',
    imageUrl: '/images/service-ac-installation.jpg',
    checklist: ['Refrigerant pump-down to condenser', 'Flare nut sealing & cap protection', 'Bracket & piping safe removal', 'Unit packaging readiness check'],
  },
  {
    name: 'AC General Servicing',
    slug: 'ac-general-servicing',
    shortDescription: 'Preventive filter wash, fin brushing, drain flush, and cooling performance audit.',
    fullDescription: 'Routine seasonal maintenance restoring airflow efficiency, lowering compressor amp draw, and preventing foul odors.',
    startingPriceInr: 499,
    estimatedDuration: '45 mins',
    warrantyText: '30-day service assurance',
    category: 'residential',
    imageUrl: '/images/service-deep-cleaning.jpg',
    checklist: ['Air filter & louver sanitization', 'Evaporator & condenser coil wash', 'Drain tray & pipe pressure flush', 'Grill temperature measurement'],
  },
  {
    name: 'AC Deep Cleaning',
    slug: 'ac-deep-cleaning',
    shortDescription: 'High-pressure foam-jet cleaning with waterproof jacket covering coil, blower, and tray.',
    fullDescription: 'Multi-stage foam-jet hydro cleaning removing stubborn biofilm, mold, and dust buildup from deep evaporator fins and cross-flow blower blades.',
    startingPriceInr: 699,
    estimatedDuration: '60–75 mins',
    warrantyText: '30-day cooling & zero-leak assurance',
    category: 'residential',
    imageUrl: '/images/service-deep-cleaning.jpg',
    checklist: ['Waterproof service jacket setup', 'Alkaline coil foam application', 'High-pressure jet fin & blower wash', 'Condenser coil pressure rinse'],
  },
  {
    name: 'AC Gas Refilling',
    slug: 'ac-gas-filling',
    shortDescription: 'Nitrogen leak testing, vacuuming, and exact-weight R32, R410A, or R22 refrigerant charge.',
    fullDescription: 'We never top up leaking systems blindly. Every gas refill includes nitrogen pressure testing, flare/brazing leak sealing, deep vacuuming, and digital-scale charging.',
    startingPriceInr: 2299,
    estimatedDuration: '75–120 mins',
    warrantyText: '90-day refrigerant seal warranty',
    category: 'residential',
    imageUrl: '/images/service-deep-cleaning.jpg',
    checklist: ['Nitrogen leak detection at 350+ PSI', 'Flare/brazing leak rectification', '30-minute deep vacuum evacuation', 'Digital scale R32/R410A/R22 recharge'],
  },
  {
    name: 'AC Leakage Repair',
    slug: 'ac-leakage-repair',
    shortDescription: 'Pinpointing indoor water drips or refrigerant micro-leaks at coils and U-bends.',
    fullDescription: 'Solves indoor water dripping caused by choked drain pipes, cracked trays, or frozen coils, as well as copper hairpin refrigerant leaks.',
    startingPriceInr: 599,
    estimatedDuration: '45–90 mins',
    warrantyText: '30-day leak-free warranty',
    category: 'residential',
    imageUrl: '/images/hero-ac-technician.jpg',
    checklist: ['Nitrogen pressure & soap-bubble trace', 'Copper brazing / flare replacement', 'Drain line vacuum unclogging', 'Insulation sleeve sealing'],
  },
  {
    name: 'AC PCB Repair',
    slug: 'ac-pcb-repair',
    shortDescription: 'Component-level inverter & non-inverter circuit board diagnostics and error code fixes.',
    fullDescription: 'Board-level troubleshooting for IPM modules, relays, SMPS transformers, communication errors, and voltage surge damage across inverter ACs.',
    startingPriceInr: 1499,
    estimatedDuration: '1–2 days (bench test)',
    warrantyText: '90-day PCB repair warranty',
    category: 'residential',
    imageUrl: '/images/hero-ac-technician.jpg',
    checklist: ['Error code & DC bus check', 'IPM, bridge rectifier & sensor test', 'Bench load simulation', 'Surge-safe reinstallation'],
  },
  {
    name: 'AC Compressor Repair',
    slug: 'ac-compressor-repair',
    shortDescription: 'Compressor winding test, capacitor replacement, overload relay, and unit swaps.',
    fullDescription: 'Accurate megameter insulation testing, locked-rotor amp analysis, and OEM-spec rotary/inverter compressor replacement with nitrogen-purged brazing.',
    startingPriceInr: 1899,
    estimatedDuration: '2–4 hours',
    warrantyText: '90-day workmanship warranty',
    category: 'residential',
    imageUrl: '/images/service-ac-installation.jpg',
    checklist: ['Winding resistance & ground check', 'Run capacitor & OLP testing', 'Nitrogen-purged brazing', 'Vacuum & fresh refrigerant charge'],
  },
  {
    name: 'AC Drainage Repair',
    slug: 'ac-drainage-repair',
    shortDescription: 'Gravity slope correction, pressurized line clearing, and condensate pump servicing.',
    fullDescription: 'Eliminates indoor wall seepage and tray overflow using pressurized flushing, anti-algae tablets, and properly pitched PVC drain routing.',
    startingPriceInr: 449,
    estimatedDuration: '45 mins',
    warrantyText: '30-day drain flow guarantee',
    category: 'residential',
    imageUrl: '/images/service-deep-cleaning.jpg',
    checklist: ['Drain pan inspection', 'High-pressure line clearing', 'Gradient & insulation check', 'Water pour flow test'],
  },
  {
    name: 'AC Maintenance',
    slug: 'ac-maintenance',
    shortDescription: 'Scheduled bi-annual preventive checkups keeping energy consumption and wear low.',
    fullDescription: 'Proactive electrical, refrigerant, and thermal efficiency tune-ups tailored for homes, clinics, and offices.',
    startingPriceInr: 599,
    estimatedDuration: '60 mins',
    warrantyText: '30-day checkup assurance',
    category: 'residential',
    imageUrl: '/images/hero-ac-technician.jpg',
    checklist: ['Electrical terminal tightening', 'Coil & blower hygiene treatment', 'Static pressure & amp draw log', 'Performance scorecard report'],
  },
  {
    name: 'Annual Maintenance Contracts',
    slug: 'ac-amc',
    shortDescription: 'Comprehensive & non-comprehensive yearly AC care plans with priority dispatch.',
    fullDescription: 'Predictable annual maintenance plans covering 2–4 scheduled wet services, priority breakdown visits, and zero inspection fees.',
    startingPriceInr: 2499,
    estimatedDuration: '12-month coverage',
    warrantyText: 'Priority 4-hour SLA response',
    category: 'commercial',
    imageUrl: '/images/commercial-hvac-system.jpg',
    checklist: ['Scheduled seasonal wet servicing', 'Priority breakdown dispatch', 'Preventive health reports', 'Transparent parts billing'],
  },
  {
    name: 'Commercial AC Servicing',
    slug: 'commercial-ac-servicing',
    shortDescription: 'Cassette, ductable, tower, and VRF/VRV maintenance for offices, clinics, and retail.',
    fullDescription: 'Dedicated commercial HVAC engineering team handling multi-unit preventative maintenance, AHU filter banks, condensate pumps, and VRF error diagnostics.',
    startingPriceInr: 1499,
    estimatedDuration: '2–4 hours',
    warrantyText: 'Commercial SLA compliance',
    category: 'commercial',
    imageUrl: '/images/commercial-hvac-system.jpg',
    checklist: ['VRF/ductable superheat & subcooling check', 'Condensate lift pump descaling', 'AHU belt & bearing inspection', 'After-hours servicing option'],
  },
];

const BRANDS_BASE = [
  'Daikin',
  'Voltas',
  'LG',
  'Samsung',
  'Blue Star',
  'Carrier',
  'Hitachi',
  'Panasonic',
  'Mitsubishi Electric',
  'Mitsubishi Heavy Industries',
  'Godrej',
  'Haier',
  'Whirlpool',
  'Lloyd',
  'IFB',
  'O General',
  'Onida',
  'TCL',
  'Hisense',
];

const CITIES_BASE: Array<{
  city: string;
  state: string;
  pinCode: string;
  lat: number;
  lng: number;
  coverage: string;
  localities: Array<{ name: string; pinCode: string }>;
}> = [
  {
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    pinCode: '226010',
    lat: 26.8467,
    lng: 80.9462,
    coverage:
      'Gomti Nagar, Gomti Nagar Extension, Indira Nagar, Aliganj, Hazratganj, Jankipuram, Mahanagar, Alambagh, Rajajipuram, Vikas Nagar, Ashiyana, Chowk, Aminabad, Lalbagh, Charbagh, Nishatganj, Sarojini Nagar, Transport Nagar, Telibagh, Sultanpur Road, Sushant Golf City, Vrindavan Colony, Chinhat, Kapoorthala, Naka Hindola, Khadra, Madiyav, Hussainganj, Qaiserbagh, Thakurganj, Wazirganj, Sitapur Road, Faizabad Road, Hardoi Road, Kanpur Road, Raibareli Road, Kursi Road, Patrakarpuram, Naubasta, Khurram Nagar, Munshi Pulia, Vibhuti Khand, Viram Khand, Nirala Nagar, Kalyanpur, New Hyderabad, Daliganj, Arjunganj, Jankipuram Extension, Sanjay Gandhi Puram, Patel Nagar, Ram Nagar, Gole Market, Cantonment, Dilkusha, Talkatora',
    localities: [
      { name: 'Gomti Nagar',           pinCode: '226010' },
      { name: 'Gomti Nagar Extension', pinCode: '226010' },
      { name: 'Indira Nagar',          pinCode: '226016' },
      { name: 'Aliganj',               pinCode: '226024' },
      { name: 'Hazratganj',            pinCode: '226001' },
      { name: 'Jankipuram',            pinCode: '226021' },
      { name: 'Mahanagar',             pinCode: '226006' },
      { name: 'Alambagh',              pinCode: '226005' },
      { name: 'Rajajipuram',           pinCode: '226017' },
      { name: 'Vikas Nagar',           pinCode: '226022' },
      { name: 'Ashiyana',              pinCode: '226012' },
      { name: 'Chowk',                 pinCode: '226003' },
      { name: 'Aminabad',              pinCode: '226018' },
      { name: 'Lalbagh',               pinCode: '226001' },
      { name: 'Charbagh',              pinCode: '226004' },
      { name: 'Nishatganj',            pinCode: '226006' },
      { name: 'Sarojini Nagar',        pinCode: '226008' },
      { name: 'Transport Nagar',       pinCode: '226012' },
      { name: 'Telibagh',              pinCode: '226025' },
      { name: 'Sultanpur Road',        pinCode: '226030' },
      { name: 'Sushant Golf City',     pinCode: '226030' },
      { name: 'Vrindavan Colony',      pinCode: '226029' },
      { name: 'Chinhat',               pinCode: '226021' },
      { name: 'Kapoorthala',           pinCode: '226024' },
      { name: 'Naka Hindola',          pinCode: '226018' },
      { name: 'Khadra',                pinCode: '226023' },
      { name: 'Madiyav',               pinCode: '226016' },
      { name: 'Hussainganj',           pinCode: '226001' },
      { name: 'Qaiserbagh',            pinCode: '226001' },
      { name: 'Thakurganj',            pinCode: '226003' },
      { name: 'Wazirganj',             pinCode: '226001' },
      { name: 'Sitapur Road',          pinCode: '226020' },
      { name: 'Faizabad Road',         pinCode: '226007' },
      { name: 'Hardoi Road',           pinCode: '226007' },
      { name: 'Kanpur Road',           pinCode: '226012' },
      { name: 'Raibareli Road',        pinCode: '226025' },
      { name: 'Kursi Road',            pinCode: '226021' },
      { name: 'Sector B Sitapur Road', pinCode: '226020' },
      { name: 'Patrakarpuram',         pinCode: '226010' },
      { name: 'Naubasta',              pinCode: '226018' },
      { name: 'Khurram Nagar',         pinCode: '226022' },
      { name: 'Munshi Pulia',          pinCode: '226020' },
      { name: 'Vibhuti Khand',         pinCode: '226010' },
      { name: 'Viram Khand',           pinCode: '226010' },
      { name: 'Nirala Nagar',          pinCode: '226020' },
      { name: 'Kalyanpur',             pinCode: '226022' },
      { name: 'New Hyderabad',         pinCode: '226022' },
      { name: 'Daliganj',              pinCode: '226005' },
      { name: 'Arjunganj',             pinCode: '226008' },
      { name: 'Jankipuram Extension',  pinCode: '226021' },
      { name: 'Sanjay Gandhi Puram',   pinCode: '226016' },
      { name: 'Patel Nagar',           pinCode: '226018' },
      { name: 'Ram Nagar',             pinCode: '226017' },
      { name: 'Gole Market',           pinCode: '226001' },
      { name: 'Niralanagar',           pinCode: '226020' },
      { name: 'Cantonment',            pinCode: '226002' },
      { name: 'Dilkusha',              pinCode: '226002' },
      { name: 'Talkatora',             pinCode: '226011' },
    ],
  },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const BLOG_TOPICS: Array<{
  slug: string;
  title: string;
  category: string;
  readingMinutes: number;
  excerpt: string;
  image: string;
  content?: string;
}> = [
  {
    slug: 'how-often-should-you-service-your-ac',
    title: 'How Often Should You Service Your AC in Lucknow? Seasonal Schedule Explained',
    category: 'Maintenance Guides',
    readingMinutes: 5,
    excerpt: 'Lucknow\'s extreme summer heat and post-monsoon humidity make bi-annual AC servicing essential. Here\'s the right schedule to protect your compressor and cut electricity bills.',
    image: '/images/service-deep-cleaning.jpg',
    content: `## How Often Should You Service Your AC in Lucknow?

Lucknow's climate is particularly hard on air conditioners. Temperatures routinely cross 44°C in May–June, and the post-monsoon period (September–October) adds high humidity that promotes mold growth inside the indoor unit. This makes servicing frequency a genuinely important question — not a sales pitch.

### The Short Answer: Twice a Year

For residential split and window ACs in Lucknow, bi-annual servicing is the standard recommendation:

1. **Pre-summer service (March–April)**: Before peak load season. This clears the evaporator coil of winter dust, flushes the drain line before monsoon flooding risk, and ensures the compressor is running at the correct refrigerant pressure.
2. **Post-monsoon service (October–November)**: After 4+ months of continuous operation. The blower wheel accumulates biofilm during humid months; leaving it dirty over winter causes foul odors the following season.

### What Happens When You Skip Servicing

- **Clogged evaporator fins** reduce airflow by 20–40%, forcing the compressor to work harder. This translates to 15–25% higher electricity bills.
- **Blocked drain pipes** cause indoor water dripping — a common complaint during July–August in Lucknow.
- **Dirty condenser coils** (outdoor unit) raise discharge temperatures and can trip the compressor thermal overload protector on hot days.
- **Mold and bacteria** in the indoor unit circulate through the room air. This matters especially in homes with young children or allergy-prone residents.

### What a Proper Service Includes

A genuine AC service is not just a filter wash. A thorough service by a qualified technician should cover:

| Step | Purpose |
|---|---|
| Air filter and louver cleaning | Restore unrestricted airflow |
| Evaporator coil foam wash | Remove mold and dust from fins |
| Blower wheel sanitization | Eliminate biofilm and odor sources |
| Condensate drain flush | Prevent indoor water leakage |
| Outdoor condenser coil wash | Maintain heat rejection efficiency |
| Refrigerant pressure check | Confirm no silent leak |
| Electrical connections tighten | Prevent loose contact faults |

### Foam-Jet Deep Cleaning vs Standard Service

If your AC has not been serviced for over 12 months or is emitting musty odors, a standard service may not be sufficient. A **foam-jet deep cleaning** uses a waterproof jacket and high-pressure hydro-jet to reach deep into the cross-flow blower blades — areas a standard brush service cannot clean. Starting at ₹699 per unit.

### Signs Your AC Needs Servicing Now

Don't wait for the scheduled cycle if you notice: reduced airflow from the vents, musty or sour smell when the AC starts, water dripping from the indoor unit, or a noticeable rise in your monthly electricity bill.

Call **AirZento** on +91-9876543210 to schedule a service visit across Gomti Nagar, Indira Nagar, Hazratganj, Aliganj, and all major Lucknow localities.`,
  },
  {
    slug: 'split-ac-vs-window-ac',
    title: 'Split AC vs Window AC: Cooling Efficiency, Noise & Installation Cost',
    category: 'Buying & Installation',
    readingMinutes: 6,
    excerpt: 'An objective engineering comparison of split and window air conditioners covering room layout, energy star ratings, and serviceability.',
    image: '/images/service-ac-installation.jpg',
  },
  {
    slug: 'signs-your-ac-needs-repair',
    title: '7 Signs Your AC Needs Immediate Repair — Lucknow Tech Guide',
    category: 'Troubleshooting',
    readingMinutes: 4,
    excerpt: 'From ice on copper lines to tripping MCBs, Lucknow technicians explain the 7 critical AC warning signs that need a professional before they cause compressor damage.',
    image: '/images/hero-ac-technician.jpg',
    content: `## 7 Signs Your AC Needs Immediate Repair in Lucknow

Lucknow's peak summer (April–June) is when AC faults go from inconvenient to expensive. A compressor replacement can cost ₹8,000–₹18,000, while catching a fault early often costs ₹349–₹1,500. Here are the 7 signs that mean you need a technician today — not next week.

### 1. Warm Air Despite the AC Running

If the AC is running but only blowing warm or mildly cool air, the most likely causes are:
- **Low refrigerant pressure** from a copper line or valve leak
- **Dirty evaporator coil** severely restricting heat exchange
- **Faulty run capacitor** reducing compressor speed

A simple suction pressure reading takes 10 minutes and identifies the root cause.

### 2. Ice Forming on the Copper Lines or Indoor Unit

Ice on the suction line or indoor unit indicates the evaporator is operating below the dew point — caused by very low refrigerant (from a leak), a heavily clogged filter, or a frozen drain blocking airflow. Running the AC in this state causes liquid refrigerant to return to the compressor, potentially damaging the valves.

**Action**: Switch to fan-only mode, let ice melt for 30–60 minutes, then call a technician. Do not restart cooling mode until the fault is diagnosed.

### 3. Water Dripping from the Indoor Unit

Indoor water dripping is common in Lucknow during the monsoon months (July–August). The usual cause is a blocked condensate drain pipe due to algae or dust. It can also indicate a cracked drain tray or a frozen coil melting faster than the drain can carry.

A pressurized drain flush takes 15 minutes and usually resolves it completely.

### 4. MCB Tripping or Frequent Electrical Faults

If your AC trips the MCB (miniature circuit breaker) repeatedly, it indicates an electrical fault: a shorted capacitor, compressor drawing excess current, or loose wiring causing ground fault. Continuing to reset and restart without fixing the root cause risks PCB and compressor damage.

### 5. Grinding, Rattling, or Clicking Sounds

New sounds from your AC are always a warning:
- **Grinding**: Fan motor bearing wear (indoor or outdoor unit)
- **Rattling**: Loose sheet metal, fan blade, or debris in the blower
- **Clicking at startup**: Stuck relay or capacitor not firing

None of these are "normal aging" sounds — they all worsen quickly.

### 6. Foul or Musty Smell When AC Starts

A musty smell means mold or bacteria growth in the evaporator or blower. In Lucknow's humid monsoon months, moisture trapped in a dirty blower wheel becomes a breeding ground. This is a health concern, not just a maintenance issue.

A foam-jet deep cleaning (₹699) eliminates the source, not just the symptom.

### 7. AC Running Non-Stop Without Reaching Set Temperature

An AC that runs continuously without reaching your thermostat setting — say 25°C — has a reduced cooling capacity. This is typically caused by: low refrigerant, heavily fouled evaporator or condenser, oversized space (wrong tonnage), or a compressor losing compression efficiency.

If left running, it increases electricity consumption by 30–50% while delivering less than half the expected cooling.

---

**Get a free diagnostic estimate**: Call AirZento at +91-9876543210 for same-day technician dispatch across Gomti Nagar, Indira Nagar, Hazratganj, Aliganj, Jankipuram, Mahanagar, and all Lucknow localities.`,
  },
  {
    slug: 'how-ac-gas-refilling-works',
    title: 'How AC Gas Refilling Works: Nitrogen Testing, Vacuuming & R32 Charging',
    category: 'Technical Guides',
    readingMinutes: 6,
    excerpt: 'Why refrigerant never gets consumed during normal operation—and the exact 4-step leak-repair and digital charging workflow technicians must follow.',
    image: '/images/service-deep-cleaning.jpg',
  },
  {
    slug: 'common-ac-cooling-problems',
    title: 'Common AC Cooling Problems and Practical Diagnostic Checks',
    category: 'Troubleshooting',
    readingMinutes: 5,
    excerpt: 'Understand the root causes behind low cooling: clogged evaporator fins, weak run capacitors, blocked condenser airflow, and low refrigerant.',
    image: '/images/hero-ac-technician.jpg',
  },
  {
    slug: 'ac-installation-checklist',
    title: 'The Complete AC Installation Checklist for Split & Inverter Units',
    category: 'Buying & Installation',
    readingMinutes: 5,
    excerpt: 'Verify copper pipe wall thickness, drainage gradient, vacuuming time, and dedicated stabilizer sizing before signing off an installation.',
    image: '/images/service-ac-installation.jpg',
  },
  {
    slug: 'inverter-ac-maintenance',
    title: 'Inverter AC Maintenance: Protecting BLDC Compressors & Outdoor PCBs',
    category: 'Maintenance Guides',
    readingMinutes: 5,
    excerpt: 'Inverter ACs deliver high efficiency when protected from voltage spikes and condenser dust buildup. Here is how to maintain them properly.',
    image: '/images/service-deep-cleaning.jpg',
  },
  {
    slug: 'how-to-reduce-electricity-consumption',
    title: 'How to Reduce AC Electricity Consumption Without Losing Comfort',
    category: 'Energy Efficiency',
    readingMinutes: 4,
    excerpt: 'Setpoints at 24°C–25°C, monthly mesh filter rinses, shaded outdoor units, and proper door sealing cut peak summer kWh usage.',
    image: '/images/commercial-hvac-system.jpg',
  },
  {
    slug: 'ac-maintenance-before-summer',
    title: 'Pre-Summer AC Maintenance: 8-Point Readiness Audit',
    category: 'Maintenance Guides',
    readingMinutes: 4,
    excerpt: 'Prepare your home or office HVAC system before peak temperatures arrive with coil sanitization, drain flushing, and capacitor checks.',
    image: '/images/service-deep-cleaning.jpg',
  },
  {
    slug: 'when-should-you-replace-your-ac',
    title: 'Repair vs Replace: When Should You Upgrade an Aging Air Conditioner?',
    category: 'Buying & Installation',
    readingMinutes: 5,
    excerpt: 'Use the 50% repair-cost rule, compressor age, R22 phase-out considerations, and ISEER efficiency gains to make a sound replacement decision.',
    image: '/images/commercial-hvac-system.jpg',
  },
];


type CityTpl = {
  slug: string;
  pageType: SeoPageRecord['pageType'];
  h1: string;
  serviceSlug: string;
  citySlug: string;
  brandSlug?: string;
  localitySlug?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  relatedKeywords?: string[];
  searchIntent?: SearchIntent;
  localHighlights?: string;
};

function buildCitySeoTemplates(company: CompanyRecord): CityTpl[] {
  const city = company.city;
  const cSlug = slugify(city);
  const cityData = CITIES_BASE.find((c) => c.city === city);
  const localities = cityData?.localities ?? [];
  const tpls: CityTpl[] = [];

  // ── Core city+service pages ──────────────────────────────────────────
  tpls.push(
    {
      slug: `air-condition-service-center-${cSlug}`,
      pageType: 'city_service',
      h1: `Air Conditioner Service Center in ${city}`,
      serviceSlug: 'ac-general-servicing',
      citySlug: cSlug,
      primaryKeyword: `AC servicing in ${city}`,
      secondaryKeywords: ['AC service near me', 'Air conditioner service near me', 'AC servicing near me'],
      relatedKeywords: [`AC seasonal checkup ${city}`, `Split AC servicing ${city}`],
      searchIntent: 'local_service',
    },
    {
      slug: `ac-repair-service-center-${cSlug}`,
      pageType: 'city_service',
      h1: `AC Repair Service Center in ${city}`,
      serviceSlug: 'ac-repair',
      citySlug: cSlug,
      primaryKeyword: `AC repair in ${city}`,
      secondaryKeywords: ['AC repair near me', 'Air conditioner repair near me', `Air conditioner repair in ${city}`, 'AC repair service near me'],
      relatedKeywords: [`Inverter AC repair ${city}`, `Window AC repair ${city}`],
      searchIntent: 'local_repair',
    },
    {
      slug: `ac-installation-service-center-${cSlug}`,
      pageType: 'city_service',
      h1: `AC Installation Service Center in ${city}`,
      serviceSlug: 'ac-installation',
      citySlug: cSlug,
      primaryKeyword: `AC installation in ${city}`,
      secondaryKeywords: ['AC installation near me', `AC installation and uninstallation in ${city}`],
      relatedKeywords: [`Split AC mounting ${city}`, `Copper piping installation ${city}`],
      searchIntent: 'installation',
    },
    {
      slug: `ac-uninstallation-service-center-${cSlug}`,
      pageType: 'city_service',
      h1: `AC Uninstallation Service Center in ${city}`,
      serviceSlug: 'ac-uninstallation',
      citySlug: cSlug,
      primaryKeyword: `AC uninstallation service near me`,
      secondaryKeywords: [`AC installation and uninstallation in ${city}`, `AC dismantling service ${city}`],
      relatedKeywords: [`AC shifting gas pump down ${city}`, `Split AC removal ${city}`],
      searchIntent: 'installation',
    },
    {
      slug: `ac-gas-filling-service-center-${cSlug}`,
      pageType: 'city_service',
      h1: `AC Gas Filling Service Center in ${city}`,
      serviceSlug: 'ac-gas-filling',
      citySlug: cSlug,
      primaryKeyword: `AC gas refilling in ${city}`,
      secondaryKeywords: ['AC gas filling near me', 'AC gas charging service near me'],
      relatedKeywords: [`R32 refrigerant refill ${city}`, `R410A AC gas charging ${city}`],
      searchIntent: 'gas_filling',
    },
    {
      slug: `ac-maintenance-service-center-${cSlug}`,
      pageType: 'city_service',
      h1: `AC Maintenance Service Center in ${city}`,
      serviceSlug: 'ac-maintenance',
      citySlug: cSlug,
      primaryKeyword: `AC maintenance service in ${city}`,
      secondaryKeywords: [`AC preventive checkup ${city}`, `Annual AC maintenance ${city}`],
      relatedKeywords: [`Home & office AC AMC ${city}`, `Seasonal AC tune up ${city}`],
      searchIntent: 'local_service',
    },
    {
      slug: `ac-cleaning-service-center-${cSlug}`,
      pageType: 'city_service',
      h1: `AC Cleaning Service Center in ${city}`,
      serviceSlug: 'ac-deep-cleaning',
      citySlug: cSlug,
      primaryKeyword: `AC cleaning service near me`,
      secondaryKeywords: [`Foam jet AC cleaning ${city}`, `AC deep cleaning service in ${city}`],
      relatedKeywords: [`Split AC coil wash ${city}`, `AC blower sanitization ${city}`],
      searchIntent: 'local_service',
    },
  );

  // ── Brand+city repair pages (top 8 brands + extras) ─────────────────
  const brandMeta: Array<{
    slug: string;
    name: string;
    extras?: Array<{ svc: string; word: string; pkw: string; intent: SearchIntent }>;
  }> = [
    {
      slug: 'daikin', name: 'Daikin',
      extras: [
        { svc: 'ac-installation', word: 'Installation', pkw: `Daikin AC installation ${city}`, intent: 'installation' },
        { svc: 'ac-general-servicing', word: 'Service', pkw: `Daikin AC service in ${city}`, intent: 'brand_service' },
      ],
    },
    { slug: 'voltas', name: 'Voltas' },
    {
      slug: 'lg', name: 'LG',
      extras: [
        { svc: 'ac-installation', word: 'Installation', pkw: `LG AC installation ${city}`, intent: 'installation' },
      ],
    },
    { slug: 'samsung', name: 'Samsung' },
    { slug: 'blue-star', name: 'Blue Star' },
    { slug: 'hitachi', name: 'Hitachi' },
    { slug: 'carrier', name: 'Carrier' },
    { slug: 'panasonic', name: 'Panasonic' },
  ];

  for (const brand of brandMeta) {
    tpls.push({
      slug: `${brand.slug}-ac-repair-service-center-${cSlug}`,
      pageType: 'brand_service_city',
      h1: `${brand.name} AC Repair Service Center in ${city}`,
      serviceSlug: 'ac-repair',
      citySlug: cSlug,
      brandSlug: brand.slug,
      primaryKeyword: `${brand.name} AC repair in ${city}`,
      secondaryKeywords: [`${brand.name} AC service in ${city}`, `${brand.name} inverter AC repair ${city}`],
      relatedKeywords: [`${brand.name} AC gas charging ${city}`],
      searchIntent: 'brand_service',
    });
    for (const extra of brand.extras ?? []) {
      tpls.push({
        slug: `${brand.slug}-ac-${slugify(extra.word)}-service-center-${cSlug}`,
        pageType: 'brand_service_city',
        h1: `${brand.name} AC ${extra.word} Service Center in ${city}`,
        serviceSlug: extra.svc,
        citySlug: cSlug,
        brandSlug: brand.slug,
        primaryKeyword: extra.pkw,
        secondaryKeywords: [`${brand.name} split AC ${extra.word.toLowerCase()} ${city}`],
        relatedKeywords: [],
        searchIntent: extra.intent,
      });
    }
  }

  // ── Locality pages (repair + installation per locality) ─────────────
  for (const locality of localities) {
    const lSlug = slugify(locality.name);
    tpls.push(
      {
        slug: `ac-repair-service-center-${lSlug}-${cSlug}`,
        pageType: 'locality_service',
        h1: `AC Repair Service Center in ${locality.name}, ${city}`,
        serviceSlug: 'ac-repair',
        citySlug: cSlug,
        localitySlug: lSlug,
        primaryKeyword: `AC repair in ${locality.name} ${city}`,
        secondaryKeywords: [`AC service ${locality.name}`, `${locality.name} AC technician`],
        relatedKeywords: [`Split AC repair ${locality.name}`, `Inverter AC service ${locality.name}`],
        searchIntent: 'local_repair',
      },
      {
        slug: `ac-installation-service-center-${lSlug}-${cSlug}`,
        pageType: 'locality_service',
        h1: `AC Installation Service Center in ${locality.name}, ${city}`,
        serviceSlug: 'ac-installation',
        citySlug: cSlug,
        localitySlug: lSlug,
        primaryKeyword: `AC installation ${locality.name} ${city}`,
        secondaryKeywords: [`Split AC mounting ${locality.name}`],
        relatedKeywords: [`AC uninstallation ${locality.name}`],
        searchIntent: 'installation',
      },
    );
  }

  // ── Brand × locality repair pages (top 5 brands × top 7 localities) ─
  // These long-tail pages capture high-intent "<Brand> AC repair in <Locality>" queries.
  const topBrandSlugs = ['voltas', 'daikin', 'lg', 'samsung', 'hitachi'];
  const topLocalities = localities.slice(0, 7);
  for (const brand of brandMeta.filter((b) => topBrandSlugs.includes(b.slug))) {
    for (const locality of topLocalities) {
      const lSlug = slugify(locality.name);
      tpls.push({
        slug: `${brand.slug}-ac-repair-service-center-${lSlug}-${cSlug}`,
        pageType: 'brand_locality',
        h1: `${brand.name} AC Repair Service Center in ${locality.name}, ${city}`,
        serviceSlug: 'ac-repair',
        citySlug: cSlug,
        brandSlug: brand.slug,
        localitySlug: lSlug,
        primaryKeyword: `${brand.name} AC repair ${locality.name} ${city}`,
        secondaryKeywords: [
          `${brand.name} AC service ${locality.name}`,
          `${brand.name} split AC repair near ${locality.name}`,
        ],
        relatedKeywords: [
          `${brand.name} inverter AC repair ${locality.name}`,
          `${brand.name} AC technician ${locality.name}`,
        ],
        searchIntent: 'brand_service',
      });
    }
  }

  return tpls;
}

export function buildInitialDataset(): PlatformDataset {
  const acTypes: AcTypeRecord[] = [];
  const services: ServiceRecord[] = [];
  const brands: BrandRecord[] = [];
  const locations: LocationRecord[] = [];
  const localities: LocalityRecord[] = [];
  const pages: SeoPageRecord[] = [];
  const seoKeywords: SeoKeywordRecord[] = [];
  const faqs: FaqRecord[] = [];
  const testimonials: TestimonialRecord[] = [];
  const blogPosts: BlogPostRecord[] = [];
  const notificationTemplates: NotificationTemplateRecord[] = [];

  for (const company of SEED_COMPANIES) {
    // 1. AC Types
    for (const t of AC_TYPES_BASE) {
      acTypes.push({
        id: mkid(`${company.id}:type:${t.slug}`),
        companyId: company.id,
        name: t.name,
        slug: t.slug,
        category: t.category,
        description: t.description,
        isActive: true,
      });
    }

    // 2. Services
    SERVICES_BASE.forEach((s, idx) => {
      services.push({
        id: mkid(`${company.id}:svc:${s.slug}`),
        companyId: company.id,
        name: s.name,
        slug: s.slug,
        shortDescription: s.shortDescription,
        fullDescription: s.fullDescription,
        startingPriceInr: s.startingPriceInr,
        estimatedDuration: s.estimatedDuration,
        warrantyText: s.warrantyText,
        category: s.category,
        imageUrl: s.imageUrl,
        checklist: s.checklist,
        isPublished: true,
        sortOrder: idx + 1,
      });
    });

    // 3. Brands (all 19)
    for (const brandName of BRANDS_BASE) {
      const bSlug = slugify(brandName);
      brands.push({
        id: mkid(`${company.id}:brand:${bSlug}`),
        companyId: company.id,
        name: brandName,
        slug: bSlug,
        logoUrl: '',
        description: `Independent multi-brand service, repair, PCB diagnostics, gas refilling, and installation support for ${brandName} Split, Window, Inverter, and Commercial ACs.`,
        supportedAcTypes: ['Split AC', 'Inverter AC', 'Window AC', 'Cassette AC'],
        commonProblems: [
          `${brandName} AC low cooling or warm air`,
          `${brandName} inverter outdoor PCB error codes`,
          `${brandName} indoor unit water leakage`,
          `${brandName} refrigerant pressure drop & frost on coil`,
        ],
        officialAuthorized: false,
        isPublished: true,
      });
    }

    // 4. Locations & Localities
    for (const loc of CITIES_BASE) {
      const lSlug = slugify(loc.city);
      const locId = mkid(`${company.id}:loc:${lSlug}`);
      locations.push({
        id: locId,
        companyId: company.id,
        name: loc.city,
        slug: lSlug,
        city: loc.city,
        state: loc.state,
        country: 'India',
        pinCode: loc.pinCode,
        latitude: loc.lat,
        longitude: loc.lng,
        localAddress: loc.city === company.city ? company.address : '',
        description: `${company.name} provides doorstep AC repair, installation, foam-jet deep cleaning, and refrigerant refilling across ${loc.city}, ${loc.state}.`,
        serviceCoverage: loc.coverage,
        isServiceAvailable: true,
        isPublished: true,
      });

      for (const area of loc.localities) {
        const areaSlug = slugify(area.name);
        localities.push({
          id: mkid(`${company.id}:area:${lSlug}:${areaSlug}`),
          companyId: company.id,
          locationId: locId,
          name: area.name,
          slug: areaSlug,
          pinCode: area.pinCode,
          description: `Same-day technician dispatch for AC repair, deep servicing, and split AC installation in ${area.name}, ${loc.city} (${area.pinCode}).`,
          isPublished: true,
        });
      }
    }

    // 5. Flat SEO Landing Pages — dynamically generated for each company's primary city
    const citySeoTemplates = buildCitySeoTemplates(company);

    for (const tpl of citySeoTemplates) {
      const cityLabel = tpl.citySlug.charAt(0).toUpperCase() + tpl.citySlug.slice(1);
      const brandObj = tpl.brandSlug
        ? brands.find((b) => b.companyId === company.id && b.slug === tpl.brandSlug)
        : undefined;
      const svcObj = services.find((s) => s.companyId === company.id && s.slug === tpl.serviceSlug);
      const locObj = locations.find((l) => l.companyId === company.id && l.slug === tpl.citySlug);
      const areaObj = tpl.localitySlug
        ? localities.find((a) => a.companyId === company.id && a.slug === tpl.localitySlug)
        : undefined;

      const generatedCopy = buildDynamicPageContent({
        company,
        service: svcObj,
        brand: brandObj,
        location: locObj,
        locality: areaObj,
        h1: tpl.h1,
      });

      const bodyWithHighlights = tpl.localHighlights
        ? `${generatedCopy.bodyMarkdown}\n\n### Neighbourhood Landmarks & Routes\n${tpl.localHighlights}`
        : generatedCopy.bodyMarkdown;

      const pageId = mkid(`${company.id}:page:${tpl.slug}`);
      const primaryKw = tpl.primaryKeyword || tpl.slug.replace(/-/g, ' ');
      const secondaryKws = tpl.secondaryKeywords || [
        `${cityLabel} AC repair`,
        `${svcObj?.name || 'AC Service'} ${cityLabel}`,
        brandObj ? `${brandObj.name} AC service ${cityLabel}` : `AC technician ${cityLabel}`,
      ];
      const relatedKws = tpl.relatedKeywords || [];
      const intent: SearchIntent =
        tpl.searchIntent ||
        inferSearchIntent({
          serviceSlug: tpl.serviceSlug,
          brandSlug: tpl.brandSlug,
          pageType: tpl.pageType,
        });

      pages.push({
        id: pageId,
        companyId: company.id,
        slug: tpl.slug,
        pageType: tpl.pageType,
        title: `${tpl.h1} | ${company.name}`,
        h1: tpl.h1,
        summary: generatedCopy.summary,
        bodyMarkdown: bodyWithHighlights,
        brandId: brandObj?.id || null,
        serviceId: svcObj?.id || null,
        locationId: locObj?.id || null,
        localityId: areaObj?.id || null,
        aeoAnswers: generatedCopy.aeoAnswers,
        status: 'published',
        noindex: false,
        revisionNumber: 1,
        seoTitle: generatedCopy.seoTitle,
        metaDescription: generatedCopy.metaDescription,
        focusKeyword: primaryKw,
        secondaryKeywords: secondaryKws,
        relatedKeywords: relatedKws,
        searchIntent: intent,
        canonicalUrl: `/${tpl.slug}/`,
        ogTitle: `${tpl.h1} | ${company.name}`,
        ogDescription: generatedCopy.summary,
        ogImage: svcObj?.imageUrl || '/images/hero-ac-technician.jpg',
        robotsDirective: 'index, follow',
        schemaTypes: ['Organization', 'HVACBusiness', 'Service', 'BreadcrumbList', 'FAQPage'],
        createdAt: daysAgoIso(45),
        updatedAt: daysAgoIso(2),
      });

      // Seed structured seo_keywords entries (1 primary + secondary + related per page)
      const kwCreatedAt = daysAgoIso(30);
      seoKeywords.push({
        id: mkid(`${company.id}:kw:p:${tpl.slug}`),
        companyId: company.id,
        keyword: primaryKw,
        keywordType: 'primary',
        isPrimary: true,
        searchIntent: intent,
        serviceId: svcObj?.id || null,
        locationId: locObj?.id || null,
        localityId: areaObj?.id || null,
        brandId: brandObj?.id || null,
        pageId,
        notes: 'Primary page focus keyword',
        createdAt: kwCreatedAt,
        updatedAt: kwCreatedAt,
      });

      secondaryKws.forEach((sec, sIdx) => {
        seoKeywords.push({
          id: mkid(`${company.id}:kw:s:${tpl.slug}:${sIdx}`),
          companyId: company.id,
          keyword: sec,
          keywordType: 'secondary',
          isPrimary: false,
          searchIntent: intent,
          serviceId: svcObj?.id || null,
          locationId: locObj?.id || null,
          localityId: areaObj?.id || null,
          brandId: brandObj?.id || null,
          pageId,
          notes: '',
          createdAt: kwCreatedAt,
          updatedAt: kwCreatedAt,
        });
      });

      relatedKws.forEach((rel, rIdx) => {
        seoKeywords.push({
          id: mkid(`${company.id}:kw:r:${tpl.slug}:${rIdx}`),
          companyId: company.id,
          keyword: rel,
          keywordType: 'related',
          isPrimary: false,
          searchIntent: intent,
          serviceId: svcObj?.id || null,
          locationId: locObj?.id || null,
          localityId: areaObj?.id || null,
          brandId: brandObj?.id || null,
          pageId,
          notes: '',
          createdAt: kwCreatedAt,
          updatedAt: kwCreatedAt,
        });
      });
    }

    // 6. FAQs
    const companyFaqs = [
      {
        category: 'Pricing & Warranty',
        question: 'Do you provide an estimate before starting AC repair work?',
        answer: 'Yes. Our technician performs a physical diagnostic check first and shares a clear itemized estimate before replacing any part or refilling refrigerant.',
      },
      {
        category: 'Gas Refilling',
        question: 'Why does an AC lose cooling gas and need refilling?',
        answer: 'Air conditioners operate in a sealed loop and do not consume refrigerant. Gas depletion indicates a flare joint, valve, or copper coil leak that we locate with nitrogen pressure testing before recharging.',
      },
      {
        category: 'Servicing',
        question: 'What is included in foam-jet AC deep cleaning?',
        answer: 'Foam-jet deep cleaning includes a waterproof jacket guard, alkaline coil foam treatment, high-pressure jet wash of evaporator fins and cross-flow blower, drain line flush, and outdoor condenser wash.',
      },
      {
        category: 'Brands',
        question: 'Are you an official brand service center?',
        answer: `${company.name} operates as an independent multi-brand AC repair and HVAC maintenance company supporting 19+ residential and commercial AC brands.`,
      },
      {
        category: 'Booking',
        question: 'How can I book or reschedule an AC technician visit?',
        answer: `You can submit our online booking form, call ${company.primaryPhone}, or message us on WhatsApp for same-day and next-day time slots.`,
      },
      {
        category: 'Pricing & Warranty',
        question: 'What is the starting price for AC repair in Lucknow?',
        answer: `AC repair starts at ₹349 for a standard fault diagnosis and fix. The technician will share a written cost breakdown before proceeding. Call ${company.primaryPhone} to confirm current rates.`,
      },
      {
        category: 'Servicing',
        question: 'How often should I service my AC in Lucknow?',
        answer: 'In Lucknow\'s climate, a bi-annual service schedule is recommended — once before summer (March–April) and once after the monsoon season (October). This prevents dust and mold buildup in the evaporator, keeps the drain line clear, and lowers power consumption.',
      },
      {
        category: 'Technical',
        question: 'Why is my AC running but not cooling properly?',
        answer: 'The most common causes of poor AC cooling are: clogged air filter or evaporator fins blocking airflow, low refrigerant pressure from a leak, weak run capacitor reducing compressor speed, or a dirty condenser coil outdoors. A technician can diagnose the exact cause in 20–30 minutes.',
      },
      {
        category: 'Technical',
        question: 'What causes an AC to drip water from the indoor unit?',
        answer: 'Indoor water dripping is usually caused by a blocked drain pipe (most common), a cracked condensate tray, frozen evaporator coils due to low refrigerant or clogged filter, or improper drain gradient. We clear the blockage with pressurized flushing and check drain slope.',
      },
      {
        category: 'Installation',
        question: 'What is the difference between a 1-ton and 1.5-ton AC — which one do I need?',
        answer: 'As a rule of thumb, a 1-ton AC is sufficient for rooms up to 100–120 sq ft, while a 1.5-ton unit suits 150–180 sq ft. Actual selection depends on ceiling height, sun exposure, and occupancy. Our technicians can advise on the right capacity before installation.',
      },
      {
        category: 'Gas Refilling',
        question: 'What type of refrigerant does my AC use — R32, R410A, or R22?',
        answer: 'Most ACs manufactured after 2016 use R32 (single-component, eco-friendly) or R410A (blend, higher pressure). Older units from before 2010 often use R22. The refrigerant type is printed on a sticker on the outdoor unit. Using the wrong refrigerant causes compressor damage.',
      },
      {
        category: 'Commercial',
        question: 'Do you service commercial ACs like cassette units and VRF systems?',
        answer: `Yes. ${company.name} services cassette, ductable, tower, and VRF/VRV commercial AC systems for offices, clinics, hotels, and retail. We offer Annual Maintenance Contracts (AMC) with priority dispatch and scheduled servicing.`,
      },
      {
        category: 'Pricing & Warranty',
        question: 'Is there a warranty on AC repair and service work?',
        answer: 'Yes. All repair work carries a 30-day workmanship warranty. Gas refilling comes with a 90-day refrigerant seal warranty. PCB and compressor repairs carry 90-day warranties. Warranty covers the same fault only — not new or unrelated issues.',
      },
      {
        category: 'Technical',
        question: 'What does an AC PCB repair involve and when is it needed?',
        answer: 'An AC PCB (printed circuit board) repair involves component-level testing of IPM modules, SMPS transformers, communication relays, and bridge rectifiers. It is needed when the AC shows error codes on the display, fails to start, or trips frequently without a compressor or fan motor fault.',
      },
      {
        category: 'Installation',
        question: 'What is copper pipe vacuuming during AC installation and why does it matter?',
        answer: 'Vacuuming (also called evacuation) uses a vacuum pump to remove all moisture and air from the copper refrigerant lines before the refrigerant is released. Skipping this step leaves moisture in the system which reacts with refrigerant to form acid, corroding the compressor from inside.',
      },
      {
        category: 'Booking',
        question: 'What areas of Lucknow do you cover for AC repair?',
        answer: `${company.name} covers all major localities in Lucknow including Gomti Nagar, Indira Nagar, Aliganj, Hazratganj, Jankipuram, Mahanagar, Alambagh, Rajajipuram, Vikas Nagar, and Ashiyana. Same-day service is available for most areas.`,
      },
      {
        category: 'Commercial',
        question: 'What is an AC Annual Maintenance Contract (AMC) and what does it include?',
        answer: 'An AMC is a yearly service agreement that includes 2–4 scheduled preventive servicing visits, priority breakdown dispatch with a 4-hour SLA, free inspection calls, and transparent parts billing. AMCs reduce emergency repair costs and extend equipment life.',
      },
      {
        category: 'Technical',
        question: 'How do I know if my AC compressor needs replacement?',
        answer: 'Signs of a failing compressor include: AC not cooling despite correct gas pressure, loud knocking or grinding sounds from the outdoor unit, compressor tripping on the MCB, megameter readings below 20 MΩ, or compressor winding resistance out of spec. We confirm with a megameter and clamp meter before recommending a swap.',
      },
      {
        category: 'Pricing & Warranty',
        question: 'Are there any hidden charges in your AC service?',
        answer: `No. ${company.name} shares a written estimate after physical diagnosis — you approve before work begins. The estimate includes labour, gas, and parts separately. Inspection charges are ₹149 and waived when you proceed with the service.`,
      },
    ];
    companyFaqs.forEach((f, idx) => {
      faqs.push({
        id: mkid(`${company.id}:faq:${idx + 1}`),
        companyId: company.id,
        category: f.category,
        question: f.question,
        answer: f.answer,
        brandId: null,
        serviceId: null,
        isPublished: true,
        sortOrder: idx + 1,
      });
    });

    // 7. Verified Customer Testimonials
    const companyTestimonials = [
      {
        customerName: 'Raghavendra Mishra',
        customerRole: 'Homeowner',
        city: company.city,
        serviceName: 'AC Deep Cleaning',
        rating: 5,
        quote: `Booked foam-jet cleaning for two 1.5 Ton inverter splits. The technician used a protective shroud, cleared a choked drain line, and restored cooling airflow immediately.`,
      },
      {
        customerName: 'Priya Deshmukh',
        customerRole: 'Clinic Administrator',
        city: company.city,
        serviceName: 'Commercial AC Servicing',
        rating: 5,
        quote: `We moved our dental clinic cassette units to an annual maintenance plan. Scheduled visits arrive on time and provide clear coil and amp-draw notes.`,
      },
      {
        customerName: 'Ankur Verma',
        customerRole: 'Apartment Resident',
        city: company.city,
        serviceName: 'AC Gas Refilling',
        rating: 5,
        quote: `Previous technicians only topped up gas every summer. This team pressurized with nitrogen, fixed the outdoor flare leak, pulled a vacuum, and weighed in R32 properly.`,
      },
    ];
    companyTestimonials.forEach((t, idx) => {
      testimonials.push({
        id: mkid(`${company.id}:rev:${idx + 1}`),
        companyId: company.id,
        customerName: t.customerName,
        customerRole: t.customerRole,
        city: t.city,
        serviceName: t.serviceName,
        rating: t.rating,
        quote: t.quote,
        isVerified: true,
        isPublished: true,
        createdAt: daysAgoIso(12 + idx * 5),
      });
    });

    // 8. Blog Posts (all 10 topics)
    BLOG_TOPICS.forEach((b, idx) => {
      blogPosts.push({
        id: mkid(`${company.id}:blog:${idx + 1}`),
        companyId: company.id,
        slug: b.slug,
        title: b.title,
        excerpt: b.excerpt,
        contentMarkdown: b.content
          ? b.content
              .replace(/\+91-9876543210/g, company.primaryPhone)
              .replace(/AirZento/g, company.name)
          : `## ${b.title}\n\n${b.excerpt}\n\n### Practical Engineering Summary\nRegular preventive inspections keep evaporator heat exchange clean, reduce compressor discharge temperatures, and avoid sudden mid-season failures.\n\n### Key Inspection Steps\n1. Measure return-air vs supply-air temperature split (target 8°C–11°C delta).\n2. Verify condensate drain pitch and clear algae accumulation.\n3. Check outdoor fan motor bearings, electrical lugs, and compressor amperage.\n4. Confirm R32/R410A standing and suction pressures match ambient load.\n\nNeed an on-site check in ${company.city}? Call **${company.primaryPhone}** or schedule a technician visit online.`,
        authorName: 'Siddharth Kulkarni',
        reviewerName: 'Lead HVAC Engineer, Technical Desk',
        category: b.category,
        tags: ['AC Maintenance', 'HVAC Guide', b.category],
        featuredImage: b.image,
        readingMinutes: b.readingMinutes,
        seoTitle: `${b.title} | ${company.name}`,
        metaDescription: b.excerpt,
        status: 'published',
        publishedAt: daysAgoIso(3 + idx * 4),
        updatedAt: daysAgoIso(1 + idx),
      });
    });

    // 9. Notification Templates
    notificationTemplates.push(
      {
        id: mkid(`${company.id}:tpl:new-lead`),
        companyId: company.id,
        eventKey: 'new_lead',
        subject: `[{{companyName}}] New Service Inquiry {{leadCode}} — {{city}}`,
        bodyTemplate: `Customer: {{customerName}}\nPhone: {{phone}}\nService: {{requestedService}}\nLocation: {{locality}}, {{city}} ({{pinCode}})\nIssue: {{problemDescription}}`,
        isActive: true,
      },
      {
        id: mkid(`${company.id}:tpl:booking`),
        companyId: company.id,
        eventKey: 'new_booking',
        subject: `[{{companyName}}] Booking Confirmed {{leadCode}} for {{preferredDate}}`,
        bodyTemplate: `Hello {{customerName}}, your request for {{requestedService}} in {{city}} is logged under reference {{leadCode}}.`,
        isActive: true,
      }
    );
  }

  // Seed realistic historical Sessions, Events, and Leads across the 3 companies
  const sessions: VisitorSessionRecord[] = [];
  const events: ActivityEventRecord[] = [];
  const leads: LeadRecord[] = [];
  const emailNotifications: EmailNotificationRecord[] = [];

  const sampleTraffic: Array<{
    companyId: string;
    city: string;
    state: string;
    lat: number;
    lng: number;
    pageUrl: string;
    source: string;
    device: string;
    browser: string;
    os: string;
    daysAgo: number;
    hoursAgo: number;
    actionEvent?: ActivityEventRecord['eventName'];
    elementName?: string;
    isActive?: boolean;
  }> = [
    {
      companyId: COMPANY_IDS.tenant,
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      lat: 26.8467,
      lng: 80.9462,
      pageUrl: '/air-condition-service-center-lucknow/',
      source: 'Google Organic',
      device: 'Mobile',
      browser: 'Chrome',
      os: 'Android',
      daysAgo: 0,
      hoursAgo: 0.2,
      actionEvent: 'whatsapp_click',
      elementName: 'Hero WhatsApp CTA',
      isActive: true,
    },
    {
      companyId: COMPANY_IDS.tenant,
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      lat: 26.854,
      lng: 80.996,
      pageUrl: '/daikin-ac-repair-service-center-lucknow/',
      source: 'Google Organic',
      device: 'Desktop',
      browser: 'Chrome',
      os: 'Windows',
      daysAgo: 0,
      hoursAgo: 0.4,
      actionEvent: 'phone_click',
      elementName: 'Header Call Now',
      isActive: true,
    },
    {
      companyId: COMPANY_IDS.tenant,
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      lat: 26.8574,
      lng: 80.9960,
      pageUrl: '/ac-gas-filling/',
      source: 'Google Ads',
      device: 'Mobile',
      browser: 'Safari',
      os: 'iOS',
      daysAgo: 0,
      hoursAgo: 2,
      actionEvent: 'booking_cta',
      elementName: 'Service Page Book Button',
    },
    {
      companyId: COMPANY_IDS.tenant,
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      lat: 26.8467,
      lng: 80.9462,
      pageUrl: '/ac-deep-cleaning/',
      source: 'Direct',
      device: 'Desktop',
      browser: 'Edge',
      os: 'Windows',
      daysAgo: 1,
      hoursAgo: 3,
      actionEvent: 'form_submit',
      elementName: 'Booking Form',
    },
    {
      companyId: COMPANY_IDS.tenant,
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      lat: 26.8540,
      lng: 80.9960,
      pageUrl: '/ac-repair-service-center-gomti-nagar-lucknow/',
      source: 'Google Organic',
      device: 'Mobile',
      browser: 'Chrome',
      os: 'Android',
      daysAgo: 3,
      hoursAgo: 5,
      actionEvent: 'phone_click',
      elementName: 'Floating Call Button',
    },
    {
      companyId: COMPANY_IDS.tenant,
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      lat: 26.8686,
      lng: 80.9915,
      pageUrl: '/blog/how-ac-gas-refilling-works/',
      source: 'Google Organic',
      device: 'Tablet',
      browser: 'Safari',
      os: 'iPadOS',
      daysAgo: 6,
      hoursAgo: 2,
      actionEvent: 'scroll_milestone',
      elementName: 'Scroll 75%',
    },
  ];

  sampleTraffic.forEach((item, idx) => {
    const visitorId = `vis-${1000 + idx}`;
    const sessionId = `sess-${2000 + idx}`;
    const startedAt = daysAgoIso(item.daysAgo, item.hoursAgo);

    sessions.push({
      id: sessionId,
      companyId: item.companyId,
      anonymousId: visitorId,
      sessionToken: `tok-${2000 + idx}`,
      landingPage: item.pageUrl,
      referrer: item.source === 'Google Organic' ? 'https://www.google.com/' : item.source.toLowerCase(),
      trafficSource: item.source,
      device: item.device,
      browser: item.browser,
      os: item.os,
      city: item.city,
      state: item.state,
      country: 'India',
      latitude: item.lat,
      longitude: item.lng,
      durationSeconds: 95 + idx * 24,
      pageViewCount: 2 + (idx % 3),
      isReturning: idx % 3 === 0,
      isActive: Boolean(item.isActive),
      startedAt,
      lastActivityAt: startedAt,
    });

    events.push({
      id: `evt-pv-${idx}`,
      companyId: item.companyId,
      visitorId,
      sessionId,
      leadId: null,
      eventName: 'page_view',
      pageUrl: item.pageUrl,
      pageTitle: 'AC Service & Repair',
      elementName: 'Page Load',
      referrer: item.source,
      trafficSource: item.source,
      device: item.device,
      browser: item.browser,
      os: item.os,
      city: item.city,
      state: item.state,
      country: 'India',
      latitude: item.lat,
      longitude: item.lng,
      occurredAt: startedAt,
    });

    if (item.actionEvent) {
      events.push({
        id: `evt-act-${idx}`,
        companyId: item.companyId,
        visitorId,
        sessionId,
        leadId: null,
        eventName: item.actionEvent,
        pageUrl: item.pageUrl,
        pageTitle: 'AC Service & Repair',
        elementName: item.elementName || 'CTA',
        referrer: item.source,
        trafficSource: item.source,
        device: item.device,
        browser: item.browser,
        os: item.os,
        city: item.city,
        state: item.state,
        country: 'India',
        latitude: item.lat,
        longitude: item.lng,
        occurredAt: new Date(new Date(startedAt).getTime() + 42000).toISOString(),
      });
    }
  });

  // Seed CRM Leads
  const seedLeadsData: Array<{
    code: string;
    companyId: string;
    name: string;
    phone: string;
    email: string;
    city: string;
    locality: string;
    pin: string;
    brand: string;
    type: string;
    service: string;
    desc: string;
    source: LeadRecord['source'];
    landingPage: string;
    staff: string;
    status: LeadRecord['status'];
    daysAgo: number;
  }> = [
    {
      code: 'CLG-1041',
      companyId: COMPANY_IDS.tenant,
      name: 'Vikramaditya Singh',
      phone: '+91-9839120411',
      email: 'vikram.singh@example.com',
      city: 'Lucknow',
      locality: 'Gomti Nagar',
      pin: '226010',
      brand: 'Daikin',
      type: 'Inverter AC',
      service: 'AC Repair',
      desc: 'Indoor unit blinking green light with U4 communication error.',
      source: 'booking_form',
      landingPage: '/daikin-ac-repair-service-center-lucknow/',
      staff: 'Rajesh Kumar',
      status: 'Scheduled',
      daysAgo: 0,
    },
    {
      code: 'CLG-1042',
      companyId: COMPANY_IDS.tenant,
      name: 'Meenakshi Tiwari',
      phone: '+91-9415022188',
      email: 'meenakshi.t@example.com',
      city: 'Lucknow',
      locality: 'Indira Nagar',
      pin: '226016',
      brand: 'LG',
      type: 'Split AC',
      service: 'AC Deep Cleaning',
      desc: 'Two 1.5 Ton LG dual-inverter units need foam-jet wet service before guests arrive.',
      source: 'whatsapp_cta',
      landingPage: '/air-condition-service-center-lucknow/',
      staff: 'Amit Sharma',
      status: 'New',
      daysAgo: 0,
    },
    {
      code: 'CLG-1043',
      companyId: COMPANY_IDS.tenant,
      name: 'Saurabh Agarwal',
      phone: '+91-9919843210',
      email: 'saurabh.agarwal@example.com',
      city: 'Lucknow',
      locality: 'Aliganj',
      pin: '226024',
      brand: 'Voltas',
      type: 'Split AC',
      service: 'AC Gas Refilling',
      desc: 'Ice forming on suction pipe, low cooling after 20 minutes.',
      source: 'contact_form',
      landingPage: '/ac-gas-filling/',
      staff: 'Rajesh Kumar',
      status: 'Contacted',
      daysAgo: 1,
    },
    {
      code: 'CLG-1044',
      companyId: COMPANY_IDS.tenant,
      name: 'Neha Saxena',
      phone: '+91-9793214560',
      email: 'neha.saxena@example.com',
      city: 'Lucknow',
      locality: 'Hazratganj',
      pin: '226001',
      brand: 'Blue Star',
      type: 'Cassette AC',
      service: 'Commercial AC Servicing',
      desc: 'Boutique showroom 3-Ton cassette AC drain tray overflowing.',
      source: 'phone_cta',
      landingPage: '/blue-star-ac-repair-service-center-lucknow/',
      staff: 'Deepak Verma',
      status: 'In Progress',
      daysAgo: 2,
    },
    {
      code: 'CLG-1045',
      companyId: COMPANY_IDS.tenant,
      name: 'Rohan Malhotra',
      phone: '+91-9811432098',
      email: 'rohan.m@example.com',
      city: 'Lucknow',
      locality: 'Vikas Nagar',
      pin: '226022',
      brand: 'Hitachi',
      type: 'Split AC',
      service: 'AC Installation',
      desc: 'Relocated 2-Ton split AC requires copper piping + core drilling.',
      source: 'booking_form',
      landingPage: '/ac-installation/',
      staff: 'Amit Sharma',
      status: 'Completed',
      daysAgo: 4,
    },
  ];

  seedLeadsData.forEach((l, idx) => {
    const createdAt = daysAgoIso(l.daysAgo, idx % 4);
    const id = `lead-${3000 + idx}`;
    leads.push({
      id,
      leadCode: l.code,
      companyId: l.companyId,
      customerName: l.name,
      phone: l.phone,
      whatsapp: l.phone.replace(/\D/g, ''),
      email: l.email,
      city: l.city,
      locality: l.locality,
      pinCode: l.pin,
      acBrand: l.brand,
      acType: l.type,
      requestedService: l.service,
      problemDescription: l.desc,
      preferredDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      preferredTime: '11:00 AM – 01:00 PM',
      source: l.source,
      landingPage: l.landingPage,
      assignedStaff: l.staff,
      status: l.status,
      notes: [
        {
          id: `note-${idx}`,
          leadId: id,
          authorName: 'Dispatch Desk',
          note: `Logged from ${l.landingPage} (${l.source}).`,
          createdAt,
        },
      ],
      followUpDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      createdAt,
      updatedAt: createdAt,
    });

    emailNotifications.push({
      id: `notif-${idx}`,
      companyId: l.companyId,
      leadId: id,
      recipient: 'info@airzento.in',
      subject: `New Service Inquiry ${l.code} — ${l.service} (${l.city})`,
      provider: process.env.RESEND_API_KEY ? 'resend' : 'queued-local',
      status: process.env.RESEND_API_KEY ? 'sent' : 'unconfigured',
      errorMessage: process.env.RESEND_API_KEY
        ? ''
        : 'RESEND_API_KEY not configured — logged in notification queue.',
      sentAt: createdAt,
    });
  });

  return {
    companies: SEED_COMPANIES,
    acTypes,
    services,
    brands,
    locations,
    localities,
    pages,
    seoKeywords,
    searchConsoleMetrics: [],
    redirects: [
      {
        id: mkid('airzento:redir:1'),
        companyId: COMPANY_IDS.tenant,
        fromSlug: 'ac-service-lucknow',
        toSlug: 'air-condition-service-center-lucknow',
        statusCode: 301,
        createdAt: daysAgoIso(30),
      },
      {
        id: mkid('airzento:redir:2'),
        companyId: COMPANY_IDS.tenant,
        fromSlug: 'ac-deep-cleaning-service-center-lucknow',
        toSlug: 'ac-cleaning-service-center-lucknow',
        statusCode: 301,
        createdAt: daysAgoIso(30),
      },
    ],
    faqs,
    testimonials,
    blogPosts,
    sessions,
    events,
    leads,
    emailNotifications,
    notificationTemplates,
    users: [], // Initial Super Admin is claimed cleanly via /admin/login bootstrap or ADMIN_PASSCODE
    auditLogs: [
      {
        id: mkid('system:audit:init:1'),
        companyId: null,
        actorEmail: 'system@climacare-platform',
        action: 'PLATFORM_SEEDED',
        entityType: 'system',
        entityId: 'init',
        details: { companies: 1, brandsPerCompany: 19, localitiesPerCity: 10 },
        createdAt: daysAgoIso(1),
      },
    ],
    reportSchedules: [
      {
        id: mkid('airzento:sched:1'),
        companyId: COMPANY_IDS.tenant,
        reportType: 'Weekly Leads & Conversion Summary',
        frequency: 'weekly',
        recipientEmail: 'info@airzento.in',
        format: 'pdf',
        isActive: true,
        createdAt: daysAgoIso(10),
      },
    ],
    serviceJobs: [],
  };
}
