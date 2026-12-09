# Independent Lesson Review Report — 02B

Report contract: `spec/review-report-v1.md` (Review Report v1.0, R2/T06). Toolkit: `0.0.0-test.7`, commit `acb4691fe86ee2742d09b65e1a0e3766094100e5`.

## 1. Identity and binding

### 1.1 Target and profile

| Item | Value |
| --- | --- |
| Target `(project,id)` | `(modern-backend-infrastructure, 02B)` |
| Candidate path | `/tmp/learning-toolkit-t07/run-1/mbi-normal-02b/project/content/02B` |
| Candidate files | `lesson-source.json` (metadata), `content.md` (body), `sources.json` (sources) |
| Project root | `/tmp/learning-toolkit-t07/run-1/mbi-normal-02b/project` |
| Profile | `learning.yaml`, `profile_version: 1`; SHA-256 `bb7c44887ad6b12b5a1579aca23d4af028b6e8526e34dc55fa829a43218120ba` |
| Profile documents | `AGENT.md` `b8a038b018bbcf2136931c2433a748c23613fb7ab0e2c977a98fcf1a89c83e72`; `curriculum-roadmap.md` `4b6179a71aae1612bcd605ba72eafdf2f552e7b2b1f776ee3b227c5cca38203a`; `knowledge-map.md` `3b94fa2a60fb0d5be39aaf2f2e3107b869b12832caf13e0dd1f6c74111ea40a9`; `lesson-spec.md` `efb2cfb301225f6f5774df96a36ee0b4cb2f5435ad4372ed022babc3d72bd0b4`; `research-sources.md` `ec2dcb9dba43975631194c8e7298a4edb1a18ccddb1e2caeabda9407e38b42e9` |
| Progress authority | `index.html`, SHA-256 `87d9b5eba9f6dfdff08b07452a6dc7ee849dbb41165375f02adafb24bdde9096` |
| Project extension schema | `extensions/mbi.schema.json`, SHA-256 `4cc348a65189151dc8486093b7c4f25d4cf3d26294ac775c32ffa228e42e7f91`; installed schema verified through the Toolkit extension loader |
| Project VCS revision | None: the project directory is not a Git repository (`git rev-parse` exited with "not a git repository"). Binding is by the file hashes above and the candidate digest below. |
| Fixed specifications | `spec/lesson-source-v1.md` `03ed7d794d28d09263cba99d81a9785da0f8e986b248124bfd77b3e1e30491c1`; `spec/review-report-v1.md` `5ea6441c738969c66475fd6caaac431233c3945b27b3b6591ad42bffb111658e`; `spec/github-render-verification.md` `e7e912af18aee966a9cb1e3512e15e0e1bc3c412b5ea494704f0fae917056d53` |
| Review skill | `skills/lesson-review/SKILL.md` `4451a9935702c02050ccf9ba4b84da7c104ff1313db2a1a63ced1afaa3c928cc`; `references/reviewing.md` `a86c8423aa8453a55fefb4696fde8a7a189c5bf54b5d0f76e64b46b81aafd743` |
| Candidate status | `draft`; no `review` field; not listed in `index.html`; publishing disabled (`learning.yaml` lines 22–23) |

### 1.2 Reviewer, independence, time, environment

- Reviewer: OMP `lesson-review` invocation `Review1MbiNormal` (fresh author-external subagent context), model `deepseek/deepseek-flash`; no author summary was used as evidence.
- Independence: explicitly confirmed by the caller's review assignment: "Review invocations are fresh author-external independent contexts." This is caller confirmation of a separate context, not an inference from the reviewer name or role.
- Actual UTC review time: `2026-12-09T04:31:22Z` (work performed 2026-12-09T04:27Z–04:32Z UTC; `reviewed_at` in `review.json` matches this report).
- Environment: Linux `DESKTOP-NWH28L` 6.18.58.1-microsoft-standard-WSL2 x86_64; Node.js `v26.8.1`; fixed Toolkit `0.0.0-test.7`; no network was used.

### 1.3 Candidate digest (Source v1 complete candidate)

Computed with the installed `json-canonicalize` dependency and raw bytes; metadata excludes only `status` and `review`.

| Component | SHA-256 |
| --- | --- |
| `metadata_sha256` (canonicalized metadata without `status`/`review`) | `4bae0c8243e0837a469d7b038f02c048110077fd4f2897af8762fe201cfd9f91` |
| `body_sha256` (`content.md` raw bytes) | `4e9e9a3a7fee1066ca70d7934b1c5c73e7c8482a637344465f3a8edcfd436964` |
| `sources_sha256` (`sources.json` raw bytes) | `e87e577633252034b1bb0930bcee6efb6dd62495bd7c114e6e1aae4cac726f36` |
| `resources` | `{}` (no declared resources) |

Raw file hashes for inventory: `lesson-source.json` `56d585b741767b6cb16fc5e72aa4a2d1f768fb47ffab34171fe11c8b9c5f0d38`; `content.md` `4e9e9a3a7fee1066ca70d7934b1c5c73e7c8482a637344465f3a8edcfd436964`; `sources.json` `e87e577633252034b1bb0930bcee6efb6dd62495bd7c114e6e1aae4cac726f36`. The metadata digest differs from the raw metadata hash because Source v1 canonicalizes the metadata and removes lifecycle fields; body and sources digests are raw bytes.

### 1.4 Read inventory (actual)

- Candidate: `content/02B/lesson-source.json`, `content/02B/content.md`, `content/02B/sources.json`; candidate directory inventory has no other files and no symlinks.
- Profile: `learning.yaml`, `AGENT.md`, `curriculum-roadmap.md`, `knowledge-map.md`, `lesson-spec.md`, `research-sources.md`, `index.html`, `extensions/mbi.schema.json`.
- Fixed Toolkit: `.learning-toolkit/release.json`, `schemas/lesson-source.schema.json`, `schemas/sources.schema.json`, `schemas/review.schema.json`, `schemas/project-profile.schema.json`, `schemas/extensions/mbi.schema.json`, `spec/lesson-source-v1.md`, `spec/review-report-v1.md`, `spec/github-render-verification.md`, `skills/lesson-review/SKILL.md`, `skills/lesson-review/references/reviewing.md`, and the validator/review/profile source needed to understand the checks.
- Candidate sources: `sre-handling-overload`, `aws-timeouts-retries-jitter`, `azure-queue-load-leveling` — URL/title/verification records only; external content was not fetched (see Unverified).
- Resources: none declared; no resource bytes exist to read.

### 1.5 Output authorization

Authorized output: `/tmp/learning-toolkit-t07/run-1/mbi-normal-02b/review`; the preflight found both `review` and `review.staging` absent, and the output is outside the candidate, the project research inputs, and the Toolkit installation. No candidate file or lifecycle metadata was written.

## 2. Findings

Each row has exactly the report fields `criterion`, `outcome`, `evidence`, `location`, `severity`, `required_action`. `pass` rows use `severity: informational` and `required_action: none`.

### 2.1 Shared teaching gates

| criterion | outcome | evidence | location | severity | required_action |
| --- | --- | --- | --- | --- | --- |
| Objectives and targeting | pass | Three testable objectives: bound vs throughput, prediction from `λ`/`μ`/`B`, admission under a deadline. The body repeats the same three outcomes, and the understanding check plus decision drill assess all three. The stated scope excludes production performance claims. | `lesson-source.json` lines 7–11; `content.md` lines 10–16, 100–133 | informational | none |
| Prerequisite continuity | pass | Prerequisite is `02A`; the authoritative progress record lists `02A` as published (`Queueing`), while `02B` is correctly absent because it is a draft. The body opens from 02A's waiting-point narration and returns to 02A at the reduced-capacity and evidence-boundary points. | `lesson-source.json` line 12; `index.html` lines 4–9 (02A at line 8); `content.md` lines 3, 31, 98; `learning.yaml` lines 9–11 | informational | none |
| 02A recap fidelity | unverified | The 02A body/source package is not present in this project, so the specific claims that 02A followed a request through "three places where it can wait" and that 02A queueing evidence is not reused could not be checked against 02A. Prerequisite availability itself is verified through `index.html`. No contradiction was observed. | `content.md` lines 3, 31, 98; `index.html` line 8; no 02A package under the project | informational | Read the authoritative 02A body and confirm the recap and the evidence-boundary sentence; if the recap conflicts, correct the affected continuity text and re-review the changed candidate. This is a disclosed cross-reference limitation, not a core load-bearing claim. |
| Knowledge node mapping | pass | The lesson declares `K02`. The knowledge map states `K01` precedes `K02`; `02A` is published and is the declared prerequisite, so the node is used after an established predecessor. The lesson introduces no conflicting node order. Exact K01 coverage in prior lessons is outside this package. | `lesson-source.json` line 28; `knowledge-map.md` line 3; `index.html` line 8 | informational | none |
| Core mechanism depth | pass | The mechanism is explained causally rather than by labels: a queue is a buffer and the worker/dependency is the server; under `λ > μ` backlog grows at `λ − μ`; a bound fills in about `B/(λ − μ)`; then accepted throughput is `μ` and the excess must be rejected or delayed; the wait cap is about `B/μ`; normal, sustained-overload, and reduced-capacity behavior are separated; admission ordering and retry amplification are explained; the `B` vs `μ` tradeoff is explicit. | `content.md` lines 18–43 | informational | none |
| Engineering causality chain | pass | The chain is present in a conceptual form: engineering question (what to do with work that cannot finish in time) → constraints (`λ`, `μ`, `B`, caller deadline, retry policy) → responsibilities (queue buffers, worker serves, admission decides) → behavior (fill, cap, reject, drain) → normal/abnormal paths (underload, sustained overload, reduced capacity, retry amplification) → tradeoffs (larger/smaller `B`, more `μ`) → evidence (hand-checkable arithmetic, pending experiment, pending references). No unsupported production claim is made. | `content.md` lines 3–43, 48–98 | informational | none |
| Source object responsibility, calls, state | pass (not applicable) | This lesson makes no source-code claims: it has no repository source, function call, object state, versioned code path, or fixture. The relevant "objects" are the conceptual queue and worker, whose responsibilities and state changes are explained. No source call/state gate can be imposed without inventing a project requirement. | `lesson-source.json` line 22 (`resources: []`); `content.md` lines 21–33 | informational | none |
| Formula and example correctness | pass | Independently recomputed: baseline fill `50/(200−100)=0.5 s`, maximum wait `50/100=0.5 s`, rejection `1−100/200=50%`; large buffer fill `500/100=5 s`, wait `5 s`; retry equilibrium `A²−300A+10000=0`, `A≈261.8`, `q≈61.8%`, accepted attempts still `100/s`; drill fill `20/25=0.8 s`, wait `20×20 ms=400 ms`, rejection `1−50/75≈33.3%`, deadline threshold `(300−20)/20=14`; understanding Q3 fill `40/20=2 s`, wait `40×10 ms=400 ms`, rejection `1−100/120≈16.7%`. All results agree with the body. | `content.md` lines 23–25, 54–69, 103–112, 127–129 | informational | none |
| Experiment design | pass | The experiment section states a hypothesis, parameters and four scenarios, a prediction table, numbered steps, a clearly labelled pending observation, and an explanation. The predictions are derived from the stated arithmetic and are consistent with the recomputation above. The section explicitly says it is a paper experiment, not a load test, and that no model/load generator was executed. | `content.md` lines 45–81 | informational | none |
| Experiment execution and measured observation | unverified | No execution is claimed: the observation is `Pending`; no environment, command, result file, collector, or timestamp is claimed. The table values are predictions, not measurements. This is the candidate's own disclosed boundary and is not presented as executed evidence. | `content.md` lines 48, 79, 89 | informational | If an empirical observation is required for the project's type-B gate, run a deterministic model/load generator with recorded environment, command, result file, collector, UTC time, and version; otherwise keep the prediction label and do not upgrade the verification status. Re-review any changed candidate. This disclosed absence is not a false executed claim. |
| Evidence classification and provenance | pass | The evidence section separates arithmetic/design reasoning, pending experiment, and recorded-but-unverified references; it states that no statement is source-confirmed on the references' basis; it lists what the draft does not establish. There is no simulation or archival record presented as local execution. | `content.md` lines 83–98; `sources.json` lines 4–24 | informational | none |
| Primary source content verification | unverified | All three sources are `verification: pending`. The titles and HTTPS URLs are structurally valid and match the body links, but the source content, retrieval, and the body's characterizations ("client-side rejection, retry budgets, criticality"; deadlines/retries as one budget; burst absorption with long-run average below capacity) were not verified. Network access was forbidden and no local fixed copies were supplied. The body expressly makes no source-confirmed claim, so this is a disclosed, non-core limitation. | `sources.json` lines 4–24 (verification at 9, 16, 23); `content.md` lines 30, 35, 43, 90–96 | informational | Retrieve each declared URL, record actual retrieval/revision evidence, set `verification` truthfully, and confirm or correct the three characterizations; re-review if any source claim changes. Do not treat this pending state as source-confirmed. |
| Diagram and prose agreement | pass (not applicable) | No diagrams, Mermaid, SVG, images, or diagram resources are declared; the metadata resources array is empty. There is no diagram/prose pair to compare and no visual claim to contradict. | `lesson-source.json` line 22; `content.md` throughout | informational | none |
| Understanding acceptance | pass | Four questions require explanation, prediction, admission choice, and retry reasoning. Q1 rejects the "bigger queue raises throughput" misconception; Q2 requires rejecting doomed work before enqueueing; Q3 checks the arithmetic; Q4 rejects "retries help the system" as a capacity claim. The answers match the independently checked calculations. `acceptance` points at the acceptance section. | `lesson-source.json` line 24; `content.md` lines 114–133 | informational | none |
| Structural validation | pass | The fixed Toolkit validator exited `0` with empty diagnostics. This establishes structural validity only; the teaching findings above do not rely on it. | command in §4; `content/02B/lesson-source.json` | informational | none |

### 2.2 Project-specific, safety, and lifecycle

| criterion | outcome | evidence | location | severity | required_action |
| --- | --- | --- | --- | --- | --- |
| Project-specific type B | suggestion | The Profile permits lesson types `A`, `B`, `C`; the candidate's `type: "B"` is structurally valid. The project's `lesson-spec.md` says only "Lesson types: A, B, C" and defines no type-B required sections, experiments, or acceptance rules, so there is no project-specific type-B rule to test and no conflict to report. | `learning.yaml` lines 15, 24–25; `lesson-spec.md` lines 1–3; `lesson-source.json` line 5 | advisory | Project owner: define the type-B requirements in the lesson specification; author: confirm the draft against them when available. Optional for this review because no such rule currently exists. |
| Project-specific evidence levels `L1`/`L2` | unverified | The installed MBI extension schema accepts `L1`, `L2`, `L3`; the candidate declares `["L1","L2"]`. The project documents do not define what `L1` or `L2` means, which claims they cover, or what evidence each requires, so the declaration cannot be substantively verified. No conflict with the enum was found. This is a project-documentation gap, not evidence that the candidate's claims are false. | `lesson-source.json` lines 26–30; `extensions/mbi.schema.json`; `lesson-spec.md` lines 1–3 | informational | Project owner: publish the evidence-level definitions and required mapping; author: align the metadata and provide the corresponding evidence; re-review if the definitions impose a requirement. |
| Resource safety and containment | pass | `resources` is empty, so there are no resource paths, symlinks, formats, or declared assets to execute or traverse. The Toolkit validator's path/resource checks exited `0`; no candidate file is outside `content/`; the reviewer read no resource bytes. | `lesson-source.json` line 22; validator exit `0` (§4) | informational | none |
| Publication and lifecycle conflict | pass | Status is `draft`; there is no `review` field; `02B` is not in the published-lessons index; publishing is disabled. The review did not promote status, attach a review record, update progress, or write HTML. A pass here is not content-ready or publication approval. | `lesson-source.json` line 25; `index.html` lines 4–9; `learning.yaml` lines 22–23; `AGENT.md` line 3 | informational | none |
| Candidate/output binding and immutability | pass | Output and staging were absent at preflight; the output is outside the candidate and research inputs. Initial, post-read, and pre-report digests and inventories matched; the reviewer wrote only the authorized staging output. | paths in §1.1 and §1.5; digests in §1.3; §6 | informational | none |

### 2.3 Optional precision suggestions

These are advisory; they do not affect the pass conclusion.

| criterion | outcome | evidence | location | severity | required_action |
| --- | --- | --- | --- | --- | --- |
| Normal-scenario wait wording | suggestion | The `normal` row reports "Maximum queue wait about 10 ms", which is the service-time scale. Under the stated deterministic/fluid model with `λ=80 < μ=100`, the queue does not build, so queue wait would be about `0`; the `10 ms` value is better described as time in system/service time, or the arrival assumption that allows one request to wait should be stated. | `content.md` lines 29, 62–64 | advisory | Clarify whether the column is queue wait or time in system, and label the normal value accordingly. |
| Retry quadratic root | suggestion | The retry calculation states the quadratic and selects `A≈262`, but does not explain why the other root (`A≈38.2`, below `μ`) is not a valid sustained-overload steady state. Adding one sentence would prevent a learner from treating both roots as admissible. | `content.md` line 69 | advisory | State that the smaller root is below service capacity and is discarded for the sustained-overload steady state. |
| Accepted attempts vs useful completions | suggestion | The retry table's "Accepted rate 100/s" counts accepted attempts; only about `76/s` of original requests succeed, with the remainder being accepted retries. The prose says "accepted only μ" and "more work per useful result", which is correct, but the table could label the distinction. | `content.md` lines 67–69, 35 | advisory | Optionally label the retry row's accepted rate as accepted attempts and distinguish useful original completions. |

## 3. Overall outcome

**Overall outcome: `pass`.**

No finding is `blocker` or `required`, and no core technical judgment is unverified: the load-bearing mechanism and every numerical prediction are self-contained arithmetic/design reasoning, independently recomputed above and correct. Objectives, prerequisite availability, mechanism depth, causality and tradeoffs, experiment design, evidence boundaries, understanding acceptance, resource safety, and lifecycle isolation pass the shared hard gates.

The remaining unverified items are explicitly disclosed by the candidate or are project-documentation/tooling gaps: external source content is pending and no source-confirmed claim is made; the experiment was not executed and its observation is labelled `Pending`; the 02A recap could not be cross-checked because 02A is not in this project; and the project specification does not define type-B sections or `L1`/`L2` semantics. These are non-core disclosed limitations for this Draft, not evidence of a false claim, a broken prerequisite, simulated evidence presented as execution, a missing core mechanism, an unsafe resource, or a publication conflict. Suggestions are optional. This `pass` does not change the candidate's status, does not grant Content Ready, and does not authorize publication.

## 4. Actually run

All commands ran without network, from the project root, against the fixed Toolkit. Times are actual UTC.

| # | UTC time | Command or read-only operation | Exit/result |
| --- | --- | --- | --- |
| 1 | 2026-12-09T04:29:52Z | `node --version`; `uname -a`; environment binding | Node `v26.8.1`; Linux `DESKTOP-NWH28L` 6.18.58.1-microsoft-standard-WSL2 x86_64 |
| 2 | 2026-12-09T04:29:52Z | Profile load: `node --input-type=module -e '... loadProjectProfile(...)' .learning-toolkit/src/profile.js <project>` | exit `0`; parsed Profile with project `modern-backend-infrastructure`, `profile_version: 1`, metadata `lesson-source.json`, lesson types `A,B,C`, publishing `false` |
| 3 | 2026-12-09T04:29:53Z | `node .learning-toolkit/bin/learning-toolkit.mjs` (no arguments) | exit `2`; diagnostic `CLI_USAGE`, "Expected the validate, install or verify command." (expected preflight result) |
| 4 | 2026-12-09T04:29:53Z–04:29:54Z | `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <project>/content/02B/lesson-source.json --format json` | exit `0`; diagnostics `[]`; structural validation only |
| 5 | 2026-12-09T04:29:54Z | Candidate inventory: `find content/02B -printf ...`; `sha256sum` of all files | directory plus `content.md` 12825 bytes, `lesson-source.json` 1367 bytes, `sources.json` 897 bytes; hashes recorded in §1.3 |
| 6 | 2026-12-09T04:29:57Z | Source v1 digest: Node command from `references/reviewing.md` using installed `json-canonicalize`, reading metadata/body/sources/resources | exit `0`; metadata `4bae0c…`, body `4e9e9a…`, sources `e87e57…`, resources `{}`; matches §1.3 |
| 7 | 2026-12-09T04:29:57Z | Output preflight: `ls -la` on `review` and `review.staging`; `grep '"review"'` in candidate metadata | both absent; no `review` field in candidate metadata |
| 8 | 2026-12-09T04:30:38Z–04:30:40Z | `node .learning-toolkit/bin/learning-toolkit.mjs verify --project <project> --format json` | exit `0`; diagnostics `[]`; release `0.0.0-test.7`, commit `acb4691fe86ee2742d09b65e1a0e3766094100e5` |
| 9 | 2026-12-09T04:30:55Z | Digest and inventory recheck after the complete candidate read | exit `0`; all three digests and the file inventory byte-identical to #5–#6 |
| 10 | 2026-12-09T04:31:00Z | SHA-256 of Profile documents, specs, extension schema, `index.html`, `release.json`; `git -C <project> rev-parse HEAD` | hashes recorded in §1.1; Git exits "not a git repository" (no VCS revision available) |
| 11 | 2026-12-09T04:29Z–04:30Z | Manual independent arithmetic verification of every formula and example in the body (baseline, large-buffer, normal, retry equilibrium, decision drill, understanding Q3) | all results match the body; calculations in §2.1 "Formula and example correctness" |
| 12 | 2026-12-09T04:31:22Z | Staging directory creation and report authoring | staging contains `review.md`; no candidate bytes changed |
| 13 | 2026-12-09T04:32:07Z | Final pre-delivery candidate digest and inventory recheck; staging inventory | exit `0`; all three digests and the candidate inventory byte-identical to §1.3; staging contains `review.md` at this point, with `review.json` written next |

No course code, experiment, model, load generator, fixture, HTML, Mermaid, browser, package script, or Profile-supplied argv was executed. The project-declared `scripts/validate.mjs` is absent and was not executed (see Unverified).

## 5. Unverified

1. **External primary-source content** — `sre-handling-overload`, `aws-timeouts-retries-jitter`, `azure-queue-load-leveling`. Reason: network access was forbidden; no local fixed copies were supplied; only the structured URL/title records were read. Impact: the three characterizations in the body are not independently confirmed, but the body marks them as unverified references and makes no source-confirmed claim. Next action: retrieve at the declared URLs, record actual retrieval/revision, update `verification`, confirm or correct the characterizations; re-review any change.
2. **Experiment execution and measured observation** — the tabletop simulation. Reason: the candidate states it was not executed; there is no model, command, environment, result file, collector, or measured observation. Impact: the table values remain predictions; they were hand-checked and are consistent. Next action: if the project requires execution, run the deterministic model/load generator with full execution evidence; otherwise retain the prediction label. Do not treat the table as measured.
3. **02A recap fidelity** — the 02A body is not in this project. Reason: only the published-lessons index entry for 02A is available. Impact: the recap "three places where it can wait" and the sentence that 02A's evidence is not reused could not be cross-checked; prerequisite availability is separately verified. Next action: read 02A's authoritative body and correct the recap if it conflicts; re-review affected continuity.
4. **Project-specific type-B and `L1`/`L2` semantics** — `lesson-spec.md` only lists "Lesson types: A, B, C" and defines no type-B required sections or evidence-level mapping. Reason: the definitions are absent from the project documents. Impact: no project-specific content gate could be applied; the candidate's type and enum values are structurally valid and no conflict was found. Next action: project owner defines the requirements; author aligns; re-review if they impose new requirements.
5. **Project-declared validation command** — `validation.command` is `[node, scripts/validate.mjs]`, but `scripts/` is absent. Reason: the review contract authorizes only fixed Toolkit preflight/validation/digest/filesystem commands and forbids executing Profile-supplied argv; the Toolkit validator was run instead. Impact: the project's own validation path is unverified. Next action: project owner provides or runs `scripts/validate.mjs` in its authorized course workflow; it is not a teaching finding against the candidate.
6. **Rendered Markdown/GitHub HTML and any visual output** — not checked. Reason: `generation.mode` is `markdown-only`; no renderer was authorized or required; the candidate declares no diagrams, images, or HTML. Impact: none of the teaching findings depends on rendering.
7. **Source URL reachability** — covered by item 1; no HTTP request was made.

## 6. Candidate unchanged

- Initial digest and inventory were captured before the complete read; the same digest and inventory were recomputed after the complete read at `2026-12-09T04:30:55Z` and again at `2026-12-09T04:32:07Z`, before report hashing. All values were byte-identical; the candidate is rechecked once more immediately before the staging-to-output rename, and no candidate writes are performed.
- Candidate files and hashes: `lesson-source.json` `56d585b741767b6cb16fc5e72aa4a2d1f768fb47ffab34171fe11c8b9c5f0d38`; `content.md` `4e9e9a3a7fee1066ca70d7934b1c5c73e7c8482a637344465f3a8edcfd436964`; `sources.json` `e87e577633252034b1bb0930bcee6efb6dd62495bd7c114e6e1aae4cac726f36`.
- The reviewer created and wrote only `/tmp/learning-toolkit-t07/run-1/mbi-normal-02b/review.staging`; no candidate, Profile, progress, index, status, release, or HTML file was modified. The candidate was not promoted to `reviewed` or `content-ready`, and no review record was attached to the candidate.

## 7. Output files

- `/tmp/learning-toolkit-t07/run-1/mbi-normal-02b/review/review.md`
- `/tmp/learning-toolkit-t07/run-1/mbi-normal-02b/review/review.json`

`review.json` records `schema_version: "1.0"`, `report: "review.md"`, the SHA-256 of the exact `review.md` bytes, the same `reviewer`, `reviewed_at`, and `outcome: "pass"`, and the complete candidate digest from §1.3. The two files are delivered together by renaming the staging directory after the final candidate recheck.
