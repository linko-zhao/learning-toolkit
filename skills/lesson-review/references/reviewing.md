# Reviewing contract

Load this after input preflight. The installed `spec/review-report-v1.md`, `spec/lesson-source-v1.md`, schemas, and current course documents are normative. This checklist does not replace them.

## Candidate binding

From the explicit project root, compute the Source v1 digest without normalizing raw content bytes. This command reads only the candidate and declared resources; it executes fixed Node runtime code and the installed canonicalization dependency, never candidate code:

```sh
node --input-type=module -e '
import path from "node:path";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const [toolkit, project, metadataPath] = process.argv.slice(1);
const require = createRequire(pathToFileURL(path.join(toolkit, "package.json")));
const { canonicalize } = require("json-canonicalize");
const metadata = JSON.parse(await readFile(metadataPath, "utf8"));
const { status, review, ...content } = metadata;
const sha256 = value => createHash("sha256").update(value).digest("hex");
const base = path.dirname(metadataPath);
const resources = {};
for (const { id, path: resource } of metadata.resources) resources[id] = sha256(await readFile(path.resolve(project, resource)));
console.log(JSON.stringify({
  metadata_sha256: sha256(canonicalize(content)),
  body_sha256: sha256(await readFile(path.resolve(base, metadata.body))),
  sources_sha256: sha256(await readFile(path.resolve(base, metadata.sources))),
  resources
}, null, 2));
' <project>/.learning-toolkit <project> <candidate>/<metadata-name>
```

The candidate must have passed Profile/path/resource validation before this digest is trusted or any metadata-derived file is read. Save the initial JSON verbatim. Read the complete candidate, then immediately repeat the digest and require byte-for-byte equality before judging; repeat it again after review. Also compare candidate directory inventories before and after. Any mismatch invalidates the old conclusion; do not edit the candidate to restore it.

## Evidence and claims

For every core mechanism, trace the candidate's chain:

`engineering question -> constraint -> object responsibility -> call -> state/data change -> normal/abnormal behavior -> tradeoff -> evidence`

Open the fixed source at the declared revision and original path. Check that quotations, line references, object names, calls, states, defaults, exceptions, and versions actually support the prose. A test marked `test-read` was inspected, not run. `executed` requires the candidate's recorded collector, environment, command, result, timestamp, and version; a CI badge, archived observation, simulation, or plausible prediction is not local execution. Record an inaccessible core source as `unverified` plus `blocker`, not as an inferred pass.

Keep actual execution separate from inspection. The reviewer normally executes only fixed Toolkit preflight, validation, digest, and filesystem inspection commands. Put each in **Actually run** with its result. Put course tests, experiments, browser checks, unavailable sources, and all other unrun checks in **Unverified** with the reason and required next action.

## Project and teaching gates

For a comprehensive review, apply all shared criteria and every current project-specific contract, including its own lesson type, required sections, knowledge nodes, evidence levels, fixture identities, and acceptance rules. A supplemental Deep review reports its assigned scope and does not replace the comprehensive review. Do not impose another project's headings, domain model, evidence levels, or release process.

Check the whole quality contract: objectives and targeting; prerequisite continuity; mechanism depth; engineering causality and tradeoffs; source responsibility/calls/state; versions and primary sources; diagram/prose agreement; experiment hypothesis/parameters/prediction/steps/observation/explanation; evidence provenance and simulation boundaries; understanding questions that reject incorrect mental models; and project-specific requirements. Locate omissions at the smallest relevant section and name the absent behavior or evidence.

Do not execute suggested fixes. Give the author a precise `required_action`, then require a fresh digest and independent re-review of the changed candidate. Suggestions are optional and cannot conceal required corrections.

## Report and lifecycle

The Markdown report contains one row or structured item per criterion with exactly these fields: `criterion`, `outcome`, `evidence`, `location`, `severity`, `required_action`. Use the controlled category and overall-outcome rules in the report specification. Include the Profile/specification revisions, complete sources reviewed, reviewer identity, actual UTC date, validation result, candidate digest, and unverified list.

`review.json` is a handoff record in the separate review output, not permission to mutate lifecycle metadata. A project task may later attach it and promote status only after checking the same digest and its own gates. `content-ready` additionally requires the course project's final acceptance; independent review never grants publication.
