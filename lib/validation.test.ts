import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingFormSchema } from './validation';

test('booking form schema rejects invalid phone and mismatched captcha', () => {
  const bad = bookingFormSchema.safeParse({
    companyId: 'c1',
    customerName: 'A',
    phone: '123',
    city: 'Lucknow',
    requestedService: 'AC Repair',
    captchaChallengeAnswer: '9',
    captchaExpected: '7',
  });
  assert.equal(bad.success, false);

  const ok = bookingFormSchema.safeParse({
    companyId: 'c1',
    customerName: 'Ananya Verma',
    phone: '+91-9839019280',
    city: 'Lucknow',
    pinCode: '226010',
    requestedService: 'AC Repair',
    captchaChallengeAnswer: '7',
    captchaExpected: '7',
  });
  assert.equal(ok.success, true);
});
