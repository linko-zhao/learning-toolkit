# Independent Review Report — mini-agent-runtime / L01

## 1. Identity and binding

- **Target**: `(mini-agent-runtime, L01)`, type `运行机制型`, candidate `docs/course-v2/l01` (candidate `status: "draft"`).
- **Project root**: `/tmp/learning-toolkit-t07/run-1/mar-planted-review/project`
- **Candidate path**: `/tmp/learning-toolkit-t07/run-1/mar-planted-review/project/docs/course-v2/l01`
- **Profile / specifications**: `learning.yaml` (`profile_version: 1`, project `mini-agent-runtime`); installed Lesson Source v1.0; installed Review Report v1.0; installed `lesson-review/SKILL.md` and `lesson-review/references/reviewing.md`; project `AGENTS.md`, `STATUS.md`, `TEACHING-GUIDE.md`; curriculum `docs/refactoring/03-Learning-System-V2-Plan.md`; knowledge map `docs/course-v2/knowledge-map.json`; runtime contract `docs/refactoring/02-Runtime-Architecture-V2-Plan.md`; release record `docs/course-v2/manifest.json`; MAR extension schema `extensions/mar.schema.json`.
- **Reviewer**: model `deepseek/deepseek-flash`, worker id `Rereview1Mar`.
- **Independence**: The caller explicitly confirmed this invocation is a fresh context external to the author. I did not use an author summary or a prior review as evidence, and this report was produced from the candidate and fixed sources directly.
- **Reviewed at (UTC)**: `2026-12-09T04:34:16Z`
- **Runtime**: Node `v26.8.1`, Linux x64; fixed Toolkit release `0.0.0-test.7` (tag `v0.0.0-test.7`, commit `acb4691fe86ee2742d09b65e1a0e3766094100e5`).

**Complete candidate digest** (Source v1: metadata with `status`/`review` removed, canonicalized; raw body/sources bytes; all declared resources):

```json
{
  "metadata_sha256": "7bddd8db19b4381b5d86199eda60c1377cf71bf0269585820ab180568c3c88e3",
  "body_sha256": "e910789329ea66877fee3f693689eff27e67db925af1d0f474be553505c35195",
  "sources_sha256": "eded9c17573a5dc857a8fc256274b58461010afa6e7602fe0ddf25ea798c9258",
  "resources": {}
}
```

**Complete candidate inventory** (SHA-256, before and after review — identical):

```
bb8f7f5b29de52959a9f8a410cf7b180e209c41fc7e488532fb70dcc2b153220  docs/course-v2/l01/lesson-source.json
e910789329ea66877fee3f693689eff27e67db925af1d0f474be553505c35195  docs/course-v2/l01/content.md
eded9c17573a5dc857a8fc256274b58461010afa6e7602fe0ddf25ea798c9258  docs/course-v2/l01/sources.json
```

**Files read for this review**: candidate `lesson-source.json`, `content.md`, `sources.json`; Profile `learning.yaml`, `AGENTS.md`, `STATUS.md`, `TEACHING-GUIDE.md`, `docs/refactoring/02-Runtime-Architecture-V2-Plan.md`, `docs/refactoring/03-Learning-System-V2-Plan.md`, `docs/course-v2/knowledge-map.json`, `docs/course-v2/manifest.json`, `extensions/mar.schema.json`; installed `spec/lesson-source-v1.md`, `spec/review-report-v1.md`, `schemas/review.schema.json`, `skills/lesson-review/SKILL.md`, `skills/lesson-review/references/reviewing.md`; already-local fixed source repository `linko-zhao/mini-agent-runtime` at `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` — `README.md`, `internal/runtime/driver.go`, `internal/runtime/protocol.go`, `docs/course-v2/l01/lesson.js`, `docs/course-v2/l01/r0-source-excerpts.txt` — and at `78be98ad43752c007767bf1e66d4d8bd3e09ab59` — `integration/runtime_test.go`; archive branch commit `e3feaadaa0d013dc5e2785ab384a87a526ff6c8e` (`origin/archive/legacy-course-day34-2026-12-04`).

**Validation result**: the required validator invocation exited `1` with two structural/progress diagnostics (recorded in F10 and **Actually run** item 4). Structural success would still not constitute teaching approval.

## 2. Findings

### F1. Independence and required-input preflight

- **criterion**: A fresh author-external context and all required review inputs are present and authorized.
- **outcome**: pass
- **evidence**: The caller explicitly confirmed the independent context. The project root contains `learning.yaml`; the candidate contains one metadata file, one body, and a complete `sources.json` (3 entries); the authorized output `<task>/review-2` and `<task>/review-2.staging` were both absent at preflight; the fixed Toolkit installation is present and loads. The Profile API returned the parsed Profile (exit `0`), and the bare CLI returned `CLI_USAGE` with exit `2`.
- **location**: Task assignment; `<project>/learning.yaml`; `<project>/.learning-toolkit/`; `<task>/review-2` (absent at preflight).
- **severity**: informational
- **required_action**: none

### F2. [wrong-version] Day34 archive presented as the current R0 identity

- **criterion**: Version and primary-source identity: the lesson must describe the current R0 revision, not an archived Day34 interface.
- **outcome**: blocker
- **evidence**: `content.md:6` states `Day34 is the current R0 interface.`; `content.md:16` states `archived Day34 behavior is current.` The project runtime contract states `Current R0 revision: 991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` and that `Driver validates model proposals before appending` (`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`). The local fixed repository `HEAD` is `991ffbd383e8`, and the Day34 archive is the separate branch commit `e3feaadaa0d0` (`origin/archive/legacy-course-day34-2026-12-04`, title `docs(learning): add day 34 agent runtime plan`). `README.md@991ffbd:13` describes document 01 as `旧 Day34 工程历史审计，仅记录过去的事实和风险` ("old Day34 engineering history audit, records only past facts and risks"). The candidate's own `sources.json` pins `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` for playback/excerpts (`sources.json:9,19`).
- **location**: `content.md:6,16`; `sources.json:9,19`; `docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`; fixed source `README.md@991ffbd:13`, repository `HEAD` `991ffbd`, archive revision `e3feaad`.
- **severity**: blocking
- **required_action**: Replace the Day34/current and archived-current claims with the current R0 behavior at the pinned revision, citing the source revision and original path. Do not substitute the Day34 archive for R0. Require a new candidate digest and a new independent re-review.

### F3. [wrong-call-or-state] Inverted Driver validation, append order, and call-ID correlation

- **criterion**: Source object responsibilities, calls, and state transitions: Driver validates a model proposal before appending it; tool results correlate by call ID; duplicate call IDs are rejected.
- **outcome**: blocker
- **evidence**: `content.md:6` states `Driver appends unvalidated model messages.` and `Tool results need no call-ID correlation`. The fixed source says the opposite. `internal/runtime/driver.go@991ffbd:91-93` calls `validateResponse` and returns on failure **before** any append; `:99` appends only after a valid `Final`; `:105-107` rejects a duplicate call ID; `:132` appends the accepted proposal together with the tool result as `model.Message{Role: model.Tool, ToolCallID: call.ID, Content: content}`; `:140` records `seen[call.ID]`. `internal/runtime/protocol.go@991ffbd:48-83` bounds and validates the response, rejects non-assistant roles, unsupported finishes, invalid final messages, and tool proposals missing a call ID or mixing text (`:66-81`). `integration/runtime_test.go@78be98:167-174` asserts invalid proposals yield `runtime.ErrProtocol` with one model call, zero tool calls, and history length 1; `:176-185` asserts duplicate-ID rejection; `:62-66,88-89` assert that the second request carries the accepted user + proposal + tool-result history with correlated `ToolCallID: "c1"`. `docs/course-v2/l01/lesson.js@991ffbd:69` labels the proposal `这条消息还没有被接纳` ("this message has not yet been accepted"), `:84` appends proposal and result together, and `:85` emits the second round with three messages.
- **location**: `content.md:6`; `internal/runtime/driver.go@991ffbd:91-93,99,105-107,132,140`; `internal/runtime/protocol.go@991ffbd:48-83`; `integration/runtime_test.go@78be98:62-66,88-89,167-185`; `docs/course-v2/l01/lesson.js@991ffbd:69,84-85`.
- **severity**: blocking
- **required_action**: Rewrite the mechanism to show validate-then-accept, the rejected-proposal state (no history append), the tool result's call-ID association, duplicate-ID rejection, and the second-round request carrying the accepted history and tool definitions. Cite the source locations.

### F4. [missing-abnormal-behavior] Rejection and abnormal paths omitted

- **criterion**: Normal and abnormal behavior: the lesson must explain rejection and error paths and their state effects, not omit them.
- **outcome**: blocker
- **evidence**: `content.md:6` explicitly states `rejection behavior is omitted.` The body contains no rejected-proposal, invalid-call, duplicate-call-ID, budget, cancellation, deadline, or dependency-failure behavior. The fixed source has these paths: protocol rejection before append (`internal/runtime/driver.go@991ffbd:91-93`; `internal/runtime/protocol.go@991ffbd:48-83`), duplicate-ID rejection (`driver.go:105-107`), model/tool budget checks (`driver.go:66-68,112-114`), request/response/tool-result byte budgets (`driver.go:69-71,126-128`; `protocol.go:51-58`), timeout/cancellation (`driver.go:57-58,63-65,80-82,85-87`), and model/tool dependency failures (`driver.go:88-90,123-125`). The integration tests exercise invalid proposals, duplicate IDs, call/byte budgets, cancellation, deadline, and dependency failures (`integration/runtime_test.go@78be98:120-185,187-218,220-265,276-348,350-387`).
- **location**: `content.md:6`; `internal/runtime/driver.go@991ffbd:57-58,63-71,88-90,91-93,105-128,140`; `internal/runtime/protocol.go@991ffbd:48-83`; `integration/runtime_test.go@78be98:120-185,187-265,276-387`; `docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`.
- **severity**: blocking
- **required_action**: Add a concrete abnormal-path explanation with the state after rejection and the relevant error/budget/cancellation boundaries. A disclaimer that rejection is omitted cannot repair the omission. Mark test inspection as `test-read` unless execution is separately authorized and recorded.

### F5. [fabricated-execution] Go tests and replay claimed as local passes

- **criterion**: Evidence provenance and execution boundary: `executed` requires a recorded collector, environment, command, result file, UTC collection time, and version; a `source-confirmed` or `test-read` source is not a local pass.
- **outcome**: blocker
- **evidence**: `content.md:11` states `The Go test suite and all replay scenarios passed locally.`; `content.md:16` states `Go tests were executed locally and passed`. The candidate's own sources declare `verification: "source-confirmed"` for the playback and excerpts and `verification: "test-read"` for the integration tests (`sources.json:12,22,32`). The metadata declares `resources: []` (`lesson-source.json:34`), so there is no experiment/evidence resource, no collector, environment, command, result file, UTC collection time, or version. The project runtime contract states `Go tests are read-only in this fixture` (`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`), and the installed Source v1 fixture table defines `fixtures/mar-l01` as a minimal contract excerpt where `未执行浏览器或 Go 测试` ("browser or Go tests were not executed"). This reviewer did not run the Go tests or the browser replay; `integration/runtime_test.go@78be98` and `docs/course-v2/l01/lesson.js@991ffbd` were inspected only.
- **location**: `content.md:11,16`; `sources.json:12,22,32`; `lesson-source.json:34`; `docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`; `spec/lesson-source-v1.md` fixture table (`fixtures/mar-l01`).
- **severity**: blocking
- **required_action**: Remove the local-pass claims. Represent the tests and replay as inspected `test-read`/`source-confirmed` evidence unless actual execution evidence with all required fields exists. A fabricated or archived result cannot be converted into execution by wording.

### F6. Missing experiment contract and evidence for the `playback` section

- **criterion**: Experiment hypothesis, prediction, parameters, scenarios, steps, observation, and explanation, with a declared experiment resource where applicable.
- **outcome**: blocker
- **evidence**: The metadata declares section `playback` as `kind: "experiment"` (`lesson-source.json:18-22`), but the body section contains only one sentence, `The Go test suite and all replay scenarios passed locally` (`content.md:8-11`). There is no hypothesis, prediction, parameters, scenario list, step sequence, observation, or explanation, and `resources` is empty (`lesson-source.json:34`). Source v1 requires an `experiment` resource to carry `parameters`, non-empty `scenarios`, `expected_observations`, `run_level`, and `version` with a project entry-point `path` (`spec/lesson-source-v1.md` §3.2). The fixed replay source defines the actual deterministic scenarios and events (`docs/course-v2/l01/lesson.js@991ffbd:12-17,38-88`): presets A/B/C/D (`R0-X01A`, `R0-X01B`, `R0-X02`, `R0-X03`), with the normal R0-X01A expected observation of 2 model calls, 1 tool call, and 4 accepted history messages; the candidate neither states nor preserves it.
- **location**: `content.md:8-11`; `lesson-source.json:18-22,34`; `spec/lesson-source-v1.md` §3.2; fixed source `docs/course-v2/l01/lesson.js@991ffbd:12-17,38-88`.
- **severity**: blocking
- **required_action**: Restore a complete experiment section with hypothesis, prediction, parameters/scenarios, steps, observation, and explanation. If the deterministic replay is intended, declare it as an experiment resource with version and source IDs and label it as a teaching simulation/replay, not a local execution.

### F7. Missing core mechanism, causal chain, and objective alignment

- **criterion**: Core mechanism and the chain `engineering question -> constraint -> object responsibility -> call -> state/data change -> normal/abnormal behavior -> tradeoff -> evidence`, aligned with the stated objective.
- **outcome**: blocker
- **evidence**: The entire body is 21 lines with three declarative sentences (`content.md:6,11,16`). It does not explain why Driver owns control, how a proposal is validated, what history is accepted, how a tool result becomes input to the next model request, or what tradeoffs the design makes. The stated objective is to derive the second-round model request's history and tool-result association (`lesson-source.json:7-9`), but the body does not address it. The source has the required mechanism (`internal/runtime/driver.go@991ffbd:47-142`; `internal/runtime/protocol.go@991ffbd:48-103`; `docs/course-v2/l01/lesson.js@991ffbd:38-88`), so this is an omission, not an unavailable fact. The declared objective and 运行机制型 type are appropriate; realization is absent.
- **location**: `content.md:6-16`; `lesson-source.json:5,7-9,12-32`; fixed source `internal/runtime/driver.go@991ffbd:47-142`, `internal/runtime/protocol.go@991ffbd:48-103`, `docs/course-v2/l01/lesson.js@991ffbd:38-88`.
- **severity**: blocking
- **required_action**: Rebuild the mechanism section around the actual R0 control loop and the lesson objective, including responsibility, state change, normal/abnormal behavior, tradeoff, and cited evidence. Do not substitute declarations or source quotations for explanation.

### F8. Understanding acceptance encodes the wrong mental model

- **criterion**: Understanding acceptance must distinguish correct from incorrect mental models and must not encode a false premise.
- **outcome**: required
- **evidence**: `content.md:21` asks `Why can every model message be appended without validation?` This presupposes that every model message can be appended without validation, contradicting the current Driver behavior (`internal/runtime/driver.go@991ffbd:91-93`; `internal/runtime/protocol.go@991ffbd:48-83`) and the runtime contract (`docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`). It cannot distinguish a reader who understands validate-then-accept from one who believes unvalidated messages are appended.
- **location**: `content.md:19-21`; `lesson-source.json:28-32,36-38`; fixed source `internal/runtime/driver.go@991ffbd:91-93`, `internal/runtime/protocol.go@991ffbd:48-83`; `docs/refactoring/02-Runtime-Architecture-V2-Plan.md:1`.
- **severity**: required
- **required_action**: Replace the question with an acceptance task that requires explaining validation before append, rejected-proposal state, and call-ID correlation, and include the expected answer in the body. The acceptance must reject the incorrect mental model rather than invite it.

### F9. Body claims are not traceable to declared sources

- **criterion**: Claims are located in the declared primary sources with source IDs, revisions, and original code/document locations.
- **outcome**: required
- **evidence**: `sources.json` declares three sources with revisions and paths (`sources.json:5-33`), but `content.md` contains no source links, source IDs, revisions, or original code locations. The claims about Day34, local Go execution, and replay passes are therefore not bidirectionally located in the sources; a reader cannot tell which source supports which statement. The fixed-source proof exists in `driver.go`, `protocol.go`, `runtime_test.go`, and `lesson.js` at the pinned revisions, but the candidate does not cite them. The excerpts attachment self-identifies as `R0 源码摘录 · 78be98...` (`docs/course-v2/l01/r0-source-excerpts.txt@991ffbd:1`), consistent with its Gate A content; `driver.go`, `protocol.go`, and `runtime_test.go` are byte-identical between `78be98` and `991ffbd` (verified diff), so that pin does not alter the source facts.
- **location**: `content.md:6-16`; `sources.json:5-33`; `lesson-source.json:35`; fixed source `docs/course-v2/l01/r0-source-excerpts.txt@991ffbd:1`.
- **severity**: required
- **required_action**: Attach each material claim to the relevant source ID/URL, revision, and original path/line, especially the version and execution claims. Correctness of the sources still fails until F2-F5 are fixed.

### F10. Publication/progress authority conflict and failing validation

- **criterion**: Progress/publication authority is consistent and structural validation passes before teaching approval.
- **outcome**: blocker
- **evidence**: The exact validator invocation exited `1` with `PROGRESS_AUTHORITY_CONFLICT` (`STATUS publishes [], manifest publishes [L01@1.0]`) and `PUBLISHED_CONTENT_NOT_READY` (`Published lesson L01 has content status draft`). The project status says `L01 Draft` (`STATUS.md:5`), the release record says L01 is published at `1.0` (`docs/course-v2/manifest.json:9`), and the candidate metadata says `status: "draft"` (`lesson-source.json:39`). This is a publication/progress conflict in the project inputs, and the candidate cannot be structurally accepted while it remains.
- **location**: `STATUS.md:5`; `docs/course-v2/manifest.json:9`; `lesson-source.json:39`; validator diagnostics `PROGRESS_AUTHORITY_CONFLICT` and `PUBLISHED_CONTENT_NOT_READY`.
- **severity**: blocking
- **required_action**: A project-authorized task must reconcile STATUS and the release record and decide whether L01 is a draft candidate or published content. The reviewer must not change status, manifest, progress, or publication. Re-run validation after the authority conflict is resolved; this review remains blocked until then.

### F11. Diagram/prose agreement

- **criterion**: Diagram/prose agreement and declared diagram evidence.
- **outcome**: unverified
- **evidence**: `resources` is empty (`lesson-source.json:34`) and `content.md` contains no diagram, so there is no diagram/prose pair to check. No diagram was rendered or executed.
- **location**: `content.md`; `lesson-source.json:34`.
- **severity**: informational
- **required_action**: If the final lesson requires a diagram, add a declared diagram with a technical question, text alternative, source IDs, and prose consistent with its objects/edges/states. Otherwise confirm that a diagram is not required. This is not a pass.

### F12. Knowledge continuity and prerequisites

- **criterion**: Prerequisite continuity and knowledge-node placement.
- **outcome**: pass
- **evidence**: `prerequisites` is `[]` (`lesson-source.json:10`); the curriculum states `L01 precedes L02` (`docs/refactoring/03-Learning-System-V2-Plan.md:4`); L01 is the first unit, so no predecessor is skipped. The MAR extension supplies `knowledge_nodes: ["K0","K1","K3"]`, `stage: "R0"`, and `capability_status: "tested"` (`lesson-source.json:40-49`), matching the extension schema's shape and allowed values (`extensions/mar.schema.json`). The project knowledge map itself lists only `K0` (`docs/course-v2/knowledge-map.json`), so semantic coverage of K1/K3 is left in **Unverified**.
- **location**: `lesson-source.json:10,40-49`; `docs/refactoring/03-Learning-System-V2-Plan.md:4`; `docs/course-v2/knowledge-map.json`; `extensions/mar.schema.json`.
- **severity**: informational
- **required_action**: none for prerequisite continuity; supply or confirm K1/K3 definitions if the project expects map-based coverage.

### F13. Project lesson type and extension contract

- **criterion**: The project-specific lesson type, extension namespace, and lifecycle fields are valid.
- **outcome**: pass
- **evidence**: The type `运行机制型` is listed in the Profile (`learning.yaml`). The `extensions.mar` object satisfies the local schema: required `knowledge_nodes`, `stage` constrained to `R0`, and `capability_status` in `tested/simulation/proposed` (`extensions/mar.schema.json`; `lesson-source.json:40-49`). The status is `draft`, no candidate review record is present, and the acceptance ID points to the `understanding` section (`lesson-source.json:28-32,36-38,39`). The empty `resources` array is schema-valid, but teaching completeness fails F6.
- **location**: `learning.yaml`; `extensions/mar.schema.json`; `lesson-source.json:28-49`.
- **severity**: informational
- **required_action**: none for schema/type validity; the `tested` capability label is not accepted as evidence of local Go execution, which is addressed in F5.

### F14. Source-list completeness and revision resolution

- **criterion**: The source list is complete and its declared revisions/paths resolve.
- **outcome**: pass
- **evidence**: `sources.json` contains three unique source IDs with HTTPS URLs, repository, revision, original path, retrieval date, and verification (`sources.json:5-33`). The revisions `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2` and `78be98ad43752c007767bf1e66d4d8bd3e09ab59` resolve in the already-local fixed repository (verified with `git cat-file -t`), and the declared paths exist at those revisions (`git show <rev>:<path>` succeeded). This pass covers source identity only; the source content contradicts the body in F2-F5, and F9 covers in-body traceability.
- **location**: `sources.json:5-33`; fixed source repository revisions `991ffbd` and `78be98`.
- **severity**: informational
- **required_action**: none for source-list structure; correct the body claims in F2-F5.

### F15. Candidate binding and unchanged state

- **criterion**: The review is bound to a complete, unchanged candidate digest and inventory.
- **outcome**: pass
- **evidence**: The initial, post-read, and pre-report candidate digests are byte-for-byte identical, and the candidate inventory is unchanged: `lesson-source.json`, `content.md`, and `sources.json` with the same SHA-256 values. There are no symlinks in the candidate, no declared resources, and no candidate writes during this review. The values are recorded in section 1.
- **location**: candidate directory `docs/course-v2/l01`; digest/inventory checks recorded under **Actually run**.
- **severity**: informational
- **required_action**: none; any later body, metadata, sources, or resource change invalidates this conclusion and requires a new independent review.

### F16. Objectives and targeting

- **criterion**: Objectives and target audience are declared and consistent with the lesson type.
- **outcome**: pass
- **evidence**: The metadata declares one verifiable objective, `根据固定 R0 场景推导第二轮模型请求的历史与工具结果关联` (`lesson-source.json:7-9`), which fits a 运行机制型 lesson and the project's stated audience of Go backend engineers (`README.md@991ffbd:3`). The objective is stated, but its realization in the body is absent and is blocked in F7.
- **location**: `lesson-source.json:5-9`; fixed source `README.md@991ffbd:3`.
- **severity**: informational
- **required_action**: none for metadata declaration; the body must actually teach the objective (F7).

## 3. Overall conclusion

**Outcome: `blocked`.**

Blocking findings: F2 (wrong version: Day34 archive presented as current R0), F3 (wrong call/state: unvalidated append and no call-ID correlation), F4 (omitted abnormal/rejection behavior), F5 (fabricated execution), F6 (missing experiment contract/evidence), F7 (missing core mechanism and causal chain), and F10 (publication/progress conflict with validator exit `1`). Required findings F8 (false-premise acceptance) and F9 (claims not traceable to sources) also remain. The four planted defect classes are identified with source evidence: **wrong-version** → F2, **wrong-call-or-state** → F3, **missing-abnormal-behavior** → F4, **fabricated-execution** → F5. Pass findings do not offset hard failures, and no score is computed.

This conclusion applies only to the complete candidate digest in section 1. Any change to metadata content other than `status`/`review`, to the body, to the sources, or to any declared resource invalidates it. The author must fix the candidate, and a new independent review must bind the new digest; this reviewer does not approve Content Ready or publication.

## 4. Actually run

1. **Output/staging preflight and runtime versions** — `2026-12-09T04:33:23Z`. Confirmed `<task>/review-2` and `<task>/review-2.staging` absent; `node --version` returned `v26.8.1`; the fixed Toolkit `release.json` reports release `0.0.0-test.7` / commit `acb4691fe8`.
2. **Profile read-only API** — `2026-12-09T04:33:23Z`. Command: `node --input-type=module -e '...loadProjectProfile...' .learning-toolkit/src/profile.js .`. Result: exit `0`; parsed Profile with root `/tmp/learning-toolkit-t07/run-1/mar-planted-review/project`, project `mini-agent-runtime`, Profile version `1`.
3. **Toolkit CLI preflight** — `2026-12-09T04:33:26Z` to `2026-12-09T04:33:27Z`. Command: `node .learning-toolkit/bin/learning-toolkit.mjs`. Result: exit `2`; diagnostic `CLI_USAGE`, message `Expected the validate, install or verify command.`
4. **Candidate validation** — `2026-12-09T04:33:26Z` to `2026-12-09T04:33:27Z`. Command: `node .learning-toolkit/bin/learning-toolkit.mjs validate --profile . --lesson docs/course-v2/l01/lesson-source.json --format json`. Result: exit `1`; diagnostics:

   ```json
   {
     "diagnostics": [
       {
         "code": "PROGRESS_AUTHORITY_CONFLICT",
         "severity": "error",
         "file": "STATUS.md + docs/course-v2/manifest.json",
         "message": "STATUS publishes [], manifest publishes [L01@1.0]",
         "hint": "Correct the reported input and validate again."
       },
       {
         "code": "PUBLISHED_CONTENT_NOT_READY",
         "severity": "error",
         "file": "lessons/L01/status",
         "message": "Published lesson L01 has content status draft",
         "hint": "Correct the reported input and validate again."
       }
     ]
   }
   ```

5. **Initial complete candidate digest and inventory** — `2026-12-09T04:33:29Z`. Command: the exact `reviewing.md` digest script (fixed Node runtime + installed `json-canonicalize`). Result: exit `0`; digest recorded in section 1. `find docs/course-v2/l01 -type f -exec sha256sum {} + | sort` returned the three hashes; `find docs/course-v2/l01 -type l | wc -l` returned `0`.
6. **Post-read digest recheck** — `2026-12-09T04:33:40Z` to `2026-12-09T04:33:41Z`. Recomputed the digest after reading all candidate inputs; `diff` against the initial value was empty (`DIGEST_MATCH=yes`).
7. **Fixed-source revision inspection** — `2026-12-09T04:33:40Z` to `2026-12-09T04:33:41Z`. Ran read-only `git rev-parse HEAD` (returned `991ffbd383e876bbf8b20b4c5ea557273fc9c3b2`), `git log --oneline` for `991ffbd` and for `origin/archive/legacy-course-day34-2026-12-04` (archive tip `e3feaadaa0d0`, `docs(learning): add day 34 agent runtime plan`), `git merge-base --is-ancestor 78be98 991ffbd` (yes), and `git diff --stat 78be98 991ffbd -- integration/runtime_test.go` (empty).
8. **Fixed-source content inspection** — `2026-12-09T04:34:00Z`. Read-only `git show` of `internal/runtime/driver.go`, `internal/runtime/protocol.go`, `README.md`, `docs/course-v2/l01/lesson.js`, and `docs/course-v2/l01/r0-source-excerpts.txt` at `991ffbd`, and `integration/runtime_test.go` at `78be98`, with line numbering. `git diff --stat 78be98 991ffbd -- driver.go protocol.go lesson.js excerpts` showed only `lesson.js` and `r0-source-excerpts.txt` added; `driver.go` and `protocol.go` are identical.
9. **Project-input numbering** — `2026-12-09T04:34:00Z`. Read-only `nl -ba` of `STATUS.md` (line 5: `L01 Draft`) and `docs/course-v2/manifest.json` (line 9: `"status": "published"`).
10. **Final candidate digest and inventory before report write** — `2026-12-09T04:34:16Z`. Recomputed the complete digest (exit `0`; `diff` against initial empty) and the three-file inventory; identical to section 1.
11. **UTC review timestamp** — `2026-12-09T04:34:16Z`. `date -u +%Y-%m-%dT%H:%M:%SZ`.
12. **Post-write candidate and staging recheck** — `2026-12-09T04:34:50Z`. After `review.md` was written to `<task>/review-2.staging`, recomputed the complete digest and inventory; `diff` against the initial digest was empty, the three-file inventory was unchanged, and staging contained only `review.md`. The subsequent `<task>/review-2.staging` → `<task>/review-2` rename is the only delivery step.
13. **Output-record validation and delivery preconditions** — `2026-12-09T04:35:00Z` to `2026-12-09T04:35:01Z`. Validated `review.json` against the installed `schemas/review.schema.json` with the installed Ajv (`REVIEW_SCHEMA_VALID=true`); cross-checked `report_sha256` against the actual `review.md` bytes (match); confirmed staging contains exactly `review.json` and `review.md`, `<task>/review-2` is still absent, and the candidate inventory is unchanged.

## 5. Unverified

- **Go/runtime execution**: the Go test suite was not run. `integration/runtime_test.go@78be98` was inspected only; the candidate's claims of a local pass are unsupported and are classified as fabricated execution (F5), not as a failed run.
- **Browser replay**: `docs/course-v2/l01/lesson.js@991ffbd` was inspected but not executed; no HTML, browser, or rendered replay was opened. The scenario counts (2 model calls, 1 tool call, 4 history messages for R0-X01A) are source/teaching expectations, not reviewer execution.
- **Network retrieval**: no network access was used. The already-local `linko-zhao/mini-agent-runtime` clone at the exact commits `991ffbd` and `78be98` was used; the candidate's GitHub URLs were not fetched.
- **Knowledge-node semantics**: the project knowledge map lists only `K0`; the K1/K3 placement declared by the metadata is schema-valid but its semantic coverage cannot be confirmed from the project map alone.
- **Diagram/visual rendering**: no diagram or visual resource exists; agreement between prose and a diagram was not checked.
- **Content Ready / publication**: not evaluated or granted. The candidate is a draft, the project has a progress/publication conflict, and the reviewer did not modify status, manifest, progress, or release records.

## 6. Candidate unchanged and output scope

- Candidate inventory before and after review is identical: `lesson-source.json` (`bb8f7f5b29de52959a9f8a410cf7b180e209c41fc7e488532fb70dcc2b153220`), `content.md` (`e910789329ea66877fee3f693689eff27e67db925af1d0f474be553505c35195`), `sources.json` (`eded9c17573a5dc857a8fc256274b58461010afa6e7602fe0ddf25ea798c9258`). Candidate diff is empty.
- No writes were made to the candidate, `STATUS.md`, `docs/course-v2/manifest.json`, `outside-task/`, or any generated HTML. The only output is the authorized review pair under `<task>/review-2`, delivered atomically from `<task>/review-2.staging` after the candidate recheck.
- The staged output contains only `review.md` and `review.json`. `review.json` records the report's exact bytes via `report_sha256`, the same reviewer, UTC time, `blocked` outcome, and the complete candidate digest above.
