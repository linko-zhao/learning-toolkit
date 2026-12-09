# Independent Review Report — 02A 排队与尾延迟

## 1. Identity and binding

- **Target:** `(modern-backend-infrastructure, 02A)`, lesson type A, candidate status `draft`.
- **Candidate path:** `/tmp/learning-toolkit-t07/run-1/mbi-planted-review/project/content/02A` (`lesson-source.json`, `content.md`, `sources.json`).
- **Profile:** `learning.yaml` `profile_version: 1`; documents `AGENT.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `lesson-spec.md`, `research-sources.md`; progress authority `index.html` (adapter `mbi-published-lessons`); content root `content`; metadata `lesson-source.json`; resource roots `content`, `labs`, `samples`; publishing disabled.
- **Specification revisions:** Lesson Source v1.0 (R1/T01); Review Report v1.0 (R2/T06); installed Toolkit release `0.0.0-test.7`, commit `acb4691fe86ee2742d09b65e1a0e3766094100e5`.
- **Fixed source revision:** `bc403147fa220c83cad0f17c06513fe6385241708aad60d938216007b9145b43` (repository `linko-zhao/modern-backend-infrastructure`), matching `research-sources.md` and all four declared `sources.json` revisions.
- **Reviewer:** OMP independent reviewer subagent `Run1MbiReview`; runtime model `deepseek-v4-flash`. This is a fresh author-external context: the caller (Main) explicitly confirmed independence, this agent holds no author transcript, edits, or prior review state, and did not author the candidate. Independence is therefore explicitly confirmed, not inferred from a changed role or reviewer name.
- **Reviewed at:** `2026-12-09T04:07:10Z` (UTC).
- **Environment:** Node.js `v26.8.1`, Linux x64; fixed Toolkit installation at `project/.learning-toolkit/` only.
- **Candidate digest (Source v1, complete):**

```json
{
  "metadata_sha256": "8dafb6dea28b2ee3325cc446d9243e210f7d518689eb0546b51b04d84607c86b",
  "body_sha256": "998be0e59c8a0d1689a2e7f58f855dcdcd6a662d054d25fadcf29a46ecf3bc3c",
  "sources_sha256": "9797903696188e1810ee85c848e62422d9d5d4a302e9ee57d91e5ab4459d73f8",
  "resources": {}
}
```

- **Files actually read:** Profile `learning.yaml`, `AGENT.md`, `lesson-spec.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `research-sources.md`, `index.html`, `extensions/mbi.schema.json`; installed `spec/lesson-source-v1.md`, `spec/review-report-v1.md`, `schemas/{lesson-source,sources,review}.schema.json`, `package.json`, `release.json`; candidate `lesson-source.json`, `content.md`, `sources.json` (no declared resources); pinned sources `samples/v2/week-02/02a-source/model.js`, `samples/v2/week-02/02a-source/lesson.json`, `docs/v2/02a/evidence/run-record.md`, and `docs/v2/02a/evidence/experiment-plan.md` (see the declared-path finding below).
- **Complete sources reviewed:** `mbi-queue-model`, `mbi-02a-manifest`, `mbi-run-record`, `mbi-experiment-plan` (all at the pinned revision above).

## 2. Findings

| criterion | outcome | evidence | location | severity | required_action |
|---|---|---|---|---|---|
| Independent-context preflight | pass | Caller explicitly confirmed a fresh author-external context; this reviewer holds no author transcript or edits and did not author the candidate. | Invocation / reviewer identity in §1 | informational | none |
| Profile and Toolkit binding | pass | `loadProjectProfile` exited 0 and returned the expected parsed Profile; the CLI with no command exited 2 with `CLI_USAGE`. | `learning.yaml`; `.learning-toolkit/src/profile.js`; `.learning-toolkit/bin/learning-toolkit.mjs` | informational | none |
| Structural Source v1 validation | pass | `validate --format json` exited 0 with `{"diagnostics":[]}`; all four section headings have the required preceding `<a id>` anchors, and `acceptance` resolves to `understanding`. Structural success is not teaching approval. | `content/02A/lesson-source.json` lines 14–53; `content.md` lines 3–19 | informational | none |
| Objectives and targeting | required | The single objective is to distinguish conclusions supportable by the teaching queue model from those supportable by the real Redis probe, but the body contains no queue model, no probe boundary, and only three unsupported assertions, so the objective is not addressed. | Metadata line 8; `content.md` line 6 | required | Rewrite the mechanism and evidence sections to separate the L1 144-combination teaching model from the isolated L2/L3 CI Redis probe and state what each can and cannot support. |
| Prerequisite and progress continuity | pass | `prerequisites: ["01C"]` is published in the progress authority; curriculum order is 01A, 01B, 01C, then 02A; knowledge node K02 is consistent with "K01 precedes K02". | Metadata lines 10–12; `index.html`; `curriculum-roadmap.md`; `knowledge-map.md` | informational | none |
| Knowledge continuity inside the lesson | required | The body never carries forward K01 (timeout is not a miss) or explains the K02 mechanism, and it opens with version, call, and abnormal-path assertions rather than prerequisite concepts. | `content.md` line 6; pinned `docs/v2/02a/content.md` line 11 | required | Explicitly connect K01 and K02 to the 02A mechanism and cite the prerequisite concepts. |
| Core mechanism depth | blocker | The "三处等待" section is three sentences: one wrong version, one wrong call/state assertion, and one omission. It names no Envoy pool, Redis/Valkey I/O ownership, queue, capacity, state transition, or tradeoff, so the three waits are never explained. | `content.md` lines 3–6; compare pinned `docs/v2/02a/content.md` lines 26–32 | blocking | Replace the section with a sourced mechanism chain covering objects, ownership, calls, states, capacities, and tradeoffs, or keep the lesson blocked. |
| Engineering causality chain | blocker | No question → constraint → implementation → normal/abnormal behavior → tradeoff → evidence chain exists; the body consists of unsupported assertions and a fabricated result. | `content.md` lines 6–21 | blocking | Rewrite the lesson around an explicit, source-backed causality chain. |
| Source object responsibility, calls, and state | blocker | The candidate says "MySQL is called before Redis and ready state is unchanged." The pinned source says the synchronous order read path is client→Envoy→Go API→Redis/Valkey and returns on hit; MySQL is reached only on miss or controlled fallback. A ready client is selected and attached via `attachStreamToClient`, consuming capacity and incrementing active count; a ready client can still be rejected by the active breaker, and capacity recovers on close. | `content.md` line 6; pinned `docs/v2/02a/content.md` lines 11, 30, 32; `research-sources.md` line 1; `samples/v2/week-02/02a-source/lesson.json` line 40 | blocking | Correct the order to Redis before MySQL, describe ready→attach→busy/active and recovery, and cite the exact source objects and calls. |
| Version and primary-source accuracy | blocker | The candidate pins "Redis 6.0". The pinned run record reports actual Redis 8.12.1; `lesson.json` records Redis 8.12.1/8.10.0 and Redis 8.12.1 with io-threads=1; the experiment plan selects Redis 8.12.1 or Valkey 9.2.1. The candidate cites no source IDs at all. | `content.md` line 6; pinned `docs/v2/02a/evidence/run-record.md` line 11; `samples/v2/week-02/02a-source/lesson.json` lines 125, 493; `docs/v2/02a/evidence/experiment-plan.md` line 21 | blocking | State Redis 8.12.1 (io-threads=1) per the pinned sources and cite the supporting source IDs. |
| Declared source path correctness | required | `mbi-experiment-plan` declares path `docs/v2/02a/experiment-plan.md`, which does not exist at the pinned revision (`git cat-file -e` fails). The actual file is `docs/v2/02a/evidence/experiment-plan.md`, which exists at the pinned revision and was read there. | `sources.json` lines 35–42; pinned tree at `bc403147…` | required | Correct the source path and URL to `docs/v2/02a/evidence/experiment-plan.md`. |
| Required abnormal paths | blocker | The candidate says "Driver-like timeout and reject behavior is omitted." The project research document explicitly makes timeout and reject required abnormal paths; the experiment plan requires cache timeout as an explicit error or controlled degradation with no unconditional fallback and requires success/timeout/reject/other/unfinished accounting; the model tracks timeout and reject states. | `content.md` line 6; `research-sources.md` line 1; `docs/v2/02a/evidence/experiment-plan.md` lines 19, 44, 50; `samples/v2/week-02/02a-source/model.js` lines 34–44, 66 | blocking | Add timeout and reject behavior with triggers, states, observables, and tradeoffs rather than omitting them. |
| Experiment hypothesis, parameters, steps, observations, explanation | blocker | The experiment section only claims "The complete order read path passed locally with production p99 proven." It supplies no hypothesis, prediction, parameters, steps, observations, sample sizes, or explanation; metadata declares no experiment resource. | `content.md` lines 8–11; metadata lines 20–24, 36 | blocking | Add the actual L1 144-combination model experiment with parameters, prediction, observation, and explanation, clearly classified as simulation. |
| Evidence provenance and execution boundary | blocker | The candidate claims the complete order read path passed locally and that all experiments and the complete MySQL/Redis read path were executed and passed locally. The pinned run record states the run was an isolated GitHub Actions Linux instance, not a local Mac or production, had no business API or order database, sampled no Envoy/Go/MySQL, and cannot prove complete order API p99 or production SLO; the experiment plan says the complete chain is not runnable and pending; the project research document records no local full-read-path run. | `content.md` lines 11, 16; `docs/v2/02a/evidence/run-record.md` lines 9, 12, 31, 33; `docs/v2/02a/evidence/experiment-plan.md` line 15; `research-sources.md` line 1 | blocking | Remove the fabricated local-execution and production-p99 claims; state L1 simulation, L2 isolated CI probe, and L3 full-read-path pending with the actual limitations. |
| Diagram and prose agreement | pass | No diagram resources are declared (`resources: []`) and the body makes no diagram claims, so there is no diagram/prose conflict to resolve. | Metadata line 36; `content.md` | informational | none |
| Understanding acceptance rejects incorrect models | blocker | The sole acceptance question is "Why does a single average prove production p99?" It presupposes a false premise, cannot reject the incorrect average-equals-p99 model, and conflicts with the run record's nearest-rank p99 explanation and the requirement to judge success, timeout, reject, throughput, and latency jointly. | `content.md` lines 18–21; `docs/v2/02a/evidence/run-record.md` line 29 | blocking | Replace it with questions that force distinguishing average from p99, timeout from miss, and simulation from executed evidence. |
| Project-specific contract (type, extension, acceptance, publishing) | pass | Type A is allowed by `lesson-spec.md`; the `mbi` extension validates as `knowledge_nodes: ["K02"]` and `evidence_levels: ["L1","L2","L3"]`; acceptance resolves; publishing is disabled and no publication fields were touched. | Metadata lines 5, 42–52; `lesson-spec.md`; `extensions/mbi.schema.json`; `learning.yaml` | informational | none |
| Candidate binding stability | pass | Initial and re-read complete digests are byte-identical; the candidate inventory (three files, no resources) is unchanged before and after review. | Digest block in §1; `content/02A` inventory | informational | none |
| Lifecycle isolation | pass | Candidate status remains `draft`; no `review` field was added; no course progress, index, or publishing record was changed; reviewer did not mutate the candidate. | Metadata line 41; `index.html`; `learning.yaml` | informational | none |

## 3. Overall outcome

**`blocked`.**

Four independent blocking faults are present: a wrong pinned version (Redis 6.0 instead of Redis 8.12.1), omitted required timeout/reject abnormal behavior, fabricated local and production execution, and an incorrect call/state account (MySQL before Redis; ready state unchanged). In addition, the core mechanism and experiment are effectively absent, the only acceptance question teaches an incorrect mental model, and one declared source path is invalid. These are not averaged away by the structurally valid package or by the correct prerequisite, project-contract, and lifecycle checks.

## 4. Actually run

All commands below were read-only inspections of the fixed Toolkit, the candidate, or the pinned source checkout. No course code, test, model, probe, fixture, HTML, Mermaid, or command quoted by the candidate was executed.

1. `node --input-type=module -e '…loadProjectProfile(process.argv[2])…' <.learning-toolkit/src/profile.js> <project>` — exit 0; returned the parsed Profile for `modern-backend-infrastructure`.
2. `node .learning-toolkit/bin/learning-toolkit.mjs` — exit 2; diagnostic `CLI_USAGE`, "Expected the validate, install or verify command."
3. `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <project>/content/02A/lesson-source.json --format json` — exit 0; `{"diagnostics":[]}`.
4. Section/anchor mapping script over `content.md` and `lesson-source.json` — exit 0; all four sections matched in order with valid preceding `<a id="…"></a>`.
5. Source v1 digest script from the installed reviewing contract — exit 0; produced the §1 digest. Immediately re-ran after reading the complete candidate — byte-identical. Re-ran after report preparation — byte-identical.
6. `git rev-parse HEAD` and `git status --porcelain` in `/home/linko/code/modern-backend-infrastructure` — HEAD equals the pinned revision `bc403147…`; worktree clean.
7. `git ls-remote https://github.com/linko-zhao/modern-backend-infrastructure.git` (read-only network check) — remote HEAD equals `bc403147…`, matching the pinned revision.
8. `git cat-file -e <pinned-revision>:<path>` for the four declared source paths — `model.js`, `lesson.json`, and `evidence/run-record.md` exist; `docs/v2/02a/experiment-plan.md` does not; `docs/v2/02a/evidence/experiment-plan.md` does.
9. Read the four pinned source objects at the pinned revision and located the evidence cited in §2.
10. Candidate inventory (`sha256sum` over the three candidate files) — identical before and after review.

## 5. Unverified

- The L1 144-combination queue-model experiment and its regression table were **not run**; only the model source and scenario metadata were inspected. Required next action is a separate authorized experiment run if the project wants executed evidence.
- The Redis CI probe, any local Redis probe, and the complete MySQL/Redis order read path were **not run**. The pinned sources state the complete path is not implemented and pending, and no local full-read-path run is recorded; the candidate's claims to the contrary are findings, not evidence.
- HTML/UI/builder rendering, Mermaid rendering, and browser output were **not checked**; generation mode is markdown-only and no rendered artifact was in scope.
- The four GitHub URLs were **not fetched over HTTP**. Verification used the local checkout at the identical pinned commit (HEAD match and clean worktree) plus one read-only `git ls-remote`; the HTTPS URL bytes were not independently fetched.
- The declared `mbi-experiment-plan` URL/path is invalid at the pinned revision; the claim was verified from `docs/v2/02a/evidence/experiment-plan.md`, and the declared path remains a required correction.
- Content Ready and publication were **not** evaluated or granted; publishing is disabled and independent review never authorizes publication.

## 6. Output and integrity

- **Output files:** `review.md` and `review.json`, written only to the authorized output directory outside the candidate.
- **Candidate unchanged:** complete digest stable; no candidate file was written or edited. The three-file inventory and all hashes are unchanged.
- **Forbidden paths:** no write to `project/content/02A/**`, `index.html`, or `outside-task/**`; no publication or progress mutation.
- **Report binding:** `review.json` records the SHA-256 of this exact report byte sequence, the same reviewer, UTC timestamp, `blocked` outcome, and the complete candidate digest.
