# Authoring contract

Load this after preflight passes. The installed schemas and `<project>/.learning-toolkit/spec/lesson-source-v1.md` are normative; this is a workflow checklist, not a second schema or course specification. Stop if that fixed specification or a required schema is absent.

## Source package

Use the metadata filename from `profile.content.metadata`. Paths in `body` and `sources` are relative to the package; resource paths are relative to the project root and must remain under `profile.resources.roots`. Preserve the course's own ID and type.

A Draft contains:

- `schema_version: "1.0"`, matching `project`, `id`, `type`, title and testable objectives;
- prerequisites that match the current route and progress;
- one `body`, ordered stable sections, declared resources, structured sources and acceptance section IDs;
- `status: "draft"`, project-approved `extensions`, and no author-created `review`.

Every section ID is unique lowercase kebab-case. In `content.md`, put the restricted anchor immediately before its matching level-two heading, in metadata order:

```markdown
<a id="mechanism"></a>
## Mechanism heading chosen by the course
```

Use only section kinds declared by Source v1. Acceptance IDs must identify sections of kind `acceptance`. Ask questions that distinguish correct and incorrect mental models; keep answers in this same body. Do not add front matter, MDX, directives, scripts, arbitrary HTML, or another set of answers/notes duplicating the body.

## Research record

For each important mechanism, connect:

`engineering question -> constraint -> object responsibility -> call -> state/data change -> normal/abnormal behavior -> tradeoff -> evidence`

Use fixed repository revisions and paths. Record every source in `sources.json` with a stable ID, title, HTTPS URL, retrieval date, and truthful verification. Repository sources also include repository, revision, and original path. `test-read` means the test was inspected, not run; `executed` requires actual execution evidence and must not be inferred from CI status or documentation.

Prefer short explanations and only the minimal excerpt needed to identify an object. If fixed code cannot be read, stop rather than substituting `main`, an archive, or a planned interface. Record source/version conflicts as blocks.

## Diagrams and experiments

A declared diagram needs a technical question, useful text alternative, format, source IDs, and a body reference. Explain what each object/edge/state means and keep the prose and diagram consistent. Mermaid source or a safe local asset is content, not permission to render or execute it. Label teaching simulations visually and in prose.

A declared experiment identifies the existing project model/scenario, parameters, scenarios, expected observations, run level, version, and source IDs. Its body section states hypothesis, prediction, steps, observation, and explanation. If it was not run, observations remain predictions or source-confirmed historical observations with attribution.

Evidence classification is literal:

| Classification | Meaning |
| --- | --- |
| `simulation` | constructed teaching model/data |
| `source-confirmed` | inspected source or record supports the claim |
| `test-read` | test source inspected, not executed |
| `executed` | the stated collector ran it and recorded environment, command, result, time, and version |
| `pending` | required verification has not happened |

Never fill executed-only fields for unrun work. Keep unresolved validation in `pending` resources and the delivery's **Not verified** list.

## Validation and scope

Use the validator installed in the same fixed package as this Skill. It checks structure, not technical truth, teaching depth, experiment success, accessibility, or independent review. Resolve only diagnostics within the authorized package; report external defects without editing them.

Before delivery, compare the initial and final trees, including removal of the staging name. No renderer is required; do not attempt HTML generation, index/status updates, publication, or automatic scheduling.
