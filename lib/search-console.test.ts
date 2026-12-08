import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSearchConsoleCsv, summarizeSearchConsoleMetrics } from './search-console';

test('parses genuine Google Search Console CSV exports and computes weighted averages', () => {
  const csv = [
    'Top queries,Top pages,Clicks,Impressions,CTR,Position',
    '"AC repair in Lucknow",https://coolcraftair.in/ac-repair-service-center-lucknow/,42,800,5.25%,4.2',
    '"Daikin AC repair in Lucknow",https://coolcraftair.in/daikin-ac-repair-service-center-lucknow/,18,200,9.00%,2.8',
  ].join('\n');

  const rows = parseSearchConsoleCsv(csv, 'comp-1');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].query, 'AC repair in Lucknow');
  assert.equal(rows[0].pagePath, '/ac-repair-service-center-lucknow/');
  assert.equal(rows[0].clicks, 42);
  assert.equal(rows[0].impressions, 800);

  const summary = summarizeSearchConsoleMetrics(rows);
  assert.equal(summary.totalClicks, 60);
  assert.equal(summary.totalImpressions, 1000);
  assert.equal(summary.averageCtrPct, 6);
  assert.equal(summary.topQueries.length, 2);
  assert.equal(summary.topPages.length, 2);
});

test('returns zeroed honest summary when no Search Console data exists', () => {
  const summary = summarizeSearchConsoleMetrics([]);
  assert.equal(summary.totalClicks, 0);
  assert.equal(summary.totalImpressions, 0);
  assert.equal(summary.averagePosition, null);
  assert.deepEqual(summary.topQueries, []);
});
