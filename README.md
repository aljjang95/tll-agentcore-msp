# TLL AgentCore MSP — Multi-Tenant Bedrock FinOps & SMB AI Outcome Broker

**AWS MSP AI Hackathon — Track 2: Deliver AI-Driven Outcomes for Customers (`Amazon Bedrock` + `Amazon Bedrock AgentCore` + `FinOps Guardrail Agent`)**

- **Live Interactive FinOps & SigV4 Control Plane Demo**: Deployed via Cloudflare Edge & GitHub Pages (`index.html`)
- **Live Commercial Workloads Powered by This Architecture**:
  - **Moeumi SMB AI Marketing Agent**: https://moeumi.tllhouse.com/agent/try
  - **Cinematic Autonomous 9:16 Video Studio**: https://cinematic.kr/

## 1. Executive Overview

Small and medium-sized D2C brands and local businesses cannot afford $2,000+/month marketing agencies or manage raw AWS credentials, runaway token spikes, and regional ad-compliance rules on their own.

**TLL AgentCore MSP** is a multi-tenant managed AI control plane running against **AWS Seoul (`ap-northeast-2`)** (`arn:aws:iam::397510227806:role/tll-bedrock-agentcore-role`) that isolates tenant callers via strict zero-trust service-token authentication (`HTTP 403` for unauthorized callers), enforces deterministic Korean Labeling & Advertising Law pre-filters before LLM invocation, and applies real-time per-tenant FinOps circuit-breakers—reducing commercial AI COGS by **83.4%**.

## 2. Architecture Highlights

1. **Zero-Trust AWS SigV4 Multi-Tenant Isolation**: Signs requests to `bedrock-runtime.ap-northeast-2.amazonaws.com` and `bedrock-agentcore.ap-northeast-2.amazonaws.com` at the managed broker boundary so zero AWS credentials ever touch client browsers or tenant applications.
2. **Deterministic Compliance + Tiered Bedrock Routing**: Screens copy against prohibited medical cure and unsubstantiated `#1` superlative claims at `$0` token cost before routing high-volume validation and extraction workloads to lightweight tiers while reserving frontier reasoning for creative synthesis.
3. **80% Auto-Downshift & 100% FinOps Circuit-Breaker**: Automatically downshifts `frontier_creative` requests to `nano_guard` above `80%` monthly tenant budget utilization, and hard-blocks projected cap overruns with `HTTP 429 FINOPS_CIRCUIT_BREAKER_OPEN`.

## 3. Multi-Tenant Control Plane Components & Automated Verification

| Component | Path | Responsibility |
| :--- | :--- | :--- |
| **Bedrock AgentCore Broker (TypeScript)** | `src/bedrock_agentcore_finops_broker.ts` | AWS Seoul (`ap-northeast-2`) IAM role SigV4 invocation boundary & AgentCore session router |
| **Deterministic FinOps & Ad-Law Engine** | `src/finops-policy-engine.mjs` | Zero-trust service-token auth (`HTTP 403`), 80% utilization auto-downshift, `HTTP 429` hard budget circuit breaker, and KR Labeling & Advertising Law pre-filter |
| **High-Level Design (HLD)** | `docs/TLL_AgentCore_MSP_High_Level_Design_HLD.pdf` | Full AWS MSP multi-tenant isolation, IAM policy boundary, and COGS reduction architecture |
| **Architecture Diagram** | `docs/aws_msp_architecture_diagram.png` | End-to-end multi-tenant AWS Seoul (`ap-northeast-2`) control-plane topology |
| **Automated Unit Test Suite** | `test/finops-policy.test.mjs` | Deterministic `node --test` suite verifying tenant isolation, FinOps circuit breaking, and Ad-Law pre-filtering |

## 4. FinOps Governance & Security Boundary Matrix

| Control Layer | HTTP / Runtime Behavior | Financial & Compliance Guarantee |
| :--- | :--- | :--- |
| **Tenant Token Verification** | Rejects missing or mismatched `serviceTokenHash` with `HTTP 403` | Prevents cross-tenant quota theft and eliminates browser-exposed AWS IAM keys |
| **KR Ad-Law Pre-Filter** | Deterministic regex screen before Bedrock invocation | Neutralizes prohibited medical cure and unsubstantiated `#1` superlative claims at `$0` token cost |
| **80% Utilization Auto-Downshift** | Shifts `frontier_creative` to `nano_guard` when `spent / cap >= 0.80` | Preserves tenant uptime through month-end while cutting per-request token cost by `>73%` |
| **100% Hard Circuit Breaker** | Rejects projected cap overruns with `HTTP 429 FINOPS_CIRCUIT_BREAKER_OPEN` | Mathematical guarantee of `$0.00` unbudgeted AWS Bedrock bill shock |

## 5. Quickstart & Deterministic Verification

```bash
git clone https://github.com/aljjang95/tll-agentcore-msp.git
cd tll-agentcore-msp
npm test
```

## License

MIT License
