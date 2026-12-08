import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDashboardMetrics } from './analytics-calc';
import { buildInitialDataset } from '../db/seed-data';

test('computes tenant-isolated analytics metrics accurately', () => {
  const ds = buildInitialDataset();
  const coolcraft = ds.companies[0];
  const metrics = computeDashboardMetrics({
    companyId: coolcraft.id,
    sessions: ds.sessions,
    events: ds.events,
    leads: ds.leads,
    preset: '30d',
  });

  assert.ok(metrics.sessionsCount > 0);
  assert.ok(metrics.leadsCount > 0);
  assert.ok(metrics.phoneClicks >= 1);
  assert.ok(metrics.whatsappClicks >= 1);
  assert.ok(metrics.conversionRatePct > 0);
  // Ensure MetroChill leads are not leaked into CoolCraft metrics
  const coolcraftLeadTotal = ds.leads.filter((l) => l.companyId === coolcraft.id).length;
  assert.equal(metrics.leadsCount, coolcraftLeadTotal);
});
