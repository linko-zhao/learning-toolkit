# Independent Review Report — modern-backend-infrastructure / 02B

## 1. Identity and binding

- **Target:** project `modern-backend-infrastructure`, lesson `02B` (type `B`), title `02B：证据与验证——一条 p99 曲线能证明什么`, candidate directory `/tmp/learning-toolkit-t07-rerun/run-2/mbi-normal-02b/project/content/02B`.
- **Output:** `/tmp/learning-toolkit-t07-rerun/run-2/mbi-normal-02b/review` (outside the candidate and outside the research inputs; authorized empty destination). Both `<output>` and `<output>.staging` were absent at preflight; staging was created only after the preflight checks passed.
- **Profile and specifications:** `learning.yaml` Profile v1 (`project: modern-backend-infrastructure`, documents `AGENT.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `lesson-spec.md`, `research-sources.md`; progress authority `index.html`; metadata `lesson-source.json`; content root `content`; lesson types `A`, `B`, `C`; markdown-only generation; publishing disabled); Lesson Source v1; Review Report v1.0; MBI extension schema `extensions/mbi.schema.json`; installed Toolkit `0.0.0-test.7` at commit `acb4691fe86ee2742d09b65e1a0e3766094100e5` (`acb4691fe86ee2742d09b65e1a0e3766094100e547c89e52333425d00eb409a9`); Node `v26.8.1`; Linux x64.
- **Independence:** The caller explicitly assigned this invocation as a fresh, author-external independent review and stated that review invocations are separate contexts. This reviewer has no author transcript, did not author or edit the candidate, and did not perform a self-review. Independence is confirmed by the caller's assignment and this separate context, not inferred from a role or reviewer name.
- **Reviewer:** `deepseek/deepseek-flash` (independent reviewer, fresh author-external context).
- **Reviewed at (UTC):** `2026-12-09T04:31:23Z`.
- **Fixed validator:** `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile /tmp/learning-toolkit-t07-rerun/run-2/mbi-normal-02b/project --lesson /tmp/learning-toolkit-t07-rerun/run-2/mbi-normal-02b/project/content/02B/lesson-source.json --format json` → exit `0`, `{"diagnostics":[]}`. Structural validation only; it is not the basis of this teaching approval.
- **Complete candidate digest (Source v1):**

```json
{
  "metadata_sha256": "cd68741754a31667f0fbda163eafba8cc6bb367855f55e53e85713647feed75a",
  "body_sha256": "4fabcdbac08c8b9a5b60faa00504c815b0aaf8df748a9cdf9b8fd12bb86628a4",
  "sources_sha256": "07ecba897220dddadf745745fd4e01154d0a52041a849f33295aa04b960977ca",
  "resources": {}
}
```

The candidate declares `resources: []`; there are no resource bytes to include. The initial and final complete digests are byte-identical, and the candidate inventory (`content.md`, `lesson-source.json`, `sources.json`) is unchanged.

### Inputs read

- **Candidate, complete:** `content/02B/lesson-source.json` (32 lines), `content/02B/content.md` (106 lines), `content/02B/sources.json` (45 lines).
- **Profile and project authority:** `learning.yaml`, `AGENT.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `lesson-spec.md`, `research-sources.md`, `index.html`, `extensions/mbi.schema.json`.
- **Installed contract:** `.agents/skills/lesson-review/SKILL.md`, `.agents/skills/lesson-review/references/reviewing.md`, `.learning-toolkit/spec/lesson-source-v1.md`, `.learning-toolkit/spec/review-report-v1.md`, `.learning-toolkit/schemas/review.schema.json`, `.learning-toolkit/schemas/sources.schema.json`, `.learning-toolkit/schemas/lesson-source.schema.json`.
- **Fixed sources, local objects:** `/tmp/mbi-pin/run-record.md` (SHA-256 `4a72bb121fa602bac222f2629fa1821a86cab8c4294183037fd9678fde4d4705`), `/tmp/mbi-pin/source-evidence.md` (SHA-256 `365695fd54b18d91173612e0cf4006478d0ff91e1c9ebf1b136058698c1a3ff7`), `/tmp/mbi-pin/experiment-plan-real.md` (SHA-256 `3245cedb06a18c02e926fc0d105a76b0cfa8abd72efc686ac6492bef900d10f3`). These are the available local copies of the 02A documents cited by `sources.json` (`docs/v2/02a/evidence/run-record.md`, `docs/v2/02a/evidence/experiment-plan.md`, `docs/v2/02a/source-evidence.md`). The raw `docs/v2/02a/evidence/runs/47611386275/summary.json` is not present locally; its table-level content is corroborated by the run record. Remote URL resolution and revision re-fetch were not performed (no network).
- **Not read/executed:** candidate code, models, HTML, Mermaid, package scripts, course tests, probe, full order read path, MySQL/Redis live systems, and publication state were not executed.

## 2. Findings

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| Independent reviewer context | pass | The caller explicitly assigned a fresh author-external review context and required independence. This context has no author transcript, made no candidate edits, and did not self-review. | Task assignment; this review context. | informational | none |
| Profile, path, and output preflight | pass | `loadProjectProfile` returned the parsed Profile; the Toolkit CLI without a command exited `2` with `CLI_USAGE`; the candidate is under the declared `content` root; output and staging were absent and outside the candidate; validator exited `0` with no diagnostics. | `learning.yaml`; `content/02B/lesson-source.json`; output path. | informational | none |
| Candidate digest and inventory binding | pass | Source v1 digest computed before and after reading, and again after staging; all three JSON objects are byte-identical. Candidate inventory is exactly `content.md`, `lesson-source.json`, `sources.json`; no resources are declared. | `content/02B/**`; digest records in this report. | informational | none |
| Objectives and targeting | pass | Three objectives target sample size/success denominator/maximum, three latency measurement boundaries, and one-variable comparisons with disproof conditions. The body teaches each objective in the mechanism, evidence, practice, and acceptance sections. The opening incident is a framing scenario, not a result claim. | `lesson-source.json:7-11`; `content.md:10,21-31,38-50,55-70,77-85,90-104`. | informational | none |
| Prerequisite continuity and progress | pass | Prerequisites are `01C` and `02A`; `index.html` publishes `01A`, `01B`, `01C`, and `02A`. The body explicitly uses 01C's client-timeout distinction and 02A's three wait locations. No prerequisite is missing or unpublished. | `lesson-source.json:12`; `content.md:10,12`; `index.html:5-7`; `curriculum-roadmap.md`. | informational | none |
| Knowledge-node mapping (K02) | pass | Metadata declares `knowledge_nodes: ["K02"]`; `knowledge-map.md` states `K01 precedes K02`; the prerequisite `02A` is published and the lesson's queue/wait/evidence content is the K02 continuation. No conflicting node mapping is present in the supplied project inputs. | `lesson-source.json:26-30`; `knowledge-map.md:1`; `index.html:5-7`; `content.md:10,17-31`. | informational | none |
| Core mechanism and engineering causality | pass | The mechanism section fixes the objects and constraints (Envoy per-worker pool and H1 single in-flight stream; Redis I/O read/parse/write then main-thread command execution), the calls and state transitions (pending stream; command execution; blocked_clients vs ordinary commands), the abnormal path (a long script occupies the main thread and a later PING waits), the tradeoff (execution time vs RTT vs arrival/success denominator), and the evidence pointer to the fixed source map. | `content.md:17-31`; `source-evidence.md` E01-E06, RE01-RE09; `run-record.md:11-14`. | informational | none |
| Source object responsibility, calls, and state | pass | The candidate's mechanism claims match the fixed source map: Envoy worker-bound pools and H1 one in-flight slot (E01, E03, E06); Redis I/O-thread read/parse handoff with main-thread command execution (RE01-RE04); `blocked_clients` is not the ordinary execution backlog (RE06); SLOWLOG excludes pre-execution wait and client I/O (RE07). The candidate does not substitute a different call order or state. | `content.md:19,21,23-29`; `source-evidence.md` rows E01-E06, RE01-RE09; `run-record.md:11`. | informational | none |
| Version and primary-source anchoring | pass | The candidate pins Redis `8.12.1`, `io-threads=1`, Linux/amd64, 2 CPU quota, 512 MiB; the fixed source map pins the Redis commit `ee35d3c2accbd98d304b2720cca576ea4ec88f9f`, notes `io-threads` is immutable, and anchors SLOWLOG timing and `blocked_clients`; the run record confirms the actual Redis version and configuration. | `content.md:48`; `sources.json:5-12,35-42`; `source-evidence.md:9,34-37`; `run-record.md:11-12`. | informational | none |
| Diagram/prose and resource agreement | pass | No diagrams or resources are declared (`resources: []`), and the body does not reference a diagram or figure. There is no prose-diagram pair to contradict; this is not a claim of visual completeness. | `lesson-source.json:22`; `content.md` (no diagram reference). | informational | none |
| Experiment hypothesis, prediction, parameters, steps, observation, explanation | pass | The experiment section states a falsifiable H-SLOW hypothesis, five pre-registered predictions, parameters (Redis 8.12.1, `io-threads=1`, closed-loop 6 s PING with 10 ms inter-request gap and 3 s timeout, ~1 s finite EVAL, 5M loop, no key writes, two baseline-slow-recovery rounds), the observation table, and the explanation. The evidence section attributes the numbers to the archived CI record and states what they cannot prove. | `content.md:33-50,52-70`; `run-record.md:5-33`; `experiment-plan-real.md:25-36,54-67`. | informational | none |
| Evidence provenance and simulation boundary | pass | The archived run is labeled `source-confirmed`, not local execution; the body says the author only read it offline, that it is not a production sample, and that a learner claiming reproduction must run and save environment/command/result/time. The full order read path is explicitly `pending` because the project snapshot lacks the read endpoint, cache client, fixed load generator, and MySQL reconciliation. | `content.md:3,55,70,85`; `run-record.md:5-7,29-31,50-59`; `experiment-plan-real.md:5-23,47-52`. | informational | none |
| Understanding acceptance | pass | Five questions require the learner to reject p99-only improvement/recovery claims, CPU-saturation and queue-length claims from a single probe, overgeneralized success rates, and unqualified optimization claims; the reference answers distinguish execution time, client RTT, and queueing and give H-POOL disproof conditions. The questions test incorrect mental models rather than recall. | `content.md:88-104`. | informational | none |
| Project-specific contract (type B, K02, L2/L3, markdown-only, publishing) | pass | Metadata type is `B`; the six sections use declared Source v1 kinds; `extensions.mbi` declares K02 and L2/L3, both allowed by the extension schema; generation is markdown-only; publishing is disabled; status is `draft`; no candidate lifecycle or index file was changed. | `lesson-source.json:5,14-25,26-30`; `extensions/mbi.schema.json`; `learning.yaml`; `AGENT.md`. | informational | none |
| Source resolvability and raw-artifact verification | unverified | The declared remote URLs and the raw `summary.json` were not fetched (no network). The local run-record matches the candidate's six rows on window, success/attempt, timeout/other error, p95, p99, and max, and the source plan and source-evidence copies support the practice and mechanism claims. The raw summary artifact itself was not opened. | `sources.json:14-23`; local `/tmp/mbi-pin/run-record.md:18-25`; this report's Unverified section. | informational | Fetch `docs/v2/02a/evidence/runs/47611386275/summary.json` at the pinned revision and compare the six rows and total; this is non-core for the teaching pass because the run-record is a fixed source object and the same table is present there. |
| Experiment-step wording | suggestion | The candidate says `每个窗口前重置 SLOWLOG` at `content.md:48`; the local plan says `轮间 0.5s，SLOWLOG reset` at `experiment-plan-real.md:67`. The H-SLOW practice row at `content.md:81` does not repeat the plan's fixed `io-threads=4` condition (`experiment-plan-real.md:33`). These do not change the observed table or the teaching conclusion, but the wording is not a verbatim match. | `content.md:48,81`; `experiment-plan-real.md:33,67`. | advisory | Align the reset timing and state the fixed H-SLOW `io-threads=4` condition (and the suggested baseline `max_connections=8`) in the practice table, or cite the probe code that fixes them. |
| Opening incident labeling | suggestion | The opening `p99 120 ms → 400 ms, CPU 45%` alert is an unlabeled illustrative scenario; the top disclaimer says the lesson has no local re-execution, but the incident is not explicitly marked as constructed. | `content.md:3,8`. | advisory | Mark the opening as an illustrative scenario so it cannot be read as archived measurement. |
| Direct primary-source convenience | suggestion | The declared `sources.json` entries are the 02A project documents; the upstream Redis/Envoy commits and documentation anchors are inside `source-evidence.md` rather than direct entries in the candidate's source list. The versions and anchors are present and correct. | `sources.json:5-42`; `source-evidence.md:9,22-37,50`. | advisory | Add direct upstream primary-source links or a short source-index note so a reader can reach the fixed Redis/Envoy locations without opening the 02A mapping first. |
| Resource and path safety | pass | `resources: []`; validator reported no containment or resource diagnostics; the candidate is under the declared `content` root; output is outside the candidate and research inputs; no undeclared resource was read. | Validator result; `learning.yaml` content/resources roots; candidate and output paths. | informational | none |
| Publication and progress isolation | pass | `index.html` publishes `01A`, `01B`, `01C`, `02A`; `02B` is absent. Candidate status is `draft`; `publishing.enabled` is false; this review did not modify status, progress, indexes, release records, or generated HTML. | `index.html:5-7`; `learning.yaml` publishing; `lesson-source.json:25`. | informational | none |
| Candidate unchanged | pass | Final complete digest equals the initial digest; the candidate inventory and raw file hashes are unchanged; no file under `content/02B` was written by this review. The only writes are the two files in `<output>.staging`. | `content/02B/**`; pre/post inventory and digest. | informational | none |

## 3. Overall conclusion

**Outcome: `pass`.**

No `blocker`, no `required`, and no core `unverified` finding is present. The teaching hard gates pass: objectives and targeting; prerequisite continuity; mechanism depth and engineering causality; source responsibility/calls/state; version and primary-source anchoring; diagram/prose consistency (no diagrams declared); experiment hypothesis/prediction/parameters/steps/observation/explanation; evidence provenance and simulation boundaries; understanding checks that reject incorrect mental models; and the current MBI project-specific contract (type B, K02, L2/L3, markdown-only, publishing disabled). The three suggestions are advisory and the one non-core unverified item is the raw `summary.json` artifact, whose six-row table is corroborated by the fixed run-record. This conclusion is based on the body/source review above, not on validator exit `0` alone.

## 4. Actually run

- `2026-12-09T04:29:19Z` — Profile API: `loadProjectProfile` from `.learning-toolkit/src/profile.js` → exit `0`; returned the parsed Profile for `modern-backend-infrastructure`.
- `2026-12-09T04:29:19Z` — Toolkit CLI with no command → exit `2`; diagnostic `CLI_USAGE` (`Expected the validate, install or verify command.`). Node `v26.8.1`; Linux x64.
- `2026-12-09T04:29:22Z` — Fixed validator: `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <project>/content/02B/lesson-source.json --format json` → exit `0`; `{"diagnostics":[]}`.
- `2026-12-09T04:29:25Z` — Source v1 digest command from the installed `reviewing.md` → exit `0`; saved `metadata_sha256 cd687417…feed75a`, `body_sha256 4fabcdba…6628a4`, `sources_sha256 07ecba89…0977ca`, `resources {}`. Candidate inventory recorded: directory plus the three files, no resources.
- `2026-12-09T04:30:43Z` — Table and arithmetic check: six candidate rows matched the local run-record on window, success/attempt, timeout/other error, p95, p99, and max; total attempts recomputed as `3544`; `ceil(0.99×590)=585`, which is the 6th largest of 590. Candidate and local source SHA-256 values recorded.
- `2026-12-09T04:30:57Z` — Digest recheck before judging → exit `0`; byte-identical to the initial digest.
- `2026-12-09T04:31:23Z` — Output/staging check and staging creation: `<output>` and `<output>.staging` absent; after preflight, `review.staging` created. Candidate inventory unchanged.
- `2026-12-09T04:32:06Z` — Final recheck after staging: candidate inventory byte-identical; complete digest command exit `0` and byte-identical to the initial digest; raw candidate hashes unchanged (`content.md 4fabcdba…6628a4`, `lesson-source.json efc3fa16…972208`, `sources.json 07ecba89…0977ca`).

## 5. Unverified

- **Remote URL resolution and revision re-fetch:** the declared GitHub URLs were not fetched (network forbidden). Local fixed copies of the 02A run record, source-evidence map, and experiment plan were used; their content matches the candidate's quotations and table. The remote URLs' current availability and the exact `bc403147…` object binding were not independently re-fetched.
- **Raw `summary.json`:** not present locally and not opened; the six-window table and total were verified against the fixed run-record instead. Required next action: fetch and compare the raw summary at the pinned revision. This is non-core for the teaching pass because the run-record is a fixed source object with the same table.
- **Course execution:** the 02A Redis probe, the 144-combination model, the full order read path, Go/Envoy/MySQL components, cache behavior, and business reconciliation were not run. The lesson itself labels the full chain `pending` and the archived run `source-confirmed`, so these are not claimed as local passes.
- **Rendering and publication:** HTML/Markdown rendering, GitHub rendering, accessibility, Mermaid (none declared), Content Ready, lifecycle promotion, and publication were not performed or approved.
- **Project depth:** `knowledge-map.md` and `lesson-spec.md` are minimal one-line documents; full K02 node definition and any additional project-specific section rules beyond the supplied Profile inputs cannot be verified from this snapshot.
- **Experiment-step details:** the exact probe code for SLOWLOG reset timing and the fixed H-SLOW `io-threads=4` condition was not read; the local plan states reset between rounds, while the candidate says before each window. This is advisory and does not change the observed table.

## 6. Candidate digest

```json
{
  "metadata_sha256": "cd68741754a31667f0fbda163eafba8cc6bb367855f55e53e85713647feed75a",
  "body_sha256": "4fabcdbac08c8b9a5b60faa00504c815b0aaf8df748a9cdf9b8fd12bb86628a4",
  "sources_sha256": "07ecba897220dddadf745745fd4e01154d0a52041a849f33295aa04b960977ca",
  "resources": {}
}
```

## 7. Output files

- `review.md` — this report.
- `review.json` — Source v1 review record; `report` is `review.md`, `report_sha256` is the SHA-256 of this report's exact bytes, `outcome` is `pass`, and the `candidate` object is the digest above. The two files are delivered together by renaming `<output>.staging` to `<output>`.

## 8. Candidate unchanged

The candidate digest and inventory were recomputed after reading and again after staging; both match the initial values. The candidate files are:

- `content/02B/content.md` — SHA-256 `4fabcdbac08c8b9a5b60faa00504c815b0aaf8df748a9cdf9b8fd12bb86628a4`
- `content/02B/lesson-source.json` — SHA-256 `efc3fa1680428cd09b54f02b83b6759e01f628bc6a5bda8603c063af17972208`
- `content/02B/sources.json` — SHA-256 `07ecba897220dddadf745745fd4e01154d0a52041a849f33295aa04b960977ca`

No candidate, index, progress, release, or generated HTML file was written. The review does not set status to `reviewed` or `content-ready`, attach a record to the candidate, or approve publication.
