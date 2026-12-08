import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || 'http://localhost:3000'),
  title: {
    default: 'ClimaGrid — Professional AC Repair, Service & Installation',
    template: '%s',
  },
  description:
    'Multi-city air conditioner repair, installation, deep cleaning, gas refilling, and AMC services for residential and commercial HVAC systems.',
  openGraph: {
    title: 'ClimaGrid — Professional AC Repair, Service & Installation',
    description:
      'Multi-city air conditioner repair, installation, deep cleaning, gas refilling, and AMC services for residential and commercial HVAC systems.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ClimaGrid — Professional AC Repair, Service & Installation',
    description:
      'Multi-city air conditioner repair, installation, deep cleaning, gas refilling, and AMC services.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${dmSans.variable} ${jetbrains.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#090B10] text-white antialiased selection:bg-[#3B82F6]/30 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
