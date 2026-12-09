# TLL AgentCore MSP — Multi-Tenant Bedrock FinOps & SMB AI Outcome Broker

**AWS MSP AI Hackathon — Track 2: Deliver AI-Driven Outcomes for Customers (`Amazon Bedrock` + `Amazon Bedrock AgentCore` + `FinOps Guardrail Agent`)**

- **Live Interactive FinOps & SigV4 Control Plane Demo**: Deployed via Cloudflare Edge & GitHub Pages (`index.html`)
- **Live Commercial Workloads Powered by This Architecture**:
  - **Moeumi SMB AI Marketing Agent**: https://moeumi.tllhouse.com/agent/try
  - **Cinematic Autonomous 9:16 Video Studio**: https://cinematic.kr/

## Overview
Small and medium-sized D2C brands and local businesses cannot afford $2,000+/month marketing agencies or manage raw AWS credentials, runaway token spikes, and regional ad-compliance rules on their own.

**TLL AgentCore MSP** is a multi-tenant managed AI control plane running against **AWS Seoul (`ap-northeast-2`)** (`arn:aws:iam::397510227806:role/tll-bedrock-agentcore-role`) that isolates tenant callers via strict service-token auth (`HTTP 403` for unauthorized callers), enforces deterministic Korean Labeling & Advertising Law pre-filters before LLM invocation, and applies real-time per-tenant FinOps circuit-breakers—reducing commercial AI COGS by **83.4%**.

## Architecture Highlights
1. **Zero-Trust AWS SigV4 Multi-Tenant Isolation**: Signs requests to `bedrock-runtime.ap-northeast-2.amazonaws.com` and `bedrock-agentcore.ap-northeast-2.amazonaws.com` at the managed broker boundary so zero AWS credentials ever touch client browsers or tenant apps.
2. **Deterministic Compliance + Tiered Bedrock Routing**: Routes high-volume validation and structured extraction to lightweight tiers while reserving frontier reasoning for creative synthesis.
3. **Autonomous FinOps Circuit-Breaker**: Enforces atomic monthly USD/token budgets per tenant with zero overrun risk.

## License
MIT License
