1. **Angle and title.** Close the unfinished experiment: use a workshop sandbox to obtain the real embeddings missing from part 4. The comparison script explicitly says, **"only the Titan calls go to real AWS"** (`aws-emulator-labs/04-semantic-search/bedrock_compare.py`, introduction).

   Recommended title: **"Real Bedrock embeddings in a free AWS workshop sandbox"**.

   The planned title promises three articles: sandbox discovery, IAM exploration, and emulator comparison. Keep sandbox access as the practical route to one concrete result, not the main spectacle.

   Below, **E** means `evidence/aws-sandbox/2026-12-25/`.

2. **Outline, in order.**
   - **The request that previously failed:** the emulator's "No model runs" response — `content/drafts/2026-12-21-aws-emulator-bai-4-en.md`, opening.
   - **Getting a temporary workshop account:** access steps, timer, workshop choice — `knowledge/domain/aws-programs.md`, sandbox section, plus `E/raw-shots/01-event-dashboard.png`.
   - **Check permissions before planning the lab:** operation-level successes and denials — `E/probe-readonly.txt`, both policy JSON files.
   - **Replace only the embedding step:** diagram the real Bedrock endpoint and local vector storage separately — `E/log.md`, comparison section, and `bedrock_compare.py`.
   - **What changed, and what remains untested:** ranks, client-observed timing, limitations, reproducible commands — `E/bge-vs-titan-run{1,2}.txt`.

3. **Cut or defer.** Move the Quick connector walkthrough, tool inventory, regional-availability chat, Nova greeting, and detailed Smart approvals investigation elsewhere. Retain only a short approval warning if Quick appears at all.

   Avoid a model leaderboard. The recorded result is **"hits in top 3: BGE 8/8, Titan 8/8"** (`E/bge-vs-titan-run2.txt`), not evidence that one model is generally better. Keep the counterexample where Titan ranks trail shoes above the headlamp.

4. **Weak or misleading claims to fix.**
   - **"Part 4 rerun on AWS":** misleading. The script says **"Vectors for both live in S3 Vectors on the emulator."** Call this a hybrid embedding experiment, not an AWS deployment.
   - **"Everything outside us-east-1 is blocked":** too broad. `policy-ws-default.json` explicitly exempts `"bedrock:Invoke*"` and numerous other actions from that regional deny. Describe this statement precisely, without implying those exceptions grant access.
   - **Service-wide permission claims:** report tested operations, not "Lambda unavailable" or blanket S3 access. Policy action names alone are not successful execution.
   - **Listing denial explanation:** keep the resource-scope diagnosis provisional until checked against AWS's authorization reference.
   - **"Median":** the script uses `sorted(...)[n // 2]`, selecting the upper middle observation. Recalculate the conventional median before publication.
   - **"Free", no-card requirement, weekly quota, deletion:** attach dated primary-source quotations. The local knowledge note is a research pointer, not the underlying source.

5. **Publication risks.** Screenshot 24 visibly contains an account ID and account-bearing ARNs. Redact these, email addresses, access codes, credential panels, and authentication URLs throughout images and clips.

   **"Always ask"** appears in screenshot 21, while **"Smart approvals approved this"** appears in `quick-q2-run-script.txt`. This supports an observed automatic approval, not a proven security bypass or universal precedence rule. Avoid either claim without controlled testing.

   Verify that the accepted workshop terms permit the additional experiment. Do not suggest IAM permission itself establishes contractual permission.

6. **Before expiry, prioritize:**
   - An independent rerun with endpoint separation, model settings, catalog checksum, code revision, complete errors, and per-query timings preserved.
   - Capture the authoritative expiry clock and applicable FAQ/terms.
   - Only if retaining the approval claim, compare the same harmless read-only script under Smart and explicit-confirmation modes.

   **Chưa có nguồn (unverified):** current terms and general approval semantics. No files changed, network commands run, or live measurements repeated.
