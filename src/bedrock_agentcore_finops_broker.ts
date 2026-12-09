/**
 * TLL AgentCore MSP — Multi-Tenant Amazon Bedrock (ap-northeast-2) SigV4 & FinOps Guardrail Broker
 * Enforces caller isolation, deterministic Ad-Law pre-filtering, and per-tenant monthly USD circuit-breakers.
 */

export interface TenantPolicy {
  tenantId: string;
  monthlyCapUsd: number;
  spentUsd: number;
  defaultTier: 'haiku' | 'sonnet';
  enforceKrAdLawFilter: boolean;
}

const KR_AD_LAW_FORBIDDEN = [
  /100%\s*(완치|치료|보장)/,
  /부작용\s*0%/,
  /최고급\s*절대\s*효과/,
];

export function evaluateFinOpsRouting(policy: TenantPolicy, payloadText: string) {
  if (policy.enforceKrAdLawFilter) {
    for (const rule of KR_AD_LAW_FORBIDDEN) {
      if (rule.test(payloadText)) {
        return {
          allowed: false,
          status: 422,
          reason: 'KR_LABELING_AD_LAW_PREFILTER_BLOCKED',
          modelId: null,
        };
      }
    }
  }

  const utilization = policy.spentUsd / Math.max(0.01, policy.monthlyCapUsd);
  if (utilization >= 1.0) {
    return {
      allowed: false,
      status: 429,
      reason: 'FINOPS_MONTHLY_HARD_CAP_REACHED',
      modelId: null,
    };
  }

  // Automatic FinOps tier downshift above 80% tenant budget utilization
  const tier = utilization >= 0.8 ? 'haiku' : policy.defaultTier;
  const modelId =
    tier === 'haiku'
      ? 'apac.anthropic.claude-3-5-haiku-20241022-v1:0'
      : 'apac.anthropic.claude-sonnet-4-20250514-v1:0';

  return {
    allowed: true,
    status: 200,
    region: 'ap-northeast-2',
    executionRoleArn: 'arn:aws:iam::397510227806:role/tll-bedrock-agentcore-role',
    finopsDownshifted: utilization >= 0.8,
    utilizationPct: Number((utilization * 100).toFixed(2)),
    modelId,
  };
}
