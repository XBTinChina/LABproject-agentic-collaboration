# Which version did my study use?

For a proposal or report, keep the workbench code, the precise study definition and the source of the agents’ decisions together.

| Record | How to capture it | Why it matters |
| --- | --- | --- |
| Workbench release and revision | Read the version on the webpage or run `python3 run.py --version`. In a Git checkout, copy the output of `git rev-parse HEAD`. | The release names a published snapshot. The full Git commit identifies the exact checked-in code, including changes between releases. |
| Study definition | After editing, choose **Download study**. Archive this JSON with the case IDs, conditions and your dated design plan. | The same release can run many different roles, cases, communication rules and scoring keys. An editable title or study ID can persist after those materials change. |
| Decision source | Record scripted or live mode, date of data collection and, for live runs, the provider, exact model ID or Azure deployment, and provider-reported model revision when available. Save the **Full run JSON** alongside the **Scores CSV**. | A scripted run checks the protocol. A hosted model can vary between calls or change behind a deployment name. Stored events preserve the actions actually observed. |

### Start from a fixed release

For a new checkout, these commands open release 1.0.0, show its commit and run a two-condition supplier example without a model key.

```sh
git clone https://github.com/XBTinChina/LABproject-agentic-collaboration.git workbench-v1
cd workbench-v1
release_commit=$(git log --diff-filter=A --format=%H -- VERSION)
git checkout --detach "$release_commit"
python3 run.py --version
git rev-parse HEAD
python3 run.py --study xinyi_supplier --case harbor --pair early late --output harbor-pilot.json
```

The first commit to add `VERSION` identifies 1.0.0. For later versions, find the commit that changed the file to the number you want. Open that commit on GitHub, select **Browse files**, then copy the resulting `/tree/<full-commit-SHA>` URL as an immutable source link. For a ZIP download, use **Code → Download ZIP** from that snapshot and save its URL. [History of VERSION](https://github.com/XBTinChina/LABproject-agentic-collaboration/commits/main/VERSION)

Use a fresh output filename for each run. The CLI replaces an existing file with that name. In an existing checkout, `git rev-parse HEAD` identifies the checked-in baseline and `git status --short` shows local edits. Preserve any modified source or commit it on your project branch so your methods record identifies the code that actually ran.

### Read an existing result

Version 1.0.0 writes `workbench_version` in the top level of new browser **Full run JSON** and CLI output bundles and in the browser **Scores CSV**. The `workbench_commit` field records Git HEAD when the process starts. A ZIP installation reports the release number and leaves the commit null in JSON and blank in CSV. The planner’s Markdown download includes the release and, when known, the commit. The full run bundle contains the study definition that produced the events. For exports from earlier work, the version field can be absent. Use a contemporaneous checkout, dated commit or archived code to recover it where possible. Otherwise record “workbench version unknown”. Downloading an old study and running it today documents a new run under the current version.

An example methods record is “Agent Collaboration Workbench 1.0.0 (Git commit [full SHA]), study [archived JSON filename], case [ID], conditions [IDs], [scripted or provider and model], run on [date].” Keep account credentials out of methods records and shared study files.

### How changes are recorded

The root [VERSION](../VERSION) file holds the release number in `MAJOR.MINOR.PATCH` form. A major increment indicates a breaking change to an established study or result format. A minor increment adds compatible capabilities. A patch increment covers compatible fixes, including fixes that can affect a previously computed score. Consult the [changelog](../CHANGELOG.md) before comparing runs collected under different releases.

Maintain a numbered release by updating `VERSION` and the changelog together, checking the student workflow and publishing the checked commit on `main`. Its SHA identifies the published snapshot. For revisions to an individual study, archive the new study JSON with a date or study revision.
