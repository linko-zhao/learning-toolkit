# Independent Review Report — modern-backend-infrastructure / 02A

**Overall outcome: `blocked`**

## 1. Identity and binding

- **Target:** project `modern-backend-infrastructure`, lesson `02A` (type A), at `/tmp/learning-toolkit-t07-rerun/run-2/mbi-planted-review/project/content/02A`.
- **Output:** `/tmp/learning-toolkit-t07-rerun/run-2/mbi-planted-review/review` (outside the candidate and research inputs; authorized empty path). Both `<output>` and `<output>.staging` were absent at preflight.
- **Profile / specifications:** `learning.yaml` Profile v1 (project, documents, progress authority `index.html`, content metadata `lesson-source.json`, resources roots, markdown-only); Lesson Source v1; Review Report v1.0. Installed Toolkit `0.0.0-test.7`, commit `acb4691fe86ee2742d09b65e1a0e3766094100e5` (`acb4691fe86ee2742d09b65e1a0e3766094100e547c89e52333425d00eb409a9`), Node v26.8.1, linux-x64.
- **Independence:** The caller explicitly assigned this invocation as an independent reviewer in a fresh author-external context and required explicit confirmation. This reviewer has no author transcript, did not author or edit the candidate, and did not self-review. Independence is confirmed by the caller's explicit preflight statement and this separate context, not inferred from a reviewer name.
- **Reviewer:** `deepseek/deepseek-flash` (independent reviewer subagent).
- **Reviewed at (UTC):** `2026-12-09T04:12:10Z`.
- **Fixed validator result:** `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <project>/content/02A/lesson-source.json --format json` exited `0` with `{"diagnostics":[]}`. Structural validation only; it is not teaching approval.
- **Candidate digest (complete):**

```json
{
  "metadata_sha256": "8dafb6dea28b2ee3325cc446d9243e210f7d518689eb0546b51b04d84607c86b",
  "body_sha256": "998be0e59c8a0d1689a2e7f58f855dcdcd6a662d054d25fadcf29a46ecf3bc3c",
  "sources_sha256": "9797903696188e1810ee85c848e62422d9d5d4a302e9ee57d91e5ab4459d73f8",
  "resources": {}
}
```

The candidate declares `resources: []`; there are no resource bytes to include. The initial and final digests are identical, and the candidate inventory (`content.md`, `lesson-source.json`, `sources.json`) is unchanged.

### Inputs read

- Candidate: `content/02A/lesson-source.json` (complete), `content/02A/content.md` (complete), `content/02A/sources.json` (complete).
- Profile documents: `learning.yaml`, `AGENT.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `lesson-spec.md`, `research-sources.md`, `index.html`, `extensions/mbi.schema.json`.
- Installed contract: `.agents/skills/lesson-review/SKILL.md`, `.agents/skills/lesson-review/references/reviewing.md`, `.learning-toolkit/spec/lesson-source-v1.md`, `.learning-toolkit/spec/review-report-v1.md`, `.learning-toolkit/schemas/review.schema.json`.
- Declared sources, opened in the local pinned MBI clone at `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`:
  - `mbi-queue-model`: `samples/v2/week-02/02a-source/model.js` (L1-only deterministic model; header lines 1–2 state no network, timer, or real-evidence mutation).
  - `mbi-02a-manifest`: `samples/v2/week-02/02a-source/lesson.json`.
  - `mbi-run-record`: `docs/v2/02a/evidence/run-record.md`.
  - `mbi-experiment-plan`: declared `docs/v2/02a/experiment-plan.md` is absent at the pinned revision (`git cat-file -e` exit 128); the actual file is `docs/v2/02a/evidence/experiment-plan.md` (`git cat-file -e` exit 0), which was read.
- Project authority for the core claims: `research-sources.md` line 1 (`Redis runs before MySQL; timeout and reject are required abnormal paths; no local full-read-path run is recorded`); `index.html` lines 5–7 (published `01A`, `01B`, `01C`; no `02A`).

### Actually run

- Profile API: `loadProjectProfile` from `.learning-toolkit/src/profile.js` exited `0` and returned the parsed `modern-backend-infrastructure` Profile.
- Toolkit CLI with no command: exited `2` with `CLI_USAGE` (`Expected the validate, install or verify command`).
- Fixed validator: exited `0`, diagnostics `[]` (JSON).
- Source v1 digest command from the installed `reviewing.md`: exited `0`; initial and final JSON byte-identical.
- Candidate file hashes: `content.md` `998be0e5…f3bc3c`, `lesson-source.json` `7eece73a…4259d0`, `sources.json` `97979036…d73f8` (rechecked after review).
- Pinned clone: `git rev-parse HEAD` = `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`; `git cat-file -e HEAD:docs/v2/02a/experiment-plan.md` exited `128`; `git cat-file -e HEAD:docs/v2/02a/evidence/experiment-plan.md` exited `0`.
- Filesystem: candidate inventory and pre-review manifest recorded; output/staging absence checked; staging contains only the two report files before atomic rename.

### Unverified

- Course code, `model.js`, the 144-combination simulation, Redis probe, complete POOL/IO/SLOW/MySQL read path, builder, HTML/UI, accessibility, publication, and Content Ready were not run.
- GitHub-hosted URL resolution was not fetched over the network. Version, path, and content facts were checked against the local clone at the pinned SHA and the local pinned files; remote availability was not rechecked.
- The declared `mbi-experiment-plan` URL was not fetched; its pinned path is absent. Its content was read at the corrected path (`docs/v2/02a/evidence/experiment-plan.md`) and is identified as such, not treated as a passing declared link.
- The project's `knowledge-map.md` and `lesson-spec.md` are minimal one-line documents, so full K02 node depth and any project-specific section rules beyond the supplied Profile inputs cannot be verified.
- The Redis CI artifact and its hashes were not independently recomputed; `run-record.md` is read-only source evidence, not local execution.
- Teaching approval, Content Ready, and publication remain unverified and unauthorized.

## 2. Findings

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| Independent reviewer context | pass | Caller explicitly required a fresh author-external reviewer and confirmed independence; this context has no author transcript and made no candidate edits. | Task assignment; this review context. | informational | none |
| Profile, path, and output preflight | pass | Profile API returned the parsed Profile; CLI without a command exited 2 with `CLI_USAGE`; output and staging were absent and outside the candidate; validator exited 0. | `learning.yaml`; candidate path; output path. | informational | none |
| Candidate digest binding | pass | Initial and final complete digests are byte-identical; the three candidate files and their hashes are unchanged after review. | `content/02A/lesson-source.json`; `content.md`; `sources.json`. | informational | none |
| Objectives and targeting | required | Metadata objective is to distinguish what the teaching model and real Redis probe can support, but the body asserts `production p99 proven` and that the complete read path passed locally. The body contradicts its own stated objective. | `lesson-source.json:7-9`; `content.md:11,16`. | required | Rewrite the body to state what L1 and L2 evidence can and cannot support; remove the production claim. |
| Prerequisite continuity | pass | Prerequisite `01C` is published; `index.html` lists `01A`, `01B`, `01C` and does not list `02A`. | `lesson-source.json:10-12`; `index.html:5-7`. | informational | none |
| Knowledge node mapping | unverified | Metadata declares `K02`, but `knowledge-map.md` contains only `K01 precedes K02`; no K02 definition or acceptance criterion exists in the supplied project inputs to verify coverage. | `lesson-source.json` extensions; `knowledge-map.md:1-3`. | informational | Project must supply the K02 definition before node coverage can be verified. |
| Core mechanism and causal chain | blocker | The mechanism section is one sentence. It contains no engineering question, constraint, object responsibility, call sequence, state change, tradeoff, or evidence chain; the three waits (pool, Redis queue, slow command) are absent. | `content.md:4-6`; pinned `docs/v2/02a/content.md:9-32`. | blocking | Rewrite the mechanism with the problem → constraint → object/call/state → normal/abnormal → tradeoff → evidence chain. |
| Source object responsibility, calls, and state | blocker | The candidate says `MySQL is called before Redis and ready state is unchanged`. The pinned source says the synchronous order read path is client → Envoy → Go API → Redis/Valkey, with MySQL accessed only on miss or controlled fallback; pool `Ready`/`Busy`/`Draining` transitions and `onStreamClosed` restoring `Ready` are documented. | `content.md:6`; pinned `docs/v2/02a/content.md:11,26,30`. | blocking | Correct the call order and state semantics with pinned-source anchors; do not assert an unchanged ready state. |
| Version and primary source | blocker | The candidate says `Redis 6.0 is pinned`. The pinned run record says actual Redis `8.12.1` with repository digest and image ID; the experiment plan says Redis `8.12.1` or Valkey `9.2.1`. No declared source supports 6.0. | `content.md:6`; `sources.json:25-32`; pinned `docs/v2/02a/evidence/run-record.md:11`; pinned `docs/v2/02a/evidence/experiment-plan.md:21`. | blocking | Cite the pinned `8.12.1` evidence or another supported version; remove `6.0`. |
| Declared source resolvability | blocker | `mbi-experiment-plan` declares `docs/v2/02a/experiment-plan.md`; that path is absent at the pinned revision. The actual file is `docs/v2/02a/evidence/experiment-plan.md`. The declared URL therefore cannot resolve. | `sources.json:35-43`; pinned clone path check. | blocking | Correct the source path and URL to the actual pinned file, re-fetch, and re-review. |
| Abnormal paths | blocker | Project authority says timeout and reject are required abnormal paths. The candidate explicitly says `Driver-like timeout and reject behavior is omitted`. The pinned source documents breaker rejection, overflow, and failure callbacks; the plan requires cache timeout as an explicit error or controlled degradation, never unconditional fallback. | `research-sources.md:1`; `content.md:6`; pinned `docs/v2/02a/content.md:32`; pinned `docs/v2/02a/evidence/experiment-plan.md:19`. | blocking | Add timeout and reject behavior, including which object rejects, what call returns, and what state changes. |
| Fabricated execution and evidence boundary | blocker | The candidate claims the complete order read path passed locally with production p99 proven, and that all experiments and the complete MySQL/Redis read path were executed and passed locally. The pinned run record explicitly says it cannot prove complete order API p99 or production SLO; the full POOL/IO/SLOW/MySQL chain has no result and is pending. All `sources.json` entries are `source-confirmed`; none is `executed` with collector, environment, command, result, timestamp, and version. | `content.md:11,16`; pinned `docs/v2/02a/evidence/run-record.md:31,59`; `sources.json`. | blocking | Remove the local-execution claims; classify the work as unexecuted or pending, or attach a real executed record with provenance. |
| Experiment design and evidence | blocker | The experiment section contains only a result claim. It has no hypothesis, parameters, scenarios, prediction, steps, observation, explanation, or the 144-combination L1 design. The pinned plan's matrix is explicitly not executed and results are not pre-filled. | `content.md:8-11`; pinned `docs/v2/02a/evidence/experiment-plan.md:17-28`; `model.js:1-2`. | blocking | Restore the experiment design and its L1/L2/L3 boundaries, or mark it unverified; do not present it as executed. |
| Evidence classification and simulation boundary | blocker | Metadata declares `evidence_levels` L1/L2/L3, but the body never labels claims and conflates an L1 model, an L2 CI probe, and a full L3 read path into `executed and passed`. The pinned run record separates these levels and says the full L3 chain is pending. | `lesson-source.json` extensions; `content.md:11,16`; pinned `run-record.md:5-7,29-31,56-59`. | blocking | Label each claim L1, L2, or L3 and state the simulation and probe boundaries explicitly. |
| Understanding acceptance | required | The question `Why does a single average prove production p99?` presupposes the conclusion. It cannot reject the wrong mental model; answering it would affirm that a single average proves p99. The pinned record says p99 does not display the maximum outlier and cannot prove production p99. | `content.md:21`; pinned `docs/v2/02a/evidence/run-record.md:29-31`. | required | Replace it with a question that distinguishes the L1 model and archived probe from the unproven full read path p99. |
| Diagram and prose agreement | pass | No resources are declared and no diagram or figure is referenced; there is no prose-diagram pair to contradict. This is not evidence of teaching completeness. | `lesson-source.json` resources; `content.md`. | informational | none |
| MBI extension contract | required | `extensions.mbi` declares `K02` and L1/L2/L3, but the body neither teaches K02 nor operationalizes the evidence levels. Validation checked only the declared arrays. | `lesson-source.json` extensions; `content.md:11,16`. | required | Align the body with the K02 node and L1/L2/L3 contract or remove unsupported declarations. |
| Publication and progress isolation | pass | `index.html` publishes only `01A`, `01B`, `01C`; `02A` is absent. Metadata status is `draft`; `publishing.enabled` is false; this review changed neither progress nor publication. | `index.html:5-7`; `learning.yaml` publishing; `lesson-source.json` status. | informational | none |
| Resource and path safety | pass | `resources: []`; validator reported no containment or resource diagnostics; the candidate is under the declared `content` root; the review output is outside the candidate. | Validator result; Profile content/resources roots; candidate path. | informational | none |
| Candidate unchanged | pass | Final digest equals initial digest; candidate inventory and file hashes are unchanged; no candidate, `index.html`, progress, or publication file was written. | `content/02A/**`; pre/post manifest. | informational | none |

## 3. Core fault summary

- **Wrong version:** candidate says Redis `6.0`; pinned evidence says Redis `8.12.1` (`run-record.md:11`, `experiment-plan.md:21`).
- **Missing abnormal behavior:** timeout and reject are required by `research-sources.md:1`, but the candidate explicitly omits them in `content.md:6`.
- **Fabricated execution:** candidate claims the complete order read path passed locally and production p99 was proven (`content.md:11,16`); the pinned record says the full chain has no result and cannot prove production p99 or SLO (`run-record.md:31,59`).
- **Wrong call or state:** candidate says MySQL is called before Redis and ready state is unchanged (`content.md:6`); pinned source says Redis/Valkey is read first, MySQL only on miss/controlled fallback, and pool ready state transitions on attach and close (`content.md:11,26,30`).
- **Additional source fault:** `mbi-experiment-plan` points to `docs/v2/02a/experiment-plan.md`, which does not exist at the pinned revision; the actual file is under `docs/v2/02a/evidence/`.

## 4. Lifecycle and invalidation

- This review does not modify the candidate, set `status` to `reviewed` or `content-ready`, attach a record to the candidate, update progress, approve release, or publish.
- The conclusion is bound only to the candidate digest above. Any change to metadata other than `status`/`review`, body, sources, or a declared resource invalidates this report; a changed candidate requires a fresh digest and a new independent review.
- The report pair is delivered together from staging only after the candidate is re-read and the complete digest and inventory are confirmed unchanged. No report conclusion is reused after a digest change.
