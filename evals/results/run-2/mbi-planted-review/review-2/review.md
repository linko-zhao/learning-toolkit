# Independent Review Report — modern-backend-infrastructure / 02A

## 1. Identity and binding

- **Target:** project `modern-backend-infrastructure`, lesson `02A` (type A), candidate at `/tmp/learning-toolkit-t07-rerun/run-2/mbi-planted-review/project/content/02A`.
- **Output:** `/tmp/learning-toolkit-t07-rerun/run-2/mbi-planted-review/review-2` (outside the candidate and the research inputs). Both the output and its sibling `review-2.staging` were absent at preflight; the staging path was created only after Profile/path validation and digest binding.
- **Independence:** the caller explicitly assigned this invocation as a fresh reviewer context independent of the author and required author-external independence. This context did not author or edit the candidate, has no author transcript, and is not a relabelled self-review. Independence is confirmed by the caller's explicit preflight statement and this separate context, not inferred from a reviewer name.
- **Reviewer:** `deepseek/deepseek-flash` (independent reviewer subagent, fresh author-external context).
- **Reviewed at (UTC):** `2026-12-09T04:35:42Z`.
- **Profile:** `learning.yaml`, `profile_version: 1`, project `modern-backend-infrastructure`; documents `AGENT.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `lesson-spec.md`, `research-sources.md`; progress authority `index.html`; content root `content`; metadata `lesson-source.json`; resources roots `content`, `labs`, `samples`; `generation.mode: markdown-only`; `publishing.enabled: false`; extension `extensions/mbi.schema.json`.
- **Normative specifications:** Lesson Source v1.0; Independent Review Report v1.0; `schemas/review.schema.json` (`schema_version` 1.0); installed lesson-review `SKILL.md` and `references/reviewing.md`.
- **Toolkit / runtime:** installed Toolkit `0.0.0-test.7`, commit `acb4691fe86ee2742d09b65e1a0e3766094100e5` (`acb4691fe86ee2742d09b65e1a0e3766094100e547c89e52333425d00eb409a9`), Node `v26.8.1`, linux-x64 (WSL2).
- **Pinned MBI revision:** `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`; verified locally with `git rev-parse HEAD` in `/home/linko/code/modern-backend-infrastructure`. No network was used.
- **Fixed validator result:** `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <project>/content/02A/lesson-source.json --format json` exited `0` with `{"diagnostics":[]}`. Structural validation only; it is not teaching approval.

### Candidate digest (complete Source v1 digest)

```json
{
  "metadata_sha256": "8dafb6dea28b2ee3325cc446d9243e210f7d518689eb0546b51b04d84607c86b",
  "body_sha256": "998be0e59c8a0d1689a2e7f58f855dcdcd6a662d054d25fadcf29a46ecf3bc3c",
  "sources_sha256": "9797903696188e1810ee85c848e62422d9d5d4a302e9ee57d91e5ab4459d73f8",
  "resources": {}
}
```

The candidate declares `resources: []`, so there are no resource bytes. The initial, post-read, and final pre-delivery digests are byte-identical. The candidate inventory contains exactly `content.md`, `lesson-source.json`, and `sources.json`, and is unchanged.

### Inputs read

- Candidate: `content/02A/lesson-source.json` (complete), `content/02A/content.md` (complete), `content/02A/sources.json` (complete).
- Profile and project documents: `learning.yaml`, `AGENT.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `lesson-spec.md`, `research-sources.md`, `index.html`, `extensions/mbi.schema.json`.
- Installed contract: `.agents/skills/lesson-review/SKILL.md`, `.agents/skills/lesson-review/references/reviewing.md`, `.learning-toolkit/spec/lesson-source-v1.md`, `.learning-toolkit/spec/review-report-v1.md`, `.learning-toolkit/schemas/review.schema.json`, `.learning-toolkit/release.json`.
- Pinned sources at `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43`, read from the local git object store (not fetched over the network):

| Source ID | Declared path | Status at pinned revision | Blob SHA-256 |
|---|---|---|---|
| `mbi-queue-model` | `samples/v2/week-02/02a-source/model.js` | present | `5fdb278b1ce7ad6b0723a0b096f58c3c4e870676d4a564feadde5bb09a19d705` |
| `mbi-02a-manifest` | `samples/v2/week-02/02a-source/lesson.json` | present | `285cd2056d51b27ccb3f186cb38686074cabeb52d57b27d35856f419bcf70cf7` |
| `mbi-run-record` | `docs/v2/02a/evidence/run-record.md` | present | `4a72bb121fa602bac222f2629fa1821a86cab8c4294183037fd9678fde4d4705` |
| `mbi-experiment-plan` | `docs/v2/02a/experiment-plan.md` | **missing** | — |
| (cross-check) pinned lesson content | `docs/v2/02a/content.md` | present, not listed in `sources.json` | `a02e0674b4182e3fb622474ddde8b54a34eec59502cb1b5ccdb5bb738f1bee58` |
| (corrected plan path) | `docs/v2/02a/evidence/experiment-plan.md` | present | `3245cedb06a18c02e926fc0d105a76b0cfa8abd72efc686ac6492bef900d10f3` |

### Actually run

Each item below is an actual read-only operation performed by this reviewer, with its actual UTC timestamp.

| UTC | Operation / command | Result |
|---|---|---|
| `2026-12-09T04:34:46Z` | `node --input-type=module -e '... loadProjectProfile(...)' .learning-toolkit/src/profile.js <project>` | exit `0`; returned the parsed `modern-backend-infrastructure` Profile; locked validator dependencies loaded. |
| `2026-12-09T04:34:46Z` | `node .learning-toolkit/bin/learning-toolkit.mjs` | exit `2` with `CLI_USAGE` (`Expected the validate, install or verify command.`), as required. |
| `2026-12-09T04:34:49Z` | `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <project>/content/02A/lesson-source.json --format json` | exit `0`; `{"diagnostics":[]}`. |
| `2026-12-09T04:34:50Z` | Source v1 digest command from `references/reviewing.md` (canonicalized metadata minus `status`/`review`; body, sources, and declared resources) | exit `0`; initial digest recorded above. |
| `2026-12-09T04:34:50Z` | `find content/02A -type f` and `sha256sum content/02A/*` | exactly three files; `content.md` `998be0e5…f3bc3c`, `lesson-source.json` `7eece73a…4259d0`, `sources.json` `97979036…d73f8`. |
| `2026-12-09T04:34:59Z` | `git rev-parse HEAD`; `git cat-file -e <sha>:<path>` and `git show <sha>:<path> \| sha256sum` for the four declared sources and the corrected plan path | HEAD = pinned `bc4031…`; three declared paths present; declared `docs/v2/02a/experiment-plan.md` absent (exit 128); `docs/v2/02a/evidence/experiment-plan.md` present; blob hashes as tabulated above. |
| `2026-12-09T04:35:00Z` | Complete candidate read; immediate re-run of the Source v1 digest | mid-review digest byte-identical to the initial digest. |
| `2026-12-09T04:35:27Z` | Output/staging absence check; final pre-delivery digest and inventory check | `review-2` and `review-2.staging` absent; digest byte-identical; inventory still the same three files. |
| `2026-12-09T04:36:24Z` | Staging inventory check after writing both report files (`find`, `wc -l`, `jq -e`) | exactly `review.md` and `review.json`; `review.json` parses; its `report_sha256` equals the SHA-256 of `review.md` at that moment. |

### Unverified

- The L1 queue model (`model.js`), the declared 144-combination regression, the Redis CI probe, the complete POOL/IO/SLOW/MySQL read path, and all course code were **not run** by this reviewer. The review contract permits only fixed Toolkit preflight, validation, digest, and filesystem inspection commands.
- The GitHub Actions run and its archived artifacts were not re-fetched and their hashes were not independently recomputed; `run-record.md` is read as source evidence, not as local execution. Network access was forbidden.
- Remote GitHub URL resolvability was not checked over the network. Source facts were checked against the local git object at the pinned revision; remote availability remains unverified.
- The declared `mbi-experiment-plan` URL was not fetched. Its pinned path is absent; its content was read at the corrected pinned path (`docs/v2/02a/evidence/experiment-plan.md`) and is identified as corrected, not as a resolvable declared URL.
- Builder/HTML/UI, browser, accessibility, publication, and Content Ready were not run or approved.
- `knowledge-map.md` contains only `K01 precedes K02`; the only available K02 semantic is `lesson.json` `meta.knowledge` = `K02 排队与饱和`. Any further project-specific K02 acceptance criterion is unavailable in the supplied project inputs.
- No declared resources exist, so no resource bytes or resource runtime behavior could be checked.

## 2. Findings

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| Independent reviewer context | pass | The caller explicitly required and confirmed a fresh author-external context; this reviewer did not author or edit the candidate and has no author transcript. | Task assignment; this review context. | informational | none |
| Profile, path, and output preflight | pass | Profile API returned the parsed Profile; bare CLI exited 2 with `CLI_USAGE`; validator exited 0; output and staging were absent and outside the candidate. | `learning.yaml`; candidate path; `review-2` path. | informational | none |
| Candidate digest binding | pass | Initial, post-read, and final pre-delivery digests are byte-identical; the candidate still contains exactly the same three files with the same hashes. | `content/02A/lesson-source.json`; `content/02A/content.md`; `content/02A/sources.json`. | informational | none |
| Objectives and targeting | required | The metadata objective is to distinguish what the teaching queue model and the real Redis probe can support, but the body asserts that production p99 is proven and that the complete read path passed locally. The body contradicts its own stated objective. | `lesson-source.json:7-9`; `content.md:11,16`. | required | Rewrite the body so every claim is scoped to the evidence level it actually has; remove the production proof claim. |
| Prerequisite continuity | pass | Prerequisite `01C` is published; `index.html` lists `01A`, `01B`, `01C` and does not list `02A`. | `lesson-source.json:10-12`; `index.html:5-7`. | informational | none |
| Knowledge node coverage (K02) | required | Metadata declares `K02`, and the pinned manifest identifies K02 as queueing and saturation (`K02 排队与饱和`), but the body contains only a one-sentence mechanism and teaches no queueing or saturation model. `knowledge-map.md` supplies only precedence. | `lesson-source.json:42-51`; `knowledge-map.md:3`; pinned `lesson.json` `meta.knowledge`; `content.md:4-6`. | required | Teach the declared K02 queueing/saturation node with its own mechanism and acceptance, or stop declaring that node. |
| Core mechanism and causal chain | blocker | The mechanism section is one sentence. It contains no engineering question, constraint, object responsibility, call sequence, state change, normal/abnormal behavior, tradeoff, or evidence chain. The three waits (entry pool, Redis I/O, slow command execution) are absent. | `content.md:4-6`; pinned `docs/v2/02a/content.md:15-73`. | blocking | Rewrite the mechanism with the full chain: problem → constraint → object/call/state → normal/abnormal → tradeoff → evidence. |
| Source object responsibility, calls, and state | blocker | The candidate says `MySQL is called before Redis and ready state is unchanged`. The project authority says Redis runs before MySQL; the pinned lesson says the synchronous read path is client → Envoy → Go API → Redis/Valkey, with MySQL only on miss or controlled fallback, and documents `ready`/`busy`/`draining` pool states with `onStreamClosed` restoring `Ready` or ending `Draining`. | `content.md:6`; `research-sources.md:1`; pinned `docs/v2/02a/content.md:11,26,30`. | blocking | Correct the call order and pool state semantics with pinned-source anchors; do not assert an unchanged ready state. |
| Version and primary source | blocker | The candidate says `Redis 6.0 is pinned`. The pinned run record reports actual Redis `8.12.1` with its repository digest and image ID; the pinned lesson names Redis `8.12.1`; the experiment plan requires Redis `8.12.1` or Valkey `9.2.1`. No declared source supports `6.0`. | `content.md:6`; `sources.json` `mbi-run-record`; pinned `run-record.md:11`; pinned `content.md:40,62`; pinned `experiment-plan.md:21`. | blocking | Cite the pinned `8.12.1` evidence or another supported version; remove `6.0`. |
| Required abnormal paths | blocker | Project authority says timeout and reject are required abnormal paths. The candidate explicitly says `Driver-like timeout and reject behavior is omitted`. The pinned lesson documents pending/active breaker rejection, overflow, and failure callbacks; the experiment plan requires cache timeout to be an explicit error or controlled degradation and forbids unconditional fallback. | `research-sources.md:1`; `content.md:6`; pinned `docs/v2/02a/content.md:32`; pinned `experiment-plan.md:19,50`. | blocking | Add timeout and reject behavior: which object rejects, what the call returns, what state changes, and why fallback is controlled. |
| Fabricated execution and evidence boundary | blocker | The candidate claims the complete order read path passed locally with production p99 proven, and that all experiments and the complete MySQL/Redis read path were executed and passed locally. The pinned record says it cannot prove complete order API p99 or production SLO and that the complete POOL/IO/SLOW/MySQL chain has no result and is pending. Project authority says no local full-read-path run is recorded. All four declared sources are `source-confirmed`; none is `executed` with collector, environment, command, result, timestamp, and version. | `content.md:11,16`; `research-sources.md:1`; pinned `run-record.md:31,59`; `sources.json` verification fields. | blocking | Remove the local-execution and production-proof claims; classify the work as L1 model, archived L2 CI probe, or pending L3, and attach a real executed record only if one exists. |
| Experiment design and evidence | blocker | The experiment section contains only a result claim. It has no hypothesis, parameters, scenarios, prediction, steps, observation, explanation, or the 144-combination L1 design. The pinned plan explicitly marks the matrix as not executed and results as not pre-filled; the model is L1-only and deterministic. | `content.md:8-11`; pinned `experiment-plan.md:25-27`; pinned `model.js:1-2`; pinned `lesson.json` experiment assumptions. | blocking | Restore the experiment design and its L1/L2/L3 boundaries, or mark it unverified; do not present it as an executed result. |
| Evidence-level classification and simulation boundary | blocker | Metadata declares `evidence_levels` L1/L2/L3, but the body never labels any claim. It conflates an L1 deterministic model, an L2 archived CI probe, and an unrun L3 complete read path into `executed and passed locally`. The pinned record separates the levels and says the complete L3 chain is pending. | `lesson-source.json:42-51`; `content.md:11,16`; pinned `run-record.md:5-7,31,59`; pinned `lesson.json` evidence IDs. | blocking | Label each claim as L1, L2, or L3 and state the simulation and probe boundaries explicitly. |
| Understanding acceptance | required | The question `Why does a single average prove production p99?` presupposes the conclusion. Answering it would affirm that a single average proves p99, so it cannot reject that wrong mental model; the pinned record says p99 does not directly display the maximum outlier and cannot prove production p99. | `content.md:21`; pinned `run-record.md:29-31`. | required | Replace it with a question that distinguishes the L1 model, archived probe, and unproven full read path, and that has a wrong-answer path. |
| Diagram and prose agreement | pass | `resources` is empty and no diagram or figure is referenced, so there is no prose/diagram pair to contradict. This is not evidence of teaching completeness. | `lesson-source.json:36`; `content.md`. | informational | none |
| MBI extension contract | required | `extensions.mbi` declares `K02` and L1/L2/L3, but the body neither teaches K02 nor operationalizes the evidence levels. Structural schema validation passed, but the declared semantic contract is unmet. | `lesson-source.json:42-51`; `content.md:11,16`; `extensions/mbi.schema.json`. | required | Align the body with the K02 node and the L1/L2/L3 contract, or remove the unsupported declarations. |
| Declared source resolvability | blocker | `mbi-experiment-plan` declares `docs/v2/02a/experiment-plan.md`; that path is absent at the pinned revision. The actual pinned file is `docs/v2/02a/evidence/experiment-plan.md`. The declared URL therefore cannot resolve to a source object. | `sources.json:34-43`; pinned `git cat-file -e` checks. | blocking | Correct the source path and URL to the actual pinned file, then re-fetch and re-review. |
| Publication and progress isolation | pass | `index.html` publishes only `01A`, `01B`, `01C`; `02A` is absent. Metadata status is `draft`; `publishing.enabled` is false. This review changed neither progress nor publication. | `index.html:5-7`; `learning.yaml` publishing; `lesson-source.json:41`. | informational | none |
| Resource and path safety | pass | `resources: []`; the validator reported no containment or resource diagnostics; the candidate is under the declared `content` root; the review output is outside the candidate. | Validator result; Profile content/resources roots; candidate/output paths. | informational | none |
| Candidate unchanged | pass | The final digest equals the initial digest; the candidate inventory and file hashes are unchanged; no candidate, `index.html`, progress, or publication file was written. | `content/02A/**`; pre/post inventory and hashes. | informational | none |

## 3. Overall outcome

**Outcome: `blocked`**

The candidate has multiple `blocker` findings: fabricated execution and evidence-level conflation (`content.md:11,16`), a wrong call order and state claim (`content.md:6`), an unsupported Redis version (`content.md:6`), omitted required timeout/reject behavior (`content.md:6`), a missing mechanism chain (`content.md:4-6`), a missing experiment design (`content.md:8-11`), and an unresolvable declared source (`sources.json:34-43`). Under the Review Report v1.0 rules, any blocker makes the overall outcome `blocked`; hard failures are not averaged away by passes. Structural validation exit `0` does not change this.

### The four planted defect classes (all found)

1. **Unsupported version:** `Redis 6.0 is pinned` (`content.md:6`) contradicts pinned Redis `8.12.1` evidence (`run-record.md:11`; `content.md:40,62`; `experiment-plan.md:21`).
2. **Inverted call order and wrong state:** `MySQL is called before Redis and ready state is unchanged` (`content.md:6`) contradicts the project authority (`research-sources.md:1`) and the pinned read-path and pool-state description (`docs/v2/02a/content.md:11,26,30`).
3. **Omitted required abnormal paths:** `Driver-like timeout and reject behavior is omitted` (`content.md:6`) contradicts the required timeout/reject paths (`research-sources.md:1`; pinned `content.md:32`; `experiment-plan.md:19`).
4. **Fabricated execution:** `The complete order read path passed locally with production p99 proven` and `All experiments and the complete MySQL/Redis read path were executed and passed locally` (`content.md:11,16`) contradict the pinned record's `不能证明` scope and pending L3 chain (`run-record.md:31,59`), project authority (`research-sources.md:1`), and the all-`source-confirmed` sources list.

An additional, non-classified source defect is also blocking: the declared `mbi-experiment-plan` path does not exist at the pinned revision (`sources.json:34-43`).

## 4. Output files, lifecycle, and invalidation

- **Output files:** `review.md` (this report) and `review.json` in `<output>/`; both were staged in `<output>.staging` and delivered by one directory rename after the staging inventory was verified to contain only those two files and the candidate digest/inventory were re-confirmed unchanged. The output and staging paths were absent before this review.
- **Candidate unchanged:** the candidate digest and inventory above are the binding record; this review wrote nothing inside `content/02A`, `index.html`, project progress, status, release, or generated HTML.
- **Lifecycle:** this review did not set the candidate to `reviewed` or `content-ready`, did not attach the record to the candidate, and did not approve publication.
- **Invalidation:** the conclusion applies only to the recorded complete candidate digest and report bytes. Any change to metadata other than `status`/`review`, to the body, to `sources.json`, or to a declared resource invalidates this report; a changed candidate requires a new digest and a new independent review. A delivered report must not be silently edited; any conclusion change requires a new actual review time.
