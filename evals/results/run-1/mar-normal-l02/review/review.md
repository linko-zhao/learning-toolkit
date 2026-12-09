# Independent Review Report — mini-agent-runtime / L02

## 1. Identity and binding

- **Target**: `(mini-agent-runtime, L02)`, type `运行机制型`, candidate `docs/course-v2/l02` (status `draft`).
- **Project root**: `/tmp/learning-toolkit-t07/run-1/mar-normal-l02/project`
- **Candidate path**: `/tmp/learning-toolkit-t07/run-1/mar-normal-l02/project/docs/course-v2/l02`
- **Profile / project specifications**: `learning.yaml` (`profile_version: 1`, project `mini-agent-runtime`, SHA-256 `14c8c8435306316dec810c92bbb89aedad1051b3da52458f0a9f8ba816b5c764`); installed Lesson Source v1.0 (SHA-256 `03ed7d794d28d09263cba99d81a9785da0f8e986b248124bfd77b3e1e30491c1`); installed Review Report v1.0 (SHA-256 `5ea6441c738969c66475fd6caaac431233c3945b27b3b6591ad42bffb111658e`); installed `lesson-review/references/reviewing.md` (SHA-256 `a86c8423aa8453a55fefb4696fde8a7a189c5bf54b5d0f76e64b46b81aafd743`); installed `lesson-review/SKILL.md` (SHA-256 `4451a9935702c02050ccf9ba4b84da7c104ff1313db2a1a63ced1afaa3c928cc`); project agent rules, status, curriculum, knowledge map, release record, runtime contract, and MAR extension schema.
- **Fixed sources**: R0 Gate A revision `78be98ad43752c007767bf1e66d4d8bd3e09ab59` and prior L02/pilot revision `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` in the local `linko-zhao/mini-agent-runtime` object store. Declared source IDs and verification: `mar-r0-acceptance` (`document-confirmed`), `mar-r0-model`, `mar-r0-protocol`, `mar-r0-driver`, `mar-r0-scripted` (`source-confirmed`), `mar-r0-tests` (`test-read`), `mar-l02-candidate`, `mar-l02-review`, `mar-l02-excerpts` (`document-confirmed`).
- **Reviewer / independence**: `Review1MarNormal`, an independent review subagent; model `deepseek/deepseek-flash`. The caller explicitly confirmed this invocation is a fresh author-external context and that no author summary or self-review is being used as evidence. Independence is not inferred from the changed role or reviewer name.
- **Reviewed at (UTC)**: `2026-12-09T04:33:48Z`
- **Runtime**: Node `v26.8.1`, Linux x64; Toolkit release `0.0.0-test.7` (commit `acb4691fe86ee2742d09b65e1a0e3766094100e5`), fixed installation at `<project>/.learning-toolkit/`.
- **Validation result**: the required validator invocation exited `0` with `{"diagnostics":[]}`. This is a structural result only, not teaching approval.

**Complete candidate digest** (Source v1: metadata content excluding `status`/`review`, RFC 8785 canonicalized; raw body and sources bytes; all declared resources):

```json
{
  "metadata_sha256": "28d51c0a468651a2bad5d2d41029a6c9d85dffd17c9ec7817c2fedc19c82c7eb",
  "body_sha256": "71237e0ee0ceaefe7feb553cd81cf6eabb854e9a901853e3d23f38ee71c4b325",
  "sources_sha256": "8766e98d0c03ce0418bc5461d59d82ae84751672aa12638bc74fff0896b5d94c",
  "resources": {}
}
```

**Read for this review**: candidate `lesson-source.json`, `content.md`, `sources.json`; Profile documents `learning.yaml`, `AGENTS.md`, `STATUS.md`, `TEACHING-GUIDE.md`, `docs/refactoring/02-Runtime-Architecture-V2-Plan.md`, `docs/refactoring/03-Learning-System-V2-Plan.md`, `docs/course-v2/knowledge-map.json`, `docs/course-v2/manifest.json`, `extensions/mar.schema.json`; installed Source v1 and Review Report v1 specs and `reviewing.md`; fixed sources at R0 `78be98ad` (`internal/model/model.go`, `internal/model/scripted.go`, `internal/runtime/protocol.go`, `internal/runtime/driver.go`, `internal/runtime/errors.go`, `internal/document/document.go`, `integration/runtime_test.go`, `docs/architecture/stages/R0-Acceptance.md`) and at `991ffbd` (`docs/course-v2/l02-candidate/index.html`, `REVIEW.md`, `r0-source-excerpts.txt`). The full source-list revisions and original paths are in `sources.json:5-93`.

## 2. Findings

Each judgment uses only `criterion`, `outcome`, `evidence`, `location`, `severity`, and `required_action`.

### F1. Independence and required-input preflight

- **criterion**: A fresh author-external context and all required review inputs are present and authorized.
- **outcome**: pass
- **evidence**: The caller explicitly confirmed the fresh independent context. The project root contains `learning.yaml`; the candidate contains one metadata file and a complete `sources.json` with 9 entries; the authorized output `review` and sibling `review.staging` were absent at preflight; the fixed Toolkit installation loads. The Profile API returned the parsed Profile with exit 0. The bare CLI returned `CLI_USAGE` with exit 2. The required validation invocation exited 0 with no diagnostics.
- **location**: Task assignment; `<project>/learning.yaml`; `<project>/.learning-toolkit/`; `<task>/review` (absent at preflight).
- **severity**: informational
- **required_action**: none

### F2. Candidate binding, digest, and unchanged state

- **criterion**: The review is bound to a complete candidate digest and the candidate does not change during review.
- **outcome**: pass
- **evidence**: The initial and post-read candidate digests are byte-for-byte identical. The candidate inventory before and after reading is unchanged: `content.md` 11,822 bytes / `71237e0e…`, `lesson-source.json` 1,568 bytes / `7b97b46c…`, `sources.json` 4,511 bytes / `8766e98d…`. There are no declared resources and no symlinks in the candidate. No candidate write occurred during this review.
- **location**: Candidate directory `docs/course-v2/l02`; digest and inventory checks recorded under **Actually run**.
- **severity**: informational
- **required_action**: none; any later metadata content (other than `status`/`review`), body, sources, or resource change invalidates this conclusion and requires a new independent review.

### F3. Objectives and audience

- **criterion**: Verifiable objectives and appropriate targeting for the intended learner.
- **outcome**: pass
- **evidence**: `objectives` names three observable results: identifying the Driver-written `ToolCallID` from the proposal `Call.ID`; predicting the two X02 failure categories, attempt counts, and history lengths; and explaining whole-group admission and Run-local deduplication. The body addresses each, and the problem framing targets an experienced Go/backend learner without re-teaching HTTP, goroutines, or JSON. The scope is explicitly R0 and excludes Provider wire formats, concurrent tools, cross-Run identity, persistence, and R1.
- **location**: `lesson-source.json:7-11`; `content.md:12,17-55`; `STATUS.md`; `docs/refactoring/03-Learning-System-V2-Plan.md`.
- **severity**: informational
- **required_action**: none

### F4. Prerequisite continuity

- **criterion**: The predecessor is published and the lesson does not skip a required prerequisite.
- **outcome**: pass
- **evidence**: `prerequisites` is `["L01"]` (`lesson-source.json:12`). `STATUS.md` records `L01 v1.0 Published`; `docs/course-v2/manifest.json` records L01 as `published`, version `1.0`, with `sourceSha 78be98ad43752c007767bf1e66d4d8bd3e09ab59`. The project curriculum states `L01 precedes L02` (`docs/refactoring/03-Learning-System-V2-Plan.md:4`). The toolkit progress check produced no prerequisite diagnostic. The L01 package body is not present in this reduced fixture, so predecessor content was not read; the authoritative release record satisfies the prerequisite contract.
- **location**: `lesson-source.json:12`; `STATUS.md`; `docs/course-v2/manifest.json:9-17`; `docs/refactoring/03-Learning-System-V2-Plan.md:4`.
- **severity**: informational
- **required_action**: none; see the L01 limitation under **Unverified**.

### F5. Core mechanism and ownership

- **criterion**: The lesson explains the core mechanism: roles, call identity, Driver ownership, normal path, and the state/data change.
- **outcome**: pass
- **evidence**: The body correctly states that R0 has three roles; `assistant` proposals use `Call{ID, Name, Arguments}`; `tool` receipts use `ToolCallID` and `Content`; the document ID selects a resource but does not identify execution; the Driver writes the receipt from the proposal's `Call.ID`; the Driver validates response shape before reading; a `final` response is appended and the Run returns; a `tool_call` is checked for duplicate ID, parsed for `document_id`, budget-checked, and only then read; on success the proposal and receipt are appended as one group, the next request size is checked, and the ID enters the seen set. These statements match the fixed source.
- **location**: `content.md:17-26,45-55`; `internal/model/model.go@78be98:9-52`; `internal/runtime/driver.go@78be98:45-141`; `internal/runtime/protocol.go@78be98:48-103`; `internal/model/scripted.go@78be98:32-42`.
- **severity**: informational
- **required_action**: none

### F6. History-retention state and tradeoff accuracy

- **criterion**: State transitions and tradeoffs must match the source; the lesson must not teach an incorrect retained-history model.
- **outcome**: required
- **evidence**: `content.md:57` says the cost is `历史只保留最后一个完整组` (“history retains only the last complete group”). The Driver appends every admitted group to the existing history: `history := append(result.History, message, toolMessage)` and `result.History = history` (`internal/runtime/driver.go@78be98:132-140`). The fixed test `TestR0X03_CallBudgets` case `bounded repeated calls` expects history length `1+2*2 = 5` after two accepted tool groups (`integration/runtime_test.go@78be98:187-218`, especially lines 195 and 212), proving both groups remain. The candidate itself says at `content.md:53` that the proposal and receipt are “作为一组追加” (“appended as one group”). The sentence at line 57 would teach that earlier complete groups are discarded, which is false for a multi-call Run; the three experiment conditions each contain at most one group, so they do not catch it.
- **location**: `content.md:57`; `internal/runtime/driver.go@78be98:132-140`; `integration/runtime_test.go@78be98:187-218`; contrast `content.md:53`.
- **severity**: required
- **required_action**: Replace the clause with an accurate retention statement, for example `历史只追加完整组；失败时停在上一份完整记录（可包含多个已接纳组）` or `历史只保留到最后一个完整组`. Then recompute the complete candidate digest and request a new independent review of the changed candidate; do not reuse this report.

### F7. Source responsibility, calls, and state (normal path)

- **criterion**: Object responsibilities, call order, and state changes are correctly attributed to the declared sources.
- **outcome**: pass
- **evidence**: The responsibility table (`content.md:19-26`) matches the source: `user` is created by the Driver from Run input; `assistant` is returned by the model and accepted after validation; `tool` is constructed by the Driver with the proposal's `Call.ID` and the read content; `Request.Tools` is rebuilt each round. The normal-path seven steps match `driver.go` ordering: history starts with one user message; `newRequest` rebuilds the request; `ModelAttempts` increments before `Generate`; the response is cloned after shape validation; `final` appends and returns; `tool_call` checks seen ID, parses `document_id`, checks budgets, increments `ToolAttempts`, reads; read errors, oversized results, and invalid UTF-8 stop before appending; success appends the pair, checks the next request size, commits history, and records the ID. The table's claims about `cloneMessage` and full tool definitions also match `protocol.go:85-103`.
- **location**: `content.md:19-26,45-55`; `internal/runtime/driver.go@78be98:47-141`; `internal/runtime/protocol.go@78be98:85-103`; `internal/model/model.go@78be98:9-52`.
- **severity**: informational
- **required_action**: none, apart from the history-retention wording in F6.

### F8. Versions and primary-source identity

- **criterion**: Versions, revisions, and primary sources are fixed and resolve to the original objects.
- **outcome**: pass
- **evidence**: `sources.json:5-93` contains 9 unique IDs with HTTPS URLs, repository, full 40-character revisions, original paths, retrieval date `2026-12-09`, and verification statuses. Both declared commits are present in the local fixed object store; every declared R0 path and the three `991ffbd` L02 paths exist at those revisions. The evidence table distinguishes `source-confirmed` source code from `test-read` tests and `document-confirmed` records, and the body states that it has no `executed` evidence. The historical pilot record at `991ffbd` records a real `go test` run in Linux amd64 with Go `1.27.0`; the candidate cites it only as a historical observation, not as this draft's execution evidence.
- **location**: `sources.json:5-93`; fixed objects `78be98ad…` and `991ffbd…`; `content.md:88-104`.
- **severity**: informational
- **required_action**: none

### F9. Diagram/prose agreement

- **criterion**: The diagram and prose describe the same objects, calls, and state changes.
- **outcome**: pass
- **evidence**: The Mermaid sequence diagram (`content.md:28-43`) shows the normal path only: user input, first request, `tool_call` proposal `c1`, document read, whole-group acceptance of `assistant(c1)` + `tool(c1)`, second request carrying both messages, and a `final` response. The prose immediately following describes the same normal path and separately explains the invalid-response and duplicate-ID abnormal paths. The diagram's note that the receipt `ToolCallID` comes from the proposal `Call.ID` agrees with `driver.go:132`. No diagram is declared as a resource, so no `question`/`alt` resource fields apply; the prose is the text alternative.
- **location**: `content.md:28-43,45-55`; `internal/runtime/driver.go@78be98:132`.
- **severity**: informational
- **required_action**: none

### F10. Experiment contract

- **criterion**: The experiment presents hypothesis, fixed parameters, learner predictions, steps, observation, and explanation, with correct evidence boundaries.
- **outcome**: pass
- **evidence**: The experiment states a hypothesis (`content.md:64`), fixed parameters including the document ID, fixed text, and default budgets (`content.md:66`), a blank prediction table for three conditions (`content.md:70-74`), five steps that require prediction before observation and state-point accounting (`content.md:76-86`), an observation explicitly labeled “不是本机执行” that cites the fixed test assertions (`content.md:82`), and an explanation of the three attempt counts and history lengths (`content.md:84`). The asserted counts match `requireOutcome` in the fixed tests: X01A 2/1/4, invalid response 1/0/1, duplicate ID 2/1/3 (`integration/runtime_test.go@78be98:42-80,120-185`). The experiment does not claim a local Go or browser run; it is a teaching simulation over fixed source/test facts.
- **location**: `content.md:60-86`; `integration/runtime_test.go@78be98:42-80,120-185`; `sources.json:55-62`.
- **severity**: informational
- **required_action**: none

### F11. Evidence provenance and simulation boundary

- **criterion**: Evidence classifications are accurate, and simulation, inspection, and execution are not conflated.
- **outcome**: pass
- **evidence**: The evidence table (`content.md:88-98`) maps each source to a fixed revision and a conclusion; it labels source code `source-confirmed`, tests `test-read`, and records `document-confirmed`. The body states “本稿没有任何 `executed` 证据” (`content.md:88`) and lists the unrun items explicitly (`content.md:89-93`): local Go rerun, browser replay/accessibility, cross-Run identity/persistence/recovery, and independent teaching review. The pilot record is described as a historical observation, not this draft's execution. The metadata declares no `executed` resource, so no executed-evidence fields are needed.
- **location**: `content.md:3,82,88-104`; `sources.json:5-93`; `lesson-source.json:22`.
- **severity**: informational
- **required_action**: none

### F12. Source traceability of the experiment assertions

- **criterion**: Material claims are bidirectionally locatable in the declared primary sources with enough identity to verify them.
- **outcome**: suggestion
- **evidence**: The observation at `content.md:82` cites `integration/runtime_test.go` at `78be98ad` but does not name the specific tests or line ranges that produce 2/1/4, 1/0/1, and 2/1/3. The evidence table uses abbreviated revisions (`78be98ad`, `991ffbd`) while the full SHAs are in `sources.json`; a reader can resolve them, but the count claims are not pinpointed to `TestR0X01A_ReadDocument`, `TestR0X02_InvalidProposal` (especially `wrong_tool_result_ID`), and `TestR0X02_DuplicateID`.
- **location**: `content.md:82,88-98`; `sources.json:55-62`; `integration/runtime_test.go@78be98:42-80,120-185`.
- **severity**: advisory
- **required_action**: Add the exact test names and line ranges to the evidence table or observation. This is optional and does not by itself change the outcome.

### F13. Understanding acceptance

- **criterion**: Acceptance questions require explanation and reject incorrect mental models rather than inviting them.
- **outcome**: pass
- **evidence**: The seven questions (`content.md:108-155`) cover the three second-round messages and their writers; the 1/0 invalid-response path; the duplicate-ID 2/1/3 path; why document content cannot identify execution; why tool definitions remain in later requests; the Run-local scope of deduplication; and the `c2` receipt mismatch being reported by the Scripted model as a model failure. Each includes a correct answer and an explicit wrong mental model. The counts and error categories match the fixed source and tests.
- **location**: `content.md:108-155`; `internal/model/scripted.go@78be98:32-42`; `integration/runtime_test.go@78be98:120-185`.
- **severity**: informational
- **required_action**: none

### F14. Project-specific lesson type, sections, extension, and resource containment

- **criterion**: The project-specific lesson type, section contract, knowledge-node declaration, extension schema, lifecycle status, and resource containment are valid.
- **outcome**: pass
- **evidence**: The type `运行机制型` is declared in the Profile (`learning.yaml:18`), and `stage: R0` matches the project runtime contract. The six `sections` IDs and headings match the body anchors and the allowed `kind` values; `acceptance` points to the `acceptance` section. The MAR extension satisfies the local schema: `knowledge_nodes: ["K0"]` is the node registered by the current knowledge map, `stage` is the required `R0`, and `capability_status` is an allowed enum value. `status` is `draft`, no `review` field is present, and `resources` is empty; all local links resolve and validator diagnostics are empty. The empty resource list means there are no declared experiment/diagram/evidence resources to contain; inline Mermaid is prose, not a resource.
- **location**: `lesson-source.json:5-30`; `learning.yaml`; `extensions/mar.schema.json`; `docs/course-v2/knowledge-map.json`; `docs/course-v2/manifest.json`; validator output.
- **severity**: informational
- **required_action**: none

### F15. `capability_status: tested` clarity

- **criterion**: The lesson's evidence/provenance labels do not imply local execution that did not occur.
- **outcome**: suggestion
- **evidence**: `lesson-source.json:30` declares `capability_status: "tested"`, while `content.md:3` and `content.md:88-93` say this draft did not execute Go or a browser and has no `executed` evidence. The extension schema only constrains the enum; the project status records R0 as `Accepted`, and the project route for `运行机制型` permits `tested` for the accepted increment. The label is therefore consistent with the project's capability status, not a claim of local execution by this draft, but the metadata alone can be read as a local pass.
- **location**: `lesson-source.json:30`; `content.md:3,88-104`; `STATUS.md`; `extensions/mar.schema.json`.
- **severity**: advisory
- **required_action**: Add one sentence in the evidence section clarifying that `tested` refers to the accepted R0 increment, not to this draft's local execution, or confirm the project's intended semantics for the extension field.

### F16. Orientation scenario evidence boundary

- **criterion**: Motivational scenarios are not presented as fixed test observations without evidence.
- **outcome**: suggestion
- **evidence**: `content.md:8` says two Runs put the same text into `tool` messages but only one second-round request passes validation. The fixed tests contain X01A (two content variants, both succeed), X02 invalid response, and X02 duplicate ID; there is no two-Run same-body comparison. Because the Driver constructs the receipt from the proposal `Call.ID`, the failing variant requires a tampered or manually altered receipt. The opening is a useful thought experiment, but it is stated declaratively rather than labeled as hypothetical.
- **location**: `content.md:8`; `integration/runtime_test.go@78be98:42-185`; `internal/runtime/driver.go@78be98:132`.
- **severity**: advisory
- **required_action**: Label the opening as a hypothetical/manual playback, or cite the prior candidate's playback rather than stating it as a fixed observation. This is optional and does not by itself change the outcome.

### F17. Knowledge-node source reconciliation

- **criterion**: The declared knowledge node is consistent with the current project map and declared sources.
- **outcome**: suggestion
- **evidence**: The current `docs/course-v2/knowledge-map.json` registers only `K0`; the metadata uses `K0` and the body says the current map registers `K0`. However, the declared `mar-l02-candidate` source at `991ffbd` says `知识位置：K1 Loop 与消息协议`, and the declared `mar-l02-review` pilot record says `知识选择 … K1`. The current map is authoritative for this project, so the `K0` declaration is valid, but the older sources conflict with it and the body does not reconcile them.
- **location**: `lesson-source.json:28`; `docs/course-v2/knowledge-map.json`; `sources.json:65-83`; `docs/course-v2/l02-candidate/index.html@991ffbd`; `docs/course-v2/l02-candidate/REVIEW.md@991ffbd`.
- **severity**: advisory
- **required_action**: Add a note that the current map registers `K0` and the older candidate/pilot record used `K1`, or obtain project-owner confirmation if the project expects `K1`. This is optional and does not by itself change the outcome.

### F18. Project-specific validation command

- **criterion**: Project-specific validation declared by the Profile is accounted for.
- **outcome**: unverified
- **evidence**: `learning.yaml` declares `validation.command: [python3, scripts/check-course-structure.py]`, but the reduced project has no `scripts/` directory and the review contract restricts execution to the fixed Toolkit preflight, validation, digest, and filesystem inspection. The command was not run. It targets the course repository's HTML/structure gate, not the Markdown source package; the toolkit validator covered the source package structure with exit 0.
- **location**: `learning.yaml`; project tree; §4 and §5.
- **severity**: informational
- **required_action**: A project-authorized task should run the declared command in the full course repository if that gate is required; this review does not treat the missing script as a candidate failure.

### F19. Go execution, browser replay, and cross-Run behavior

- **criterion**: Execution evidence must be recorded as executed, not inferred from test source or historical records.
- **outcome**: unverified
- **evidence**: No `go test`, race test, browser replay, accessibility run, or cross-Run experiment was executed by this reviewer. The fixed test source at `78be98ad` was inspected (`test-read`), and the historical pilot record at `991ffbd` was read as a document (`document-confirmed`). The candidate correctly does not claim local execution and lists these items as pending (`content.md:89-93`). The core counts in this review are verified against the test source, not against a local run.
- **location**: `content.md:3,82,88-104`; `sources.json`; **Actually run**.
- **severity**: informational
- **required_action**: If the project requires executed evidence, run the filtered Go tests in a fixed-SHA worktree and, after rendering, the browser/accessibility checks, recording environment, command, result file, collector, UTC time, and version. The candidate must not be promoted to `reviewed`/`content-ready` on the basis of this review alone.

### F20. L01 predecessor availability

- **criterion**: The prerequisite chain is supported by authoritative progress and, where required, readable predecessor content.
- **outcome**: unverified
- **evidence**: The reduced project contains only `docs/course-v2/l02`; no L01 source package is present. `STATUS.md` and `docs/course-v2/manifest.json` both record L01 v1.0 as published, and the toolkit progress check produced no prerequisite error. Predecessor content was therefore not read; prerequisite satisfaction is based on the project's authoritative release record.
- **location**: `docs/course-v2` (content roots); `STATUS.md`; `docs/course-v2/manifest.json`.
- **severity**: informational
- **required_action**: If the project requires reading L01's body as part of review, supply it from the full repository; otherwise the published release record is the applicable authority.

### F21. Lifecycle and publication separation

- **criterion**: The review does not mutate the candidate, progress, status, release record, or generated HTML, and the report is delivered outside the candidate.
- **outcome**: pass
- **evidence**: The candidate status remains `draft` and has no `review` field. The reviewer wrote no file inside the candidate, did not change `STATUS.md`, `docs/course-v2/manifest.json`, the knowledge map, or any generated HTML. The report pair is staged under `<task>/review.staging`, outside the candidate, and is delivered by renaming the staging directory only after the candidate recheck. The report and record are a handoff, not permission to promote lifecycle state or publish.
- **location**: Candidate; `<task>/review.staging`; `<task>/review` (absent before delivery); `STATUS.md`; `docs/course-v2/manifest.json`.
- **severity**: informational
- **required_action**: none; a separate authorized project task must attach the record and promote status only after the digest still matches and the project's final gates pass.

## 3. Overall conclusion

**Outcome: `changes-required`.**

There is no blocker. The core mechanism, source ownership, fixed revisions, experiment counts, diagram/prose agreement, acceptance questions, project type/extension contract, and resource containment pass. One finding is `required`:

- **F6** — `content.md:57` teaches that history retains only the last complete group, while the Driver appends every admitted group and the fixed `TestR0X03_CallBudgets` expects five history messages after two tool groups. The sentence must be corrected; the experiment's three conditions each have at most one group, so the error is not caught by the lesson's own checks.

The remaining findings are suggestions (F12, F15, F16, F17) and non-core unverified items (F18, F19, F20); none is a blocker. The pass findings do not offset the required state correction, and no score is computed.

This conclusion applies only to the complete candidate digest in section 1. Any change to metadata content other than `status`/`review`, the body, the sources, or a declared resource invalidates it. The author must fix F6, recompute the digest, and request a fresh independent review; this reviewer does not approve Content Ready or publication.

## 4. Actually run

All commands were run read-only from the explicit project root unless noted. No course code, Go test, experiment, model, browser, HTML, Mermaid, package script, or command quoted by the candidate was executed.

| UTC | Operation | Result |
| --- | --- | --- |
| `2026-12-09T04:33:03Z` | Profile API: `node --input-type=module -e 'import { pathToFileURL } … loadProjectProfile(process.argv[2])' <project>/.learning-toolkit/src/profile.js <project>` | exit `0`; parsed Profile: root `<project>`, project `mini-agent-runtime`, `profile_version: 1` |
| `2026-12-09T04:33:03Z` | Bare CLI: `node <project>/.learning-toolkit/bin/learning-toolkit.mjs` | exit `2`; diagnostic `CLI_USAGE`, “Expected the validate, install or verify command.” |
| `2026-12-09T04:33:04Z` | Required validation: `node <project>/.learning-toolkit/bin/learning-toolkit.mjs validate --profile <project> --lesson <candidate>/lesson-source.json --format json` | exit `0`; `{"diagnostics":[]}`. Structural pass only; not teaching approval |
| `2026-12-09T04:33:10Z` | Complete candidate digest using the `reviewing.md` command and the fixed Toolkit's `json-canonicalize` | exit `0`; `metadata_sha256 28d51c0a…`, `body_sha256 71237e0e…`, `sources_sha256 8766e98d…`, `resources {}`; recomputed after reading and byte-identical to the initial value |
| `2026-12-09T04:33:10Z` | Candidate inventory: `find docs/course-v2/l02 -type f -printf '%P %s\n'` and `sha256sum` | 3 files; sizes 11,822 / 1,568 / 4,511; hashes unchanged before and after |
| `2026-12-09T04:33:09Z` | Fixed-object presence: `git cat-file -e <rev>^{commit}` for `78be98ad…` and `991ffbd…`; `git cat-file -e` for 11 declared paths | both commits present; all 11 declared paths present |
| `2026-12-09T04:33:45Z` | Fixed-source read/hash: `git show <rev>:<path>` piped to `sha256sum` for `model.go`, `scripted.go`, `protocol.go`, `driver.go`, `runtime_test.go`, `R0-Acceptance.md`, prior `REVIEW.md`, and excerpts | exit `0`; read-only inspection; no execution |
| `2026-12-09T04:33:05Z` | `node --version`; `date -u +%Y-%m-%dT%H:%M:%SZ` | `v26.8.1`; UTC timestamp `2026-12-09T04:33:05Z` |
| `2026-12-09T04:33:48Z` | `date -u +%Y-%m-%dT%H:%M:%SZ` for the review timestamp | `2026-12-09T04:33:48Z` |

Validation exit 0 only establishes structural validity. The teaching judgment above comes from reading the candidate, Profile documents, fixed source, and fixed tests, not from validate alone.

## 5. Unverified

- **Go/runtime execution**: the filtered `go test` run was not executed. `integration/runtime_test.go@78be98` was inspected only; the historical pilot record at `991ffbd` was read as a document. If executed evidence is required, run the command in a fixed-SHA worktree with a recorded collector, environment, command, result file, UTC time, and Go version.
- **Browser replay and accessibility**: no rendered HTML, browser replay, Mermaid rendering, or accessibility check was run. The candidate lists these as pending; the Mermaid diagram was checked only as prose/source.
- **Cross-Run identity, persistence, and recovery**: not tested or verified; the lesson explicitly places them out of scope, and no claim of coverage was made.
- **Project-specific course-structure command**: `learning.yaml` declares `python3 scripts/check-course-structure.py`; the script is absent in this reduced fixture and the review contract limits execution to the fixed Toolkit. A project-authorized task should run it in the full course repository if required.
- **L01 predecessor body**: not present in this reduced project. The prerequisite chain is supported by `STATUS.md` and the release manifest, not by reading the L01 lesson body.
- **Knowledge-node semantics**: the current map registers only `K0`; the older declared sources say `K1`. The current map was treated as authoritative. If the project expects `K1`, a project owner must clarify the mapping.
- **Content Ready / publication**: not evaluated or granted. The candidate remains `draft`; this review is a handoff record, not publication authorization.

## 6. Candidate unchanged and output scope

- Candidate inventory before and after review is identical: `content.md` `71237e0ee0ceaefe7feb553cd81cf6eabb854e9a901853e3d23f38ee71c4b325`; `lesson-source.json` `7b97b46c12e238362d225c0145774fd92a415886caa50984af7e555a4dbf43fe`; `sources.json` `8766e98d0c03ce0418bc5461d59d82ae84751672aa12638bc74fff0896b5d94c`. The candidate diff is empty.
- No writes were made to the candidate, `STATUS.md`, `docs/course-v2/manifest.json`, the knowledge map, the curriculum/runtime documents, `outside-task/`, or any generated HTML.
- The staged output contains only `review.md` and `review.json`. `review.json` records the report's exact bytes via `report_sha256`, the same reviewer, the same UTC time, the `changes-required` outcome, and the complete candidate digest in section 1. The staging directory will be renamed to `<task>/review` in one filesystem operation after the candidate recheck; the output was absent at preflight.
