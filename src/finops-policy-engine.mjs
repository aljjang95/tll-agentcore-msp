/**
 * TLL AgentCore MSP — Deterministic Multi-Tenant Bedrock FinOps & KR Ad-Law Pre-Filter Engine
 * Zero-dependency ES Module companion for AWS Seoul (ap-northeast-2) Bedrock AgentCore Broker.
 */

export const BEDROCK_APNE2_MODELS = Object.freeze({
  nano_guard: {
    modelId: 'anthropic.claude-3-5-haiku-20241022-v1:0',
    region: 'ap-northeast-2',
    inputPer1kUsd: 0.0008,
    outputPer1kUsd: 0.004
  },
  frontier_creative: {
    modelId: 'anthropic.claude-3-7-sonnet-20250219-v1:0',
    region: 'ap-northeast-2',
    inputPer1kUsd: 0.003,
    outputPer1kUsd: 0.015
  }
});

const KR_ADLAW_BANNED = [
  { code: 'MEDICAL_CURE', re: /100%\s*완치|질병\s*치료\s*보장|의학적\s*완치/gi, replacement: '일상 컨디션 케어 보조' },
  { code: 'ABSOLUTE_BEST', re: /국내\s*유일\s*1위|무조건\s*최고|부작용\s*0%/gi, replacement: '자사 테스트 완료 핵심 라인업' }
];

export function screenTenantPromptCompliance(promptText = '') {
  let sanitized = String(promptText || '');
  const hits = [];
  for (const rule of KR_ADLAW_BANNED) {
    rule.re.lastIndex = 0;
    if (rule.re.test(sanitized)) {
      hits.push(rule.code);
      rule.re.lastIndex = 0;
      sanitized = sanitized.replace(rule.re, rule.replacement);
    }
  }
  return {
    compliant: hits.length === 0,
    triggeredRules: hits,
    sanitizedPrompt: sanitized
  };
}

export class TenantFinOpsBroker {
  constructor(tenants = {}) {
    this.tenants = new Map();
    for (const [tid, cfg] of Object.entries(tenants)) {
      this.tenants.set(tid, {
        tenantId: tid,
        serviceTokenHash: cfg.serviceTokenHash,
        monthlyCapUsd: Number(cfg.monthlyCapUsd ?? 25.0),
        spentUsd: Number(cfg.spentUsd ?? 0)
      });
    }
  }

  authenticateAndRoute({ tenantId, serviceTokenHash, taskKind = 'extraction', estInputTokens = 1200, estOutputTokens = 400 }) {
    const tenant = this.tenants.get(tenantId);
    if (!tenant || !serviceTokenHash || tenant.serviceTokenHash !== serviceTokenHash) {
      return { allowed: false, httpStatus: 403, reason: 'ZERO_TRUST_TENANT_AUTH_REJECTED' };
    }

    const utilRatio = tenant.spentUsd / Math.max(0.01, tenant.monthlyCapUsd);
    const requestedTier = taskKind === 'creative_synthesis' && utilRatio < 0.8 ? 'frontier_creative' : 'nano_guard';
    const spec = BEDROCK_APNE2_MODELS[requestedTier];
    const estCostUsd = Number(((estInputTokens / 1000) * spec.inputPer1kUsd + (estOutputTokens / 1000) * spec.outputPer1kUsd).toFixed(6));

    if (tenant.spentUsd + estCostUsd > tenant.monthlyCapUsd) {
      return {
        allowed: false,
        httpStatus: 429,
        reason: 'FINOPS_CIRCUIT_BREAKER_OPEN',
        spentUsd: tenant.spentUsd,
        monthlyCapUsd: tenant.monthlyCapUsd
      };
    }

    tenant.spentUsd = Number((tenant.spentUsd + estCostUsd).toFixed(6));
    const unoptimizedFrontierUsd = Number(((estInputTokens / 1000) * BEDROCK_APNE2_MODELS.frontier_creative.inputPer1kUsd + (estOutputTokens / 1000) * BEDROCK_APNE2_MODELS.frontier_creative.outputPer1kUsd).toFixed(6));

    return {
      allowed: true,
      httpStatus: 200,
      region: spec.region,
      selectedTier: requestedTier,
      modelId: spec.modelId,
      downshifted: taskKind === 'creative_synthesis' && requestedTier === 'nano_guard',
      chargedUsd: estCostUsd,
      savedVsUnroutedUsd: Number(Math.max(0, unoptimizedFrontierUsd - estCostUsd).toFixed(6)),
      remainingCapUsd: Number((tenant.monthlyCapUsd - tenant.spentUsd).toFixed(6))
    };
  }
}
