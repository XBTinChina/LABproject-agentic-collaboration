# Workbench development history

Dates use Hong Kong time. The project began numbered releases at 1.0.0. Earlier work is identified by Git commit.

## 1.0.0 · 1 December 2026

First numbered snapshot: [`8c8cad0`](https://github.com/XBTinChina/LABproject-agentic-collaboration/tree/8c8cad0a4bd0866c92e7d07e70fb0e547f84e4d4).

- Students and their AI assistants can use a common institutional framework to turn a proposal into an experiment, select background literature and trace a design claim to a study file. Start with the [proposal guide](docs/proposal-guide.md) and [research reading guide](docs/research-guide.md).
- The workbench displays its version. New run bundles and browser score tables carry `workbench_version` and can report the checked-in baseline as `workbench_commit` in a Git checkout. The command `python3 run.py --version` reads the same release number. The [version guide](docs/versions.md) explains how to identify a checkout and archive a study.
- This release includes the existing student workbench, three runnable study packs, scripted and live modes, the discussion builder and the experiment planner.

## Earlier development

| Date | Milestone | What became available |
| --- | --- | --- |
| 1 Dec 2026 | [9ddc8af](https://github.com/XBTinChina/LABproject-agentic-collaboration/commit/9ddc8afea317bb1024380ac75a2bfe9b45ef1a93) | The repository opened with a README. |
| 1 Dec 2026 | [26fcacf](https://github.com/XBTinChina/LABproject-agentic-collaboration/commit/26fcacf93c081b474f7e93863f92e921353f4d12) | The browser workbench, study editor, simulation engine, three sample projects, model connections, exports and automated checks landed together. |
| 1 Dec 2026 | [47332c1](https://github.com/XBTinChina/LABproject-agentic-collaboration/commit/47332c129d3d014eee993c2e2c8dffdc806f59db) | Case-authoring controls and workbench styles were refined. |
| 1 Dec 2026 | [ddafc04](https://github.com/XBTinChina/LABproject-agentic-collaboration/commit/ddafc04748591e9b4cef0d764b77a708c455c001) | Automated browser tests switched to Chrome on GitHub’s Ubuntu 24.04 runner. |
| 1 Dec 2026 | [6524d88](https://github.com/XBTinChina/LABproject-agentic-collaboration/commit/6524d88244b7bfb31f6cd532bab1de4e7d716e02) | The experiment planner added editable design cards, built-in suggestions, optional model-written drafts and a worked pilot guide. |

Read the [current version](VERSION). Use the [history of VERSION](https://github.com/XBTinChina/LABproject-agentic-collaboration/commits/main/VERSION) to find the commit that published each numbered release and the [full commit history](https://github.com/XBTinChina/LABproject-agentic-collaboration/commits/main/) for changes since then.
