/**
 * TLL AgentCore MSP — Multi-Tenant Amazon Bedrock & Bedrock AgentCore FinOps Broker
 * AWS Region: ap-northeast-2 (Seoul) | AWS Account: 397510227806
 * Execution Role: arn:aws:iam::397510227806:role/tll-bedrock-agentcore-role
 */
import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from "@aws-sdk/client-bedrock-runtime";
import {
  BedrockAgentRuntimeClient,
  InvokeAgentCommand,
} from "@aws-sdk/client-bedrock-agent-runtime";
import { fromTemporaryCredentials } from "@aws-sdk/credential-providers";

export interface TenantQuotaState {
  tenantId: string;
  monthlyCapUsd: number;
  currentSpendUsd: number;
  allowedWorkloads: Array<"moeumi-ad-compliance" | "cinematic-storyboard">;
}

export interface BrokerInvokeRequest {
  tenantId: string;
  serviceToken: string;
  workload: "moeumi-ad-compliance" | "cinematic-storyboard";
  criticalCreativeStep: boolean;
  productCopyOrUrl: string;
  agentId?: string;
  agentAliasId?: string;
}

const AWS_REGION = process.env.AWS_REGION ?? "ap-northeast-2";
const AGENTCORE_ROLE_ARN =
  process.env.TLL_AGENTCORE_ROLE_ARN ??
  "arn:aws:iam::397510227806:role/tll-bedrock-agentcore-role";

const MODEL_HAIKU = "anthropic.claude-3-5-haiku-20241022-v1:0";
const MODEL_SONNET = "anthropic.claude-3-5-sonnet-20241022-v2:0";

const PROHIBITED_AD_PATTERNS: RegExp[] = [
  /100%\s*(완치|치료|보장)/i,
  /(암|당뇨|고혈압)\s*(특효|완치)/i,
  /부작용\s*0%/i,
  /식약처\s*무조건\s*승인/i,
];

const credentialsProvider = fromTemporaryCredentials({
  params: {
    RoleArn: AGENTCORE_ROLE_ARN,
    RoleSessionName: "tll-agentcore-msp-broker",
    DurationSeconds: 900,
  },
  clientConfig: { region: AWS_REGION },
});

export const bedrockRuntime = new BedrockRuntimeClient({
  region: AWS_REGION,
  credentials: credentialsProvider,
});

export const bedrockAgentCore = new BedrockAgentRuntimeClient({
  region: AWS_REGION,
  credentials: credentialsProvider,
});

export function selectFinOpsModelTier(
  quota: TenantQuotaState,
  criticalCreativeStep: boolean
): { action: "ALLOW" | "DOWNSHIFT" | "CIRCUIT_BREAK"; modelId: string; utilizationPct: number } {
  const utilizationPct = (quota.currentSpendUsd / Math.max(quota.monthlyCapUsd, 0.01)) * 100;
  if (utilizationPct >= 100) {
    return { action: "CIRCUIT_BREAK", modelId: "NONE", utilizationPct };
  }
  if (utilizationPct >= 80 && !criticalCreativeStep) {
    return { action: "DOWNSHIFT", modelId: MODEL_HAIKU, utilizationPct };
  }
  return {
    action: "ALLOW",
    modelId: criticalCreativeStep ? MODEL_SONNET : MODEL_HAIKU,
    utilizationPct,
  };
}

export async function invokeMspTenantOutcome(
  req: BrokerInvokeRequest,
  quota: TenantQuotaState,
  expectedServiceToken: string
) {
  if (!req.serviceToken || req.serviceToken !== expectedServiceToken) {
    return { status: 403, error: "FAIL_CLOSED_UNAUTHORIZED_TENANT_CALLER" };
  }

  const matchedViolation = PROHIBITED_AD_PATTERNS.find((rx) => rx.test(req.productCopyOrUrl));
  if (matchedViolation) {
    return {
      status: 422,
      error: "BLOCKED_BY_DETERMINISTIC_AD_LAW_PREFILTER",
      pattern: matchedViolation.source,
      llmTokensConsumed: 0,
    };
  }

  const finops = selectFinOpsModelTier(quota, req.criticalCreativeStep);
  if (finops.action === "CIRCUIT_BREAK") {
    return {
      status: 429,
      error: "FINOPS_HARD_CAP_CIRCUIT_BREAKER_ACTIVE",
      utilizationPct: Number(finops.utilizationPct.toFixed(2)),
    };
  }

  if (req.agentId && req.agentAliasId) {
    const agentCmd = new InvokeAgentCommand({
      agentId: req.agentId,
      agentAliasId: req.agentAliasId,
      sessionId: `${req.tenantId}-${Date.now()}`,
      inputText: `[Workload=${req.workload}] Generate compliant SMB campaign outcome for: ${req.productCopyOrUrl}`,
    });
    const agentResp = await bedrockAgentCore.send(agentCmd);
    let completionText = "";
    if (agentResp.completion) {
      for await (const chunk of agentResp.completion) {
        if (chunk.chunk?.bytes) {
          completionText += new TextDecoder().decode(chunk.chunk.bytes);
        }
      }
    }
    return {
      status: 200,
      engine: "Amazon Bedrock AgentCore",
      region: AWS_REGION,
      finopsAction: finops.action,
      output: completionText,
    };
  }

  const bodyPayload = JSON.stringify({
    anthropic_version: "bedrock-2023-05-31",
    max_tokens: 768,
    temperature: 0.3,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Generate ad-law-compliant Korean & English SMB marketing campaign JSON for: ${req.productCopyOrUrl}`,
          },
        ],
      },
    ],
  });

  const modelCmd = new InvokeModelCommand({
    modelId: finops.modelId,
    contentType: "application/json",
    accept: "application/json",
    body: new TextEncoder().encode(bodyPayload),
  });

  const modelResp = await bedrockRuntime.send(modelCmd);
  const decoded = JSON.parse(new TextDecoder().decode(modelResp.body));
  return {
    status: 200,
    engine: "Amazon Bedrock Runtime",
    region: AWS_REGION,
    modelId: finops.modelId,
    finopsAction: finops.action,
    output: decoded,
  };
}
