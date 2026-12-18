'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, MessageCircle, Loader2, ShieldCheck } from 'lucide-react';
import { bookingFormSchema, type BookingFormValues } from '@/lib/validation';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import type { AcTypeRecord, BrandRecord, CompanyRecord, LocationRecord, ServiceRecord } from '@/lib/types';

export function BookingForm({
  company,
  services,
  brands,
  acTypes,
  locations,
  defaultService,
  defaultBrand,
  defaultCity,
  source = 'booking_form',
  landingPage = '/',
}: {
  company: CompanyRecord;
  services: ServiceRecord[];
  brands: BrandRecord[];
  acTypes: AcTypeRecord[];
  locations: LocationRecord[];
  defaultService?: string;
  defaultBrand?: string;
  defaultCity?: string;
  source?: BookingFormValues['source'];
  landingPage?: string;
}) {
  const [challenge] = useState({ a: 4, b: 3, expected: '7' });
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState<{
    leadCode: string;
    whatsappHref: string;
    customerName: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema) as never,
    defaultValues: {
      companyId: company.id,
      customerName: '',
      phone: '',
      whatsapp: '',
      email: '',
      city: defaultCity || company.city,
      locality: '',
      pinCode: '',
      acBrand: defaultBrand || '',
      acType: acTypes[0]?.name || 'Split AC',
      requestedService: defaultService || services[0]?.name || 'AC Repair',
      problemDescription: '',
      preferredDate: '',
      preferredTime: '11:00 AM – 01:00 PM',
      source,
      landingPage,
      captchaChallengeAnswer: '',
      captchaExpected: challenge.expected,
      honeypot: '',
    },
  });

  useEffect(() => {
    if (!getValues('preferredDate')) {
      setValue('preferredDate', new Date().toISOString().slice(0, 10));
    }
  }, [getValues, setValue]);

  const onSubmit = async (values: BookingFormValues) => {
    setSubmitError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit request. Please review fields.');
        return;
      }
      setSubmittedResult({
        leadCode: data.leadCode,
        whatsappHref: data.whatsappHref,
        customerName: values.customerName,
      });
      reset();
    } catch {
      setSubmitError('Network error while submitting request.');
    }
  };

  if (submittedResult) {
    return (
      <div className="rounded-xl bg-[var(--bg-card)] border border-emerald-500/30 p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[var(--status-emerald)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">Service Request Confirmed</h3>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Thank you, {submittedResult.customerName}. Your inquiry has been logged for {company.name}.
            </p>
          </div>
        </div>
        <div className="rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-4 flex items-center justify-between gap-4">
          <span className="text-xs text-[var(--text-secondary)]">Reference ID</span>
          <span className="font-mono text-sm font-semibold text-[var(--accent-secondary)] tabular-nums">
            {submittedResult.leadCode}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={submittedResult.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Send Details on WhatsApp</span>
          </a>
          <Button type="button" variant="secondary" onClick={() => setSubmittedResult(null)}>
            Book Another Service
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-6 sm:p-8 space-y-5 theme-card"
    >
      <input type="hidden" {...register('companyId')} />
      <input type="hidden" {...register('source')} />
      <input type="hidden" {...register('landingPage')} />
      <input type="hidden" {...register('captchaExpected')} />
      <input type="text" tabIndex={-1} autoComplete="off" className="hidden" {...register('honeypot')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="bf-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Customer Name *
          </label>
          <Input id="bf-name" placeholder="e.g. Rajesh Verma" {...register('customerName')} />
          {errors.customerName && (
            <p className="text-xs text-[var(--status-danger)] mt-1">{errors.customerName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="bf-phone" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Mobile Number *
          </label>
          <Input id="bf-phone" type="tel" placeholder="+91 98204 83120" {...register('phone')} />
          {errors.phone && (
            <p className="text-xs text-[var(--status-danger)] mt-1">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="bf-whatsapp" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            WhatsApp Number
          </label>
          <Input id="bf-whatsapp" type="tel" placeholder="Same as mobile if blank" {...register('whatsapp')} />
        </div>

        <div>
          <label htmlFor="bf-email" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Email Address
          </label>
          <Input id="bf-email" type="email" placeholder="you@example.com" {...register('email')} />
          {errors.email && (
            <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="bf-city" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            City *
          </label>
          <Select id="bf-city" {...register('city')}>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.city}>
                {loc.city} ({loc.state})
              </option>
            ))}
          </Select>
          {errors.city && (
            <p className="text-xs text-red-400 mt-1">{errors.city.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="bf-locality" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Locality
            </label>
            <Input id="bf-locality" placeholder="e.g. Andheri West" {...register('locality')} />
          </div>
          <div>
            <label htmlFor="bf-pin" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              PIN Code
            </label>
            <Input id="bf-pin" placeholder="400053" {...register('pinCode')} />
            {errors.pinCode && (
              <p className="text-xs text-[var(--status-danger)] mt-1">{errors.pinCode.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="bf-service" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Service Required *
          </label>
          <Select id="bf-service" {...register('requestedService')}>
            {services.map((svc) => (
              <option key={svc.id} value={svc.name}>
                {svc.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="bf-brand" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              AC Brand
            </label>
            <Select id="bf-brand" {...register('acBrand')}>
              <option value="">Any / Not Sure</option>
              {brands.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="bf-type" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              AC Type
            </label>
            <Select id="bf-type" {...register('acType')}>
              {acTypes.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <label htmlFor="bf-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Preferred Date
          </label>
          <Input id="bf-date" type="date" {...register('preferredDate')} />
        </div>

        <div>
          <label htmlFor="bf-time" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Preferred Time Slot
          </label>
          <Select id="bf-time" {...register('preferredTime')}>
            <option value="09:00 AM – 11:00 AM">09:00 AM – 11:00 AM</option>
            <option value="11:00 AM – 01:00 PM">11:00 AM – 01:00 PM</option>
            <option value="02:00 PM – 05:00 PM">02:00 PM – 05:00 PM</option>
            <option value="05:00 PM – 08:00 PM">05:00 PM – 08:00 PM</option>
          </Select>
        </div>
      </div>

      <div>
        <label htmlFor="bf-problem" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          Problem Description
        </label>
        <Textarea
          id="bf-problem"
          rows={3}
          placeholder="Describe cooling issue, error code, water leak, or installation details..."
          {...register('problemDescription')}
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t border-[var(--border-subtle)]">
        <div className="max-w-xs">
          <label
            htmlFor="bf-captcha"
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
            <span>Security Check: What is {challenge.a} + {challenge.b}? *</span>
          </label>
          <Input
            id="bf-captcha"
            placeholder="Enter sum"
            className="w-36"
            {...register('captchaChallengeAnswer')}
          />
          {errors.captchaChallengeAnswer && (
            <p className="text-xs text-[var(--status-danger)] mt-1">{errors.captchaChallengeAnswer.message}</p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Submitting...</span>
            </>
          ) : (
            <span>Confirm Service Request</span>
          )}
        </Button>
      </div>

      {submitError && (
        <p role="alert" className="text-xs text-[var(--status-danger)] bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          {submitError}
        </p>
      )}
    </form>
  );
}
