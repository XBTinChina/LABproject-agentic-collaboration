# Helping a student with this repository

This workbench runs experiments on groups of AI agents. A student can bring a new proposal, adapt one of the three study packs, or analyze an exported pilot. Start from the student's question. Read the files for that task before suggesting a design or describing what the software supports.

## Find the right files

| Student asks | Start here | What to return |
| --- | --- | --- |
| “How do I get started?” | [README](README.md), [worked pilot](docs/experiment-guide.md) | A route from opening the webpage to inspecting and hand-scoring one scripted case. Explain when a provider key is needed. |
| “Can my idea become an experiment?” | [Proposal guide](docs/proposal-guide.md), [fillable template](docs/proposal-template.md), [team structures guide](docs/team-structures.md), closest study below | Identify the group process, the rule that changes, an action the agent can actually choose, and the primary contrast. Flag proposed additions. |
| “Which team structures or communication networks can I compare?” | [Team structures guide](docs/team-structures.md), [interactive HTML atlas](docs/team-structures.html), [scoping search](docs/team-structures-scoping-search.md) | Separate communication access, authority, decision rules, knowledge and timing. Check which forms run in the builder, a study pack, a custom protocol, or need an extension. |
| “What should I read or cite?” | [Research guide](docs/research-guide.md), [topic readings](docs/research-tracks.md), [team structures guide](docs/team-structures.md#where-to-start-reading), [bibliography](docs/references.bib) | Start with one close empirical paper. Give its original task, comparison, outcome, DOI and the particular claim it supports. |
| “What happened in my run?” | The student's own study JSON and full run JSON, then [pilot guide](docs/experiment-guide.md) and [engine](engine.py) | Identify the case, condition and status. Inspect the decisive actor's input and action. Recompute one score with the case key before interpreting the results. |
| “What changed, or which version should I cite?” | [VERSION](VERSION), [development history](CHANGELOG.md), [version guide](docs/versions.md) | Give the workbench release, the exact Git revision if known, the student's study revision and the model used. Older exports may lack the release field. |

## Match the actual protocol

- **Supplier selection** studies the timing of a manager's preference with common evidence and a fixed signing manager. Read [the pack](studies/xinyi_supplier.json) and [the research track](docs/research-tracks.md#xinyi-supplier-selection).
- **Admissions reporting** crosses a described punishment history with availability of an independent adviser. Check when a staff member can raise a concern and whether it reaches the manager. Read [the pack](studies/jerry_reporting.json) and [the research track](docs/research-tracks.md#jerry-admissions-reporting).
- **Staff handover** varies which worker carries out two appointments. Read the role-specific information, note, action scores and documentation scores separately. Read [the pack](studies/vivian_handover.json) and [the research track](docs/research-tracks.md#vivian-staff-handover).
- **A new project** can use the [discussion builder](web/builder.js) for configurable roles, private evidence, open or leader-routed rounds and a group decision rule. The [team structures guide](docs/team-structures.md) catalogues 12 separable dimensions, 57 organizational forms and all 207 fixed two-way networks for 2–6 people (with an interactive editor in [docs/team-structures.html](docs/team-structures.html)). The [planner's design cards](web/design-options.js) also support written proposals that need new code. A generated plan becomes runnable only when a study definition implements its conditions, choices and scores.

## Ground the answer

1. Read the selected pack's `roles`, `conditions`, `protocol`, `cases` and `metrics`. For an edited study, use the student's saved copy. A case-specific `protocol_order` can change turn order.
2. In a proposal, distinguish the researcher-set rule from the agent's choice. Describe the denominator for the primary score, a rival explanation and the observation that could discriminate between them. Keep predictions and answer keys in the research materials, outside participant prompts.
3. Distinguish published evidence, an example scripted run, an observed live run and a proposed prediction. Cite the paper that measured the claimed result. Human evidence can motivate a simulation. A result from a specified model and case bank directly describes that artificial group.
4. If you cannot access the private repository, ask the student to attach this file, the relevant guide, and the relevant study or run JSON. Use fictional cases and leave provider credentials out of chat, Git, and shared materials.

For a first supervision meeting, help the student bring a proposal, a versioned study definition, and one case they can score and explain without an AI assistant.
