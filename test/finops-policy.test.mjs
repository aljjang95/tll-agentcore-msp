import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { screenTenantPromptCompliance, TenantFinOpsBroker } from '../src/finops-policy-engine.mjs';

test('Zero-trust tenant authentication blocks unauthorized callers with HTTP 403', () => {
  const broker = new TenantFinOpsBroker({
    'smb-seoul-01': { serviceTokenHash: 'sha256:valid_tok_1', monthlyCapUsd: 10.0, spentUsd: 0 }
  });
  const denied = broker.authenticateAndRoute({ tenantId: 'smb-seoul-01', serviceTokenHash: 'wrong' });
  assert.equal(denied.allowed, false);
  assert.equal(denied.httpStatus, 403);
});

test('Tiered Bedrock routing cuts extraction COGS and auto-downshifts above 80% budget utilization', () => {
  const broker = new TenantFinOpsBroker({
    'smb-seoul-02': { serviceTokenHash: 'sha256:ok', monthlyCapUsd: 1.0, spentUsd: 0.85 }
  });
  const routed = broker.authenticateAndRoute({
    tenantId: 'smb-seoul-02',
    serviceTokenHash: 'sha256:ok',
    taskKind: 'creative_synthesis',
    estInputTokens: 2000,
    estOutputTokens: 500
  });
  assert.equal(routed.allowed, true);
  assert.equal(routed.selectedTier, 'nano_guard');
  assert.equal(routed.downshifted, true);
  assert.ok(routed.savedVsUnroutedUsd > 0);
});

test('FinOps circuit breaker trips HTTP 429 before exceeding tenant monthly cap and Ad-Law pre-filter sanitizes copy', () => {
  const broker = new TenantFinOpsBroker({
    'smb-seoul-03': { serviceTokenHash: 'sha256:ok', monthlyCapUsd: 0.005, spentUsd: 0.0045 }
  });
  const blocked = broker.authenticateAndRoute({
    tenantId: 'smb-seoul-03',
    serviceTokenHash: 'sha256:ok',
    estInputTokens: 5000,
    estOutputTokens: 2000
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.httpStatus, 429);

  const ad = screenTenantPromptCompliance('100% 완치 국내 유일 1위 부작용 0% 앰플');
  assert.equal(ad.compliant, false);
  assert.equal(ad.triggeredRules.length, 2);

  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(!/href=["']#["']/i.test(html));
});
