import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import { TENANT } from '@/config/tenant.config';
import { NavigationProgress } from '@/components/public/NavigationProgress';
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
  icons: {
    icon: '/Logo.png',
    shortcut: '/Logo.png',
    apple: '/Logo.png',
  },
  openGraph: {
    title: `${TENANT.companyName} — AC Repair & Service in ${TENANT.city}`,
    description: TENANT.description,
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TENANT.companyName} — AC Repair & Service in ${TENANT.city}`,
    description: TENANT.tagline,
  },
  verification: {
    google: 'google6d28a3e771dbb6c2',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const defaultTheme = TENANT.theme;

  return (
    <html
      lang="en-IN"
      data-theme={defaultTheme}
      suppressHydrationWarning
      className={`${jakarta.variable} ${dmSans.variable} ${jetbrains.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('airzento-theme');if(t==='dark-blue'||t==='light-clean'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-TSXMX5R9');`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased selection:bg-[var(--accent-primary)]/25 selection:text-[var(--text-primary)]"
      >
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-TSXMX5R9"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
