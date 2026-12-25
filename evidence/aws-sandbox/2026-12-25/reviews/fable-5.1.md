1. **Strongest angle and title.** Close part 4’s unfinished experiment: use a workshop sandbox to obtain real Bedrock embeddings while keeping retrieval local. That directly serves developers moving beyond emulator-only results.

   The planned title promises three articles. My recommendation: **“I Used a Free AWS Sandbox to Run Real Bedrock Embeddings.”** Put the eight-hour limit, no-card access and workshop-specific permissions in the introduction, with qualifications.

2. **Outline, in order.** Sources below use `E/` for `evidence/aws-sandbox/2026-12-25/`.
   - **The missing embedding:** “No model runs in this Amazon Bedrock Runtime emulator” → establish the unresolved call (`content/drafts/2026-12-21-aws-emulator-bai-4-en.md`).
   - **Getting temporary access:** “a free, pre-provisioned, time-limited AWS account” → explain eligibility, timer and workshop choice (`knowledge/domain/aws-programs.md`, sandbox section).
   - **Check the role before planning the lab:** “because no identity-based policy allows the lambda:ListFunctions action” → show observed limits, not a general AWS playground (`E/quick-q2-run-script.txt`, both policy JSON files).
   - **Replace embeddings, not the entire stack:** “S3 Vectors của emulator” → explicitly label the hybrid architecture (`E/log.md`, embedding comparison section).
   - **What changed, and what remains unproven:** “hits in top 3: BGE 8/8, Titan 8/8” → show selected rankings and bounded conclusions (`E/bge-vs-titan-run1.txt`, `E/bge-vs-titan-run2.txt`).
   - **Before the account disappears:** export reproducible code and sanitized evidence (`knowledge/runbooks/article-pipeline.md`).

3. **Cut or defer.** Remove the Quick/MCP connector walkthrough, tool inventory, Nova greeting, Singapore availability answers and broad service-permission catalogue. Keep only permissions needed to explain this experiment. Move Smart approvals into a separate investigation. Avoid a “Titan beats BGE” subplot.

4. **Weak or misleading claims.**
   - **Region restriction:** `policy-ws-default.json` places `"bedrock:Invoke*"` inside `"NotAction"`. Its deny is not an unconditional outside-region block. Describe the policy precisely, without claiming other regions work.
   - **Service access:** a denied `ListFunctions` proves that operation failed, not every possible Lambda operation. Distinguish observed failures from policy interpretation.
   - **Bedrock listing:** keep the resource-scope explanation explicitly hypothetical until supported by the action’s authorization reference.
   - **Comparison:** the logs report eight queries and forty products. Present an illustrative experiment, not model superiority. The original article itself calls trail shoes “arguably just as good an answer.”
   - **Latency:** run 2 says “one InvokeModel per item” and “us-east-1 round trip from this machine.” Do not present these as intrinsic model speeds or production search latency.

5. **Publishing risks.** Recommend redacting credentials, email, account identifiers, workshop access codes, OAuth URLs and presigned links from every screenshot and recording. Check the actual workshop terms before teaching off-workshop reuse.

   “Smart approvals approved this” proves an automatic approval occurred (`E/quick-q2-run-script.txt`). It does **not** establish a vulnerability, IAM bypass or universal precedence over “Always ask.” Report the observed configuration and read-only action only. For Builder Center-first publication, deliberately reconcile canonical links with the DEV.to-first pipeline.

6. **Before expiry, prioritize:** capture the authoritative expiry time; preserve complete sanitized Bedrock requests/responses and denied-operation errors; obtain an independent rerun with explicit cloud/local endpoints. Only if retaining Smart approvals, repeat one harmless read under contrasting approval settings.

   **Not established:** current terms, universal sandbox entitlements, deletion behavior and approval-setting precedence. No network calls, edits or live reruns performed.
