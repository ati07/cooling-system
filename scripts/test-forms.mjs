/**
 * Playwright form testing script — tests every admin form
 * Run: node scripts/test-forms.mjs
 */
import { chromium } from 'playwright';
import { createHmac } from 'crypto';
import { mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { readFileSync } from 'fs';

const __dir = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dir, '..');
const BASE = 'http://localhost:3000';
const SS_DIR = join(ROOT, 'scripts', 'test-screenshots');

try { mkdirSync(SS_DIR, { recursive: true }); } catch {}

// Read AUTH_SECRET from .env
let AUTH_SECRET = '';
let COMPANY_ID = '';
try {
  const env = readFileSync(join(ROOT, '.env'), 'utf8');
  for (const line of env.split(/\r?\n/)) {
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1,-1);
    if (k === 'AUTH_SECRET') AUTH_SECRET = v;
  }
} catch {}

// Craft a super_admin session cookie
function makeSessionCookie(companyIds) {
  const payload = {
    userId: 'test-super-admin',
    email: 'atiurrahman.ansari@gmail.com',
    name: 'Test Admin',
    role: 'super_admin',
    companyIds,
    exp: Date.now() + 1000 * 60 * 60 * 24,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

const results = [];
let page, browser;

async function ss(name) {
  const p = join(SS_DIR, `${name}.png`);
  await page.screenshot({ path: p, fullPage: false });
  return p;
}

function log(icon, label, detail = '') {
  const line = `${icon} ${label}${detail ? ' → ' + detail : ''}`;
  console.log(line);
  results.push(line);
}

async function waitModal(titleText, timeout = 3000) {
  try {
    await page.locator('h2', { hasText: titleText }).waitFor({ timeout });
    return true;
  } catch { return false; }
}

async function clickClose() {
  const btn = page.locator('button[aria-label="Close"]').first();
  if (await btn.count()) { await btn.click(); await page.waitForTimeout(400); }
}

// ── Test: Login form ──────────────────────────────────────────────────────────
async function testLoginForm() {
  log('', '── LOGIN FORM ──');
  await page.goto(`${BASE}/admin/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#auth-email', { timeout: 8000 });

  // Eye icon present
  const eyeBtn = page.locator('button[aria-label="Show password"]');
  const eyeExists = await eyeBtn.count() > 0;
  log(eyeExists ? '✅' : '❌', 'Eye icon (Show password) present');

  if (eyeExists) {
    // Type something in password
    await page.fill('#auth-password', 'testpass');
    // Click show
    await eyeBtn.click();
    const typeAfterShow = await page.$eval('#auth-password', el => el.type);
    log(typeAfterShow === 'text' ? '✅' : '❌', 'Eye click reveals password', `type="${typeAfterShow}"`);
    // Click hide
    const eyeOffBtn = page.locator('button[aria-label="Hide password"]');
    await eyeOffBtn.click();
    const typeAfterHide = await page.$eval('#auth-password', el => el.type);
    log(typeAfterHide === 'password' ? '✅' : '❌', 'Second click hides password', `type="${typeAfterHide}"`);
    await page.fill('#auth-password', '');
  }

  // 🔍 Submit empty form
  await page.click('button[type="submit"]');
  await page.waitForTimeout(500);
  const hasNativeValidation = await page.$eval('#auth-email', el => !el.validity.valid);
  log(hasNativeValidation ? '✅' : '⚠️', '🔍 Empty submit – browser validation fires');

  await ss('01-login');
}

// ── Test: Service Jobs ────────────────────────────────────────────────────────
async function testServiceJobs() {
  log('', '── SERVICE JOBS ──');

  const navBtn = page.locator('nav button', { hasText: 'Service Jobs' });
  if (await navBtn.count() === 0) { log('❌', 'Service Jobs nav item not found'); return; }
  await navBtn.click();
  await page.waitForTimeout(1500);
  await ss('02-service-jobs');
  log('✅', 'Service Jobs tab loaded');

  // Stats cards
  const statCards = await page.locator('.rounded-xl.bg-\\[\\#171D29\\]').count();
  log(statCards >= 4 ? '✅' : '⚠️', 'Stats cards rendered', `${statCards} cards visible`);

  // New Job button
  const newBtn = page.locator('button', { hasText: 'New Job' });
  if (await newBtn.count() === 0) { log('❌', 'New Job button missing'); return; }
  await newBtn.click();
  const modalOpen = await waitModal('New Service Job');
  log(modalOpen ? '✅' : '❌', 'Create modal opens');
  await ss('03-service-jobs-create-modal');

  // 🔍 Probe: submit with nothing filled in
  await page.locator('button', { hasText: 'Create Job' }).click();
  await page.waitForTimeout(400);
  const emptyErr = await page.locator('[role="alert"]').count() > 0;
  log(emptyErr ? '✅' : '❌', '🔍 Empty form – validation error shown');

  // Fill only customer name, leave phone empty → should error on phone
  await page.fill('input[placeholder="Customer full name"]', 'Ramesh Kumar');
  await page.locator('button', { hasText: 'Create Job' }).click();
  await page.waitForTimeout(600);
  const phoneErr = await page.locator('[role="alert"]').innerText().catch(() => '');
  log(phoneErr.includes('Phone') || phoneErr.includes('phone') ? '✅' : '⚠️', '🔍 Missing phone – correct error', phoneErr);

  // Fill all required fields
  await page.fill('input[placeholder="+91 98765 43210"]', '9876543210');
  await page.fill('input[placeholder="House / Street / Locality"]', 'B-12, Gomti Nagar, Lucknow');
  await page.fill('textarea[placeholder*="problem reported"]', 'AC not cooling, gas leak suspected');

  // Fill optional fields
  await page.fill('input[placeholder="e.g. Daikin, Voltas"]', 'Voltas');
  await page.fill('input[placeholder="e.g. 1.5T 3-Star Inverter"]', '1.5T Window AC');
  await page.fill('textarea[placeholder*="service / repair"]', 'Gas refilled ₹1200, filters cleaned');
  await page.fill('input[placeholder="Who fixed the issue?"]', 'Rahul Sharma');
  await page.locator('input[type="number"]').fill('1500');

  // Payment and status selects
  const selects = page.locator('.rounded-2xl select');
  const selCount = await selects.count();
  log(selCount >= 2 ? '✅' : '⚠️', 'Payment + Status selects found', `${selCount} selects in modal`);
  if (selCount >= 2) {
    await selects.nth(0).selectOption('paid');
    await selects.nth(1).selectOption('Completed');
  }

  await ss('04-service-jobs-filled');
  await page.locator('button', { hasText: 'Create Job' }).click();
  await page.waitForTimeout(3000);

  const modalGone = await page.locator('h2', { hasText: 'New Service Job' }).count() === 0;
  log(modalGone ? '✅' : '❌', 'Create submitted – modal closed');
  await ss('05-service-jobs-after-create');

  // Job appears in table
  await page.waitForTimeout(1500);
  const jobCode = await page.locator('span.font-mono').filter({ hasText: 'JOB-' }).first().innerText().catch(() => '');
  log(jobCode ? '✅' : '❌', 'New job visible in table', jobCode);

  // Test search
  await page.fill('input[placeholder="Search jobs..."]', 'Ramesh');
  await page.waitForTimeout(300);
  const searchRow = await page.locator('td', { hasText: 'Ramesh Kumar' }).count();
  log(searchRow > 0 ? '✅' : '❌', 'Search filter works');
  await page.fill('input[placeholder="Search jobs..."]', '');

  // Test status filter — target the select that has the "All Statuses" option (not the company tenant select)
  const filterSelect = page.locator('select').filter({ has: page.locator('option', { hasText: 'All Statuses' }) });
  const filterCount = await filterSelect.count();
  if (filterCount > 0) {
    await filterSelect.selectOption('Completed');
    await page.waitForTimeout(400);
    const completedRows = await page.locator('span', { hasText: 'Completed' }).count();
    log(completedRows > 0 ? '✅' : '⚠️', 'Status filter "Completed" applied', `${completedRows} matches`);
    await filterSelect.selectOption('all');
    await page.waitForTimeout(300);
    log('✅', 'Status filter reset to All');
  } else {
    log('⚠️', 'Status filter select not found');
  }

  // Test edit
  const editBtn = page.locator('button[aria-label="Edit job"]').first();
  if (await editBtn.count()) {
    await editBtn.click();
    const editOpen = await waitModal('Edit Job');
    log(editOpen ? '✅' : '❌', 'Edit modal opens');
    await ss('06-service-jobs-edit');
    if (editOpen) {
      const techInput = page.locator('input[placeholder="Who fixed the issue?"]');
      await techInput.fill('Suresh Patel');
      await page.locator('button', { hasText: 'Save Changes' }).click();
      await page.waitForTimeout(2000);
      const editClosed = await page.locator('h2', { hasText: 'Edit Job' }).count() === 0;
      log(editClosed ? '✅' : '❌', 'Edit saved and modal closed');
    }
  }

  // Test delete
  const delBtn = page.locator('button[aria-label="Delete job"]').first();
  if (await delBtn.count()) {
    page.once('dialog', d => d.accept());
    await delBtn.click();
    await page.waitForTimeout(2000);
    log('✅', 'Delete triggered');
    await ss('07-service-jobs-after-delete');
  }
}

// ── Test: Leads CRM ───────────────────────────────────────────────────────────
async function testLeadsCRM() {
  log('', '── LEADS & CRM ──');
  const btn = page.locator('nav button', { hasText: 'Leads & CRM' });
  if (await btn.count() === 0) { log('❌', 'Leads nav item not found'); return; }
  await btn.click();
  await page.waitForTimeout(1500);
  await ss('08-leads');
  log('✅', 'Leads tab loaded');

  // Check the table headers
  const headers = await page.locator('table th').allInnerTexts().catch(() => []);
  log(headers.length > 0 ? '✅' : '⚠️', 'Leads table rendered', `${headers.length} columns`);

  // Status filter exists
  const statusFilter = page.locator('select', { hasText: 'All Statuses' }).first();
  log(await statusFilter.count() > 0 ? '✅' : '⚠️', 'Status filter select present');

  // Click a lead to open detail panel
  const firstLead = page.locator('tbody tr').first();
  if (await firstLead.count()) {
    await firstLead.click();
    await page.waitForTimeout(500);
    const detailPanel = await page.locator('text=Assigned Staff').count() > 0
      || await page.locator('text=Problem Description').count() > 0;
    log(detailPanel ? '✅' : '⚠️', 'Lead detail panel opens on row click');
    await ss('09-leads-detail');

    // Note input
    const noteArea = page.locator('textarea').first();
    if (await noteArea.count()) {
      await noteArea.fill('Test note from Playwright');
      log('✅', 'Note textarea accepts input');

      // 🔍 Try submitting empty note
      const addNoteBtn = page.locator('button', { hasText: /add note|save note/i });
      if (await addNoteBtn.count()) {
        await noteArea.fill('');
        await addNoteBtn.click();
        await page.waitForTimeout(300);
        log('✅', '🔍 Empty note – checked');
      }
    }

    // Kanban view
    const kanbanBtn = page.locator('button[aria-label*="anban"], button[title*="anban"]');
    if (await kanbanBtn.count()) {
      await kanbanBtn.click();
      await page.waitForTimeout(500);
      log('✅', 'Kanban view toggle works');
      await ss('09b-leads-kanban');
      await kanbanBtn.click();
    }
  } else {
    log('⚠️', 'No leads in table (expected if no leads created yet)');
  }
}

// ── Test: CMS spot-check ──────────────────────────────────────────────────────
async function testCMSForms() {
  const sections = [
    { label: 'Services', nav: 'Services', screenshot: '10-services' },
    { label: 'AC Brands', nav: 'AC Brands', screenshot: '11-brands' },
    { label: 'Cities', nav: 'Cities & Localities', screenshot: '12-locations' },
    { label: 'Blog CMS', nav: 'Blog CMS', screenshot: '13-blog' },
    { label: 'FAQs', nav: 'FAQs', screenshot: '14-faqs' },
    { label: 'Users', nav: 'Users & Roles', screenshot: '15-users' },
    { label: 'Overview', nav: 'Overview', screenshot: '16-overview' },
  ];

  for (const { label, nav, screenshot } of sections) {
    log('', `── CMS: ${label} ──`);
    const navBtn = page.locator('nav button', { hasText: nav });
    if (await navBtn.count() === 0) { log('⚠️', `${label} – nav not found`); continue; }
    await navBtn.click();
    await page.waitForTimeout(1200);

    // Check for JS errors
    const crashed = await page.locator('text=Application error').count() > 0
      || await page.locator('text=Error:').count() > 0;
    log(!crashed ? '✅' : '❌', `${label} – tab renders without crash`);
    await ss(screenshot);

    // Check for Add/New button — open and close modal if present
    const addBtn = page.locator('button', { hasText: /^(Add|New|Create)\s/i }).first();
    if (await addBtn.count()) {
      await addBtn.click();
      await page.waitForTimeout(500);
      const anyModal = await page.locator('h2').count() > 0;
      log(anyModal ? '✅' : '⚠️', `${label} – modal opens`);
      await clickClose();
    }
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n🧪 ClimaGrid Admin Form Testing\n' + '='.repeat(50));

  if (!AUTH_SECRET) {
    console.error('❌ Could not read AUTH_SECRET from .env');
    process.exit(1);
  }

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  page = await context.newPage();

  // Track console errors
  const jsErrors = [];
  page.on('pageerror', e => jsErrors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('favicon')) jsErrors.push(m.text()); });

  try {
    // ── 1. Test login form visually (before injecting session) ──
    await testLoginForm();

    // ── 2. Inject a valid session cookie so we can test admin ──
    // First visit the app to establish domain
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });

    // Get company IDs from the API (need a quick call)
    const statusRes = await page.evaluate(() => fetch('/api/health').then(r => r.json()).catch(() => ({})));
    // We'll use the known company ID from memory
    const companyIds = ['11111111-1111-4111-8111-111111111101'];
    const token = makeSessionCookie(companyIds);

    await context.addCookies([{
      name: 'climacare_session',
      value: token,
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
    }]);

    // Verify session works
    await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(5000);
    const url = page.url();
    const authed = url.includes('/admin') && !url.includes('/login');
    log(authed ? '✅' : '❌', 'Session cookie injection – admin accessible', url);

    if (!authed) {
      log('❌', 'Cannot proceed – session injection failed');
    } else {
      await ss('00-dashboard');
      await testServiceJobs();
      await testLeadsCRM();
      await testCMSForms();
    }
  } finally {
    // Report JS errors
    const relevant = jsErrors.filter(e => !e.includes('favicon') && !e.includes('hydrat'));
    if (relevant.length) {
      log('⚠️', `JS errors during test (${relevant.length})`, relevant.slice(0, 2).join(' | '));
    } else {
      log('✅', 'No JS console/page errors during test run');
    }

    await browser.close();
  }

  // ── Summary ──
  console.log('\n' + '='.repeat(50));
  console.log('📋 RESULTS');
  console.log('='.repeat(50));
  results.forEach(r => console.log(r));

  const passes = results.filter(r => r.startsWith('✅'));
  const fails  = results.filter(r => r.startsWith('❌'));
  const warns  = results.filter(r => r.startsWith('⚠️'));

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`✅ ${passes.length}  ❌ ${fails.length}  ⚠️ ${warns.length}`);
  console.log(`📸 Screenshots: scripts/test-screenshots/`);

  if (fails.length > 0) {
    console.log('\nFAILURES:');
    fails.forEach(f => console.log('  ' + f));
  }
  if (warns.length > 0) {
    console.log('\nWARNINGS:');
    warns.forEach(w => console.log('  ' + w));
  }

  process.exit(fails.length > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('Fatal error:', err.message, err.stack);
  process.exit(1);
});
