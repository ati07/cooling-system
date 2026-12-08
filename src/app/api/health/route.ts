import { NextResponse } from 'next/server';
import { isNeonConfigured } from '@/db';

export async function GET() {
  return NextResponse.json({
    ok: true,
    databaseMode: isNeonConfigured() ? 'neon-postgresql' : 'local-persistent-store',
    integrations: {
      neonDatabase: isNeonConfigured(),
      searchConsole: Boolean(
        process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL &&
          process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL &&
          process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY
      ),
      googleMaps: Boolean(
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY
      ),
      resendEmail: Boolean(process.env.RESEND_API_KEY),
      ga4: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
      gtm: Boolean(process.env.NEXT_PUBLIC_GTM_ID),
      cloudinary: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY),
      sentry: Boolean(process.env.SENTRY_DSN),
    },
  });
}
