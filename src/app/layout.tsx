import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import { TENANT } from '@/config/tenant.config';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(TENANT.siteUrl),
  title: {
    default: `${TENANT.companyName} — Professional AC Repair, Service & Installation in ${TENANT.city}`,
    template: '%s',
  },
  description: TENANT.description,
  openGraph: {
    title: `${TENANT.companyName} — AC Repair & Service in ${TENANT.city}`,
    description: TENANT.description,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TENANT.companyName} — AC Repair & Service in ${TENANT.city}`,
    description: TENANT.tagline,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const defaultTheme = TENANT.theme;

  return (
    <html
      lang="en"
      data-theme={defaultTheme}
      suppressHydrationWarning
      className={`${jakarta.variable} ${dmSans.variable} ${jetbrains.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('metrochill-theme');if(t==='dark-blue'||t==='light-clean'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased selection:bg-[var(--accent-primary)]/25 selection:text-[var(--text-primary)]"
      >
        {children}
      </body>
    </html>
  );
}
